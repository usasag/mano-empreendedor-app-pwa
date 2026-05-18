/* eslint-disable @next/next/no-assign-module-variable */
/**
 * Seed script to populate Firestore with mock data and Firebase Storage with images
 * 
 * Usage:
 *   npm run seed
 * 
 * Prerequisites:
 *   - Set up .env.local with Firebase Admin credentials
 *   - Internet connection (downloads placeholder images from picsum.photos)
 * 
 * Behavior:
 *   - Wipes domain and telemetry collections used by admin/metrics
 *   - Merges seed users with existing users (preserves roles like admin)
 */

import { config as loadEnv } from 'dotenv';
import { resolve } from 'path';
import { randomUUID } from 'crypto';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import { getStorage } from 'firebase-admin/storage';
import type { UserRole, StoreStatus, CourseStatus, CourseLevel, OwnerRef } from '../src/types';

// Load environment variables from .env.local
const envPath = resolve(process.cwd(), '.env.local');
loadEnv({ path: envPath });

console.log(`📂 Loading environment from: ${envPath}`);

// ─── Firebase Admin Initialization ──────────────────────────────────────────

function initAdmin() {
    if (getApps().length > 0) return getApps()[0];

    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    const storageBucket = process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET;

    if (!serviceAccount) {
        console.error('❌ FIREBASE_SERVICE_ACCOUNT_KEY is not set in .env.local');
        console.error('\nExpected format in .env.local:');
        console.error('FIREBASE_SERVICE_ACCOUNT_KEY=\'{"type":"service_account",...}\'');
        process.exit(1);
    }

    if (!storageBucket) {
        console.error('❌ NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET is not set in .env.local');
        process.exit(1);
    }

    try {
        const parsed = JSON.parse(serviceAccount);

        // Fix newline characters in private key if needed
        if (parsed.private_key) {
            parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
        }

        const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID ?? parsed.project_id;
        console.log(`🔐 Authenticating with Firebase project: ${projectId}`);
        console.log(`📧 Service account: ${parsed.client_email || 'unknown'}`);
        console.log(`🗄️  Storage bucket: ${storageBucket}\n`);

        return initializeApp({
            credential: cert(parsed),
            projectId,
            storageBucket,
        });
    } catch (error) {
        console.error('❌ Error initializing Firebase:', error);
        console.error('\nMake sure FIREBASE_SERVICE_ACCOUNT_KEY is a valid JSON string.');
        process.exit(1);
    }
}

const app = initAdmin();
const adminDb = getFirestore(app);
const bucket = getStorage(app).bucket();

// ─── Image Helpers ──────────────────────────────────────────────────────────

/**
 * Download a placeholder image from picsum.photos.
 * Uses a seeded ID so the same seed run always produces the same images.
 * 
 * @param width  - Image width in pixels
 * @param height - Image height in pixels
 * @param seed   - A unique seed number to get a deterministic image
 */
async function downloadPlaceholderImage(
    width: number,
    height: number,
    seed: number,
): Promise<Buffer> {
    // picsum.photos/seed/{seed}/{width}/{height} returns a deterministic image
    const url = `https://picsum.photos/seed/${seed}/${width}/${height}`;

    const response = await fetch(url, { redirect: 'follow' });

    if (!response.ok) {
        throw new Error(`Failed to download image from ${url}: ${response.status}`);
    }

    const arrayBuffer = await response.arrayBuffer();
    return Buffer.from(arrayBuffer);
}

/**
 * Upload an image buffer to Firebase Storage and return a Firebase download URL.
 * 
 * Uses a download token in the file metadata to construct a URL compatible with
 * Firebase Storage's uniform bucket-level access (no per-object ACLs needed).
 */
async function uploadImageToStorage(
    filePath: string,
    buffer: Buffer,
    contentType = 'image/jpeg',
): Promise<string> {
    const file = bucket.file(filePath);
    const downloadToken = randomUUID();

    await file.save(buffer, {
        metadata: {
            contentType,
            metadata: {
                firebaseStorageDownloadTokens: downloadToken,
                seeded: 'true',
                seedDate: new Date().toISOString(),
            },
        },
    });

    // Construct the Firebase Storage download URL using the token
    const bucketName = bucket.name;
    const encodedPath = encodeURIComponent(filePath);
    return `https://firebasestorage.googleapis.com/v0/b/${bucketName}/o/${encodedPath}?alt=media&token=${downloadToken}`;
}

/**
 * Download a placeholder and upload it to Storage in one step.
 * Returns the public download URL.
 */
async function seedImage(
    storagePath: string,
    width: number,
    height: number,
    seed: number,
): Promise<string> {
    const buffer = await downloadPlaceholderImage(width, height, seed);
    return uploadImageToStorage(storagePath, buffer);
}

// ─── Storage Wipe ───────────────────────────────────────────────────────────

/**
 * Delete all seeded files from Storage.
 * We delete files under the prefixes used by the seed script.
 */
async function wipeStorage() {
    console.log('⚠️  Wiping seeded storage files...');

    const prefixes = ['seed/users', 'seed/stores', 'seed/products', 'seed/courses', 'seed/resources', 'seed/events', 'seed/desapega'];

    for (const prefix of prefixes) {
        try {
            const [files] = await bucket.getFiles({ prefix });
            if (files.length > 0) {
                await Promise.all(files.map(f => f.delete()));
                console.log(`   - Deleted ${files.length} files from ${prefix}/`);
            } else {
                console.log(`   - No files to delete in ${prefix}/`);
            }
        } catch (e) {
            // If the prefix doesn't exist, that's fine
            console.log(` ${e} - Skipping ${prefix}/ (not found or empty)`);
        }
    }

    console.log('✅ Storage wiped\n');
}

// ─── Firestore Wipe ────────────────────────────────────────────────────────

async function wipeDatabase() {
    console.log('⚠️  Wiping database...');

    // Include legacy top-level 'products' collection to prevent orphaned docs
    // from breaking collectionGroup queries (which match both subcollections and top-level)
    // Note: 'users' is NOT included to preserve existing user accounts and roles
    const collections = [
        'stores',
        'courses',
        'products',
        'resources',
        'events',
        'desapega_items',
        'desapega_chat_groups',
        'desapega_chat_messages',
        'desapega_chat_memberships',
        'audit_logs',
        'active_sessions',
        'mentors',
        'mentorship_requests',
        'support_tickets',
        'ticket_messages',
    ];

    for (const col of collections) {
        const snapshot = await adminDb.collection(col).get();

        if (snapshot.empty) {
            console.log(`   - No documents to delete in ${col}`);
            continue;
        }

        // Firestore batches support max 500 operations
        const batchSize = 500;
        const docs = snapshot.docs;

        for (let i = 0; i < docs.length; i += batchSize) {
            const batch = adminDb.batch();
            const chunk = docs.slice(i, i + batchSize);

            for (const doc of chunk) {
                // Delete subcollections first (products, modules, enrollments)
                const subcollections = await doc.ref.listCollections();
                for (const subcol of subcollections) {
                    const subDocs = await subcol.get();
                    for (const subDoc of subDocs.docs) {
                        batch.delete(subDoc.ref);
                    }
                }
                batch.delete(doc.ref);
            }

            await batch.commit();
        }

        console.log(`   - Deleted all documents from ${col}`);
    }

    console.log('✅ Database wiped\n');
}

// ─── Seed Functions ─────────────────────────────────────────────────────────

// Seed counter to ensure each image gets a unique picsum seed
let imageSeedCounter = 1000;
function nextSeed(): number {
    return imageSeedCounter++;
}

// Map of uid -> OwnerRef, populated by seedUsers() and consumed by seedStores()/seedCourses()
const ownerRefs: Record<string, OwnerRef> = {};

async function seedUsers() {
    console.log('📝 Seeding users (merging with existing)...');

    const users = [
        {
            uid: 'user_1',
            email: 'maria.silva@example.com',
            displayName: 'Maria Silva',
            role: 'vendedor' as UserRole,
            region: '1ª Região',
            nucleo_local: 'Estrela Brilhante',
            state: 'SP',
            stateName: 'São Paulo',
            city: 'São Paulo',
            phone: '11999990001',
            badges: ['Vendedor Verificado', 'Membro Ativo'],
            interests: ['vendedor'] as string[],
        },
        {
            uid: 'user_2',
            email: 'joao.santos@example.com',
            displayName: 'João Santos',
            role: 'vendedor' as UserRole,
            region: '2ª Região',
            nucleo_local: 'Fortaleza',
            state: 'RJ',
            stateName: 'Rio de Janeiro',
            city: 'Rio de Janeiro',
            phone: '21999990002',
            badges: ['Vendedor Verificado'],
            interests: ['vendedor'] as string[],
        },
        {
            uid: 'user_3',
            email: 'ana.costa@example.com',
            displayName: 'Ana Costa',
            role: 'instrutor' as UserRole,
            region: '3ª Região',
            nucleo_local: 'Fortaleza do Mestre',
            state: 'PR',
            stateName: 'Paraná',
            city: 'Curitiba',
            phone: '41999990003',
            badges: ['Instrutor Certificado', 'Mentor Experiente'],
            interests: ['instrutor'] as string[],
        },
        {
            uid: 'user_4',
            email: 'carlos.oliveira@example.com',
            displayName: 'Carlos Oliveira',
            role: 'vendedor' as UserRole,
            region: '4ª Região',
            nucleo_local: 'Linha de Tucunacá',
            state: 'PA',
            stateName: 'Pará',
            city: 'Belém',
            phone: '91999990004',
            badges: ['Vendedor Verificado', 'Produtos Sustentáveis'],
            interests: ['vendedor', 'comprador'] as string[],
        },
        {
            uid: 'user_5',
            email: 'lucia.ferreira@example.com',
            displayName: 'Lúcia Ferreira',
            role: 'vendedor' as UserRole,
            region: '5ª Região',
            nucleo_local: 'Flor Divina',
            state: 'PE',
            stateName: 'Pernambuco',
            city: 'Recife',
            phone: '81999990005',
            badges: ['Vendedor Verificado', 'Destaque Regional'],
            interests: ['vendedor'] as string[],
        },
        {
            uid: 'user_6',
            email: 'roberto.alves@example.com',
            displayName: 'Roberto Alves',
            role: 'membro' as UserRole,
            region: '1ª Região',
            nucleo_local: 'Estrela Brilhante',
            state: 'SP',
            stateName: 'São Paulo',
            city: 'Campinas',
            phone: '19999990006',
            badges: [],
            interests: ['comprador'] as string[],
        },
        {
            uid: 'user_7',
            email: 'fernanda.lima@example.com',
            displayName: 'Fernanda Lima',
            role: 'instrutor' as UserRole,
            region: '1ª Região',
            nucleo_local: 'Fortaleza',
            state: 'SP',
            stateName: 'São Paulo',
            city: 'Santos',
            phone: '13999990007',
            badges: ['Instrutor Certificado', 'Especialista em Marketing'],
            interests: ['instrutor', 'vendedor'] as string[],
        },
        {
            uid: 'user_8',
            email: 'pedro.souza@example.com',
            displayName: 'Pedro Souza',
            role: 'vendedor' as UserRole,
            region: '3ª Região',
            nucleo_local: 'Flor Divina',
            state: 'CE',
            stateName: 'Ceará',
            city: 'Fortaleza',
            phone: '85999990008',
            badges: ['Vendedor Verificado', 'Produto Local'],
            interests: ['vendedor'] as string[],
        },
        {
            uid: 'user_9',
            email: 'camila.rocha@example.com',
            displayName: 'Camila Rocha',
            role: 'vendedor' as UserRole,
            region: '6ª Região',
            nucleo_local: 'Rei Salomão',
            state: 'MG',
            stateName: 'Minas Gerais',
            city: 'Belo Horizonte',
            phone: '31999990009',
            badges: ['Vendedor Verificado'],
            interests: ['vendedor'] as string[],
        },
        {
            uid: 'user_10',
            email: 'marcos.pereira@example.com',
            displayName: 'Marcos Pereira',
            role: 'vendedor' as UserRole,
            region: '7ª Região',
            nucleo_local: 'Mestre Irineu',
            state: 'GO',
            stateName: 'Goiás',
            city: 'Goiânia',
            phone: '62999990010',
            badges: ['Vendedor Verificado', 'Produto Artesanal'],
            interests: ['vendedor', 'comprador'] as string[],
        },
        {
            uid: 'user_11',
            email: 'patricia.mendes@example.com',
            displayName: 'Patrícia Mendes',
            role: 'vendedor' as UserRole,
            region: '8ª Região',
            nucleo_local: 'Estrela da Manhã',
            state: 'DF',
            stateName: 'Distrito Federal',
            city: 'Brasília',
            phone: '61999990011',
            badges: ['Vendedor Verificado', 'Destaque Regional'],
            interests: ['vendedor'] as string[],
        },
        {
            uid: 'user_12',
            email: 'rafael.nunes@example.com',
            displayName: 'Rafael Nunes',
            role: 'vendedor' as UserRole,
            region: '9ª Região',
            nucleo_local: 'São José',
            state: 'RS',
            stateName: 'Rio Grande do Sul',
            city: 'Porto Alegre',
            phone: '51999990012',
            badges: ['Vendedor Verificado'],
            interests: ['vendedor'] as string[],
        },
        {
            uid: 'user_13',
            email: 'isabela.martins@example.com',
            displayName: 'Isabela Martins',
            role: 'vendedor' as UserRole,
            region: '10ª Região',
            nucleo_local: 'Príncipe Espadarte',
            state: 'AM',
            stateName: 'Amazonas',
            city: 'Manaus',
            phone: '92999990013',
            badges: ['Vendedor Verificado', 'Membro Ativo'],
            interests: ['vendedor', 'comprador'] as string[],
        },
        {
            uid: 'user_14',
            email: 'paulo.rodrigues@example.com',
            displayName: 'Paulo Rodrigues',
            role: 'vendedor' as UserRole,
            region: '11ª Região',
            nucleo_local: 'Porto da Minha Terra',
            state: 'BA',
            stateName: 'Bahia',
            city: 'Salvador',
            phone: '71999990014',
            badges: ['Vendedor Verificado', 'Destaque Regional'],
            interests: ['vendedor'] as string[],
        },
    ];

    console.log('   📸 Uploading user profile photos...');

    for (const user of users) {
        // Upload a profile photo for each user (200x200 square avatar)
        const photoURL = await seedImage(
            `seed/users/${user.uid}/photo.jpg`,
            200,
            200,
            nextSeed(),
        );

        // Populate the ownerRefs map for use by seedStores()/seedCourses()
        ownerRefs[user.uid] = {
            uid: user.uid,
            displayName: user.displayName,
            email: user.email,
            photoURL,
        };

        await adminDb.collection('users').doc(user.uid).set({
            ...user,
            photoURL,
            createdAt: new Date(),
            updatedAt: new Date(),
        }, { merge: true });
    }

    console.log(`✅ Upserted ${users.length} users with profile photos`);
}

async function seedStores() {
    console.log('📝 Seeding stores...');

    const stores = [
        {
            id: 'store_1',
            name: 'Arte em Crochê da Maria',
            description: 'Peças artesanais em crochê feitas com carinho. Bolsas, toalhas, tapetes e muito mais!',
            ownerId: 'user_1',
            region: '1ª Região',
            whatsappPhone: '11999990001',
            status: 'approved' as StoreStatus,
            rating_avg: 4.8,
            rating_count: 24,
            categories: ['Artesanato', 'Moda & Vestuário'],
            subscriptionPlan: 'premium',
        },
        {
            id: 'store_2',
            name: 'Sabores da Terra',
            description: 'Produtos orgânicos direto do produtor. Hortaliças, frutas, mel e muito mais!',
            ownerId: 'user_2',
            region: '2ª Região',
            whatsappPhone: '21999990002',
            status: 'approved' as StoreStatus,
            rating_avg: 4.9,
            rating_count: 38,
            categories: ['Alimentos & Gastronomia', 'Produtos Orgânicos'],
            subscriptionPlan: 'premium',
        },
        {
            id: 'store_3',
            name: 'Artesanato Amazônico',
            description: 'Arte e cultura da Amazônia em cada peça. Produtos sustentáveis e únicos.',
            ownerId: 'user_4',
            region: '4ª Região',
            whatsappPhone: '91999990004',
            status: 'approved' as StoreStatus,
            rating_avg: 4.7,
            rating_count: 15,
            categories: ['Artesanato', 'Casa & Decoração'],
        },
        {
            id: 'store_4',
            name: 'Delícias do Cerrado',
            description: 'Alimentos típicos do Cerrado brasileiro. Baru, pequi, mel selvagem e mais.',
            ownerId: 'user_5',
            region: '5ª Região',
            whatsappPhone: '81999990005',
            status: 'approved' as StoreStatus,
            rating_avg: 4.6,
            rating_count: 12,
            categories: ['Alimentos & Gastronomia'],
        },
        {
            id: 'store_5',
            name: 'Moda Nordestina',
            description: 'Roupas e acessórios com o estilo e cores do Nordeste',
            ownerId: 'user_8',
            region: '3ª Região',
            whatsappPhone: '85999990008',
            status: 'approved' as StoreStatus,
            rating_avg: 4.5,
            rating_count: 19,
            categories: ['Moda & Vestuário'],
        },
        {
            id: 'store_6',
            name: 'Oficina do Roberto – Consultoria Empresarial',
            description: 'Consultoria em gestão e planejamento estratégico para micro e pequenos empreendedores da comunidade.',
            ownerId: 'user_6',
            region: '1ª Região',
            whatsappPhone: '19999990006',
            status: 'pending_registration' as StoreStatus,
            rating_avg: 0,
            rating_count: 0,
            categories: ['Serviços Profissionais'],
            goal: 'Oferecer consultoria acessível para irmãos empreendedores que estão começando seus negócios.',
        },
        {
            id: 'store_7',
            name: 'Cosméticos Naturais da Camila',
            description: 'Produtos de beleza artesanais feitos com ingredientes naturais e orgânicos. Sabonetes, óleos essenciais, cremes e mais.',
            ownerId: 'user_9',
            region: '6ª Região',
            whatsappPhone: '31999990009',
            status: 'approved' as StoreStatus,
            rating_avg: 4.9,
            rating_count: 31,
            categories: ['Beleza & Cosméticos', 'Saúde & Bem-Estar'],
        },
        {
            id: 'store_8',
            name: 'Marcenaria & Decoração Pereira',
            description: 'Móveis rústicos e peças decorativas em madeira de reflorestamento. Trabalho artesanal com acabamento premium.',
            ownerId: 'user_10',
            region: '7ª Região',
            whatsappPhone: '62999990010',
            status: 'approved' as StoreStatus,
            rating_avg: 4.7,
            rating_count: 22,
            categories: ['Artesanato', 'Casa & Decoração'],
        },
        {
            id: 'store_9',
            name: 'Ateliê Patrícia Mendes – Bordados e Tecidos Artesanais',
            description: 'Roupas sob medida, bordados à mão e tecidos exclusivos. Moda autoral com identidade brasileira.',
            ownerId: 'user_11',
            region: '8ª Região',
            whatsappPhone: '61999990011',
            status: 'approved' as StoreStatus,
            rating_avg: 4.8,
            rating_count: 17,
            categories: ['Moda & Vestuário', 'Artesanato'],
        },
        {
            id: 'store_10',
            name: 'Tech Soluções Comunitárias',
            description: 'Serviços de tecnologia acessíveis para pequenos empreendedores. Sites, lojas virtuais e suporte técnico.',
            ownerId: 'user_12',
            region: '9ª Região',
            whatsappPhone: '51999990012',
            status: 'approved' as StoreStatus,
            rating_avg: 4.4,
            rating_count: 9,
            categories: ['Tecnologia', 'Serviços Profissionais'],
        },
        {
            id: 'store_11',
            name: 'Ervas & Temperos da Isabela',
            description: 'Temperos frescos e ervas medicinais cultivados de forma sustentável. Chás, especiarias e kits de cultivo.',
            ownerId: 'user_13',
            region: '10ª Região',
            whatsappPhone: '92999990013',
            status: 'approved' as StoreStatus,
            rating_avg: 4.6,
            rating_count: 14,
            categories: ['Alimentos & Gastronomia', 'Saúde & Bem-Estar'],
        },
    ];

    console.log('   📸 Uploading store logos and covers...');

    for (const store of stores) {
        // Upload logo (300x300 square) and cover (1200x400 banner)
        const [logoImage, coverImage] = await Promise.all([
            seedImage(`seed/stores/${store.id}/logo.jpg`, 300, 300, nextSeed()),
            seedImage(`seed/stores/${store.id}/cover.jpg`, 1200, 400, nextSeed()),
        ]);

        await adminDb.collection('stores').doc(store.id).set({
            ...store,
            owner: ownerRefs[store.ownerId],
            logoImage,
            coverImage,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }

    console.log(`✅ Created ${stores.length} stores with logos and covers`);
}

async function seedProducts() {
    console.log('📝 Seeding products...');

    const products = [
        // Store 1 - Arte em Crochê
        {
            id: 'product_1',
            storeId: 'store_1',
            storeName: 'Arte em Crochê da Maria',
            region: '1ª Região',
            title: 'Bolsa de crochê média',
            description: 'Bolsa artesanal feita em crochê com alça reforçada. Perfeita para o dia a dia!',
            price: 89.90,
            tags: ['artesanato', 'bolsa', 'crochê', 'moda'],
            is_featured: true,
            featuredUntil: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
            viewCount: 154,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_2',
            storeId: 'store_1',
            storeName: 'Arte em Crochê da Maria',
            region: '1ª Região',
            title: 'Toalha de mesa artesanal',
            description: 'Toalha de mesa em crochê, 1.5m x 1.5m. Linda para decorar sua casa!',
            price: 150.00,
            tags: ['artesanato', 'crochê', 'decoração', 'casa'],
            is_featured: false,
            viewCount: 42,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        {
            id: 'product_3',
            storeId: 'store_1',
            storeName: 'Arte em Crochê da Maria',
            region: '1ª Região',
            title: 'Jogo americano (4 peças)',
            description: 'Conjunto com 4 jogos americanos em crochê para sua mesa',
            price: 75.00,
            tags: ['artesanato', 'crochê', 'decoração', 'mesa'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 2 - Sabores da Terra
        {
            id: 'product_4',
            storeId: 'store_2',
            storeName: 'Sabores da Terra',
            region: '2ª Região',
            title: 'Cesta de hortaliças orgânicas',
            description: 'Cesta com variedade de hortaliças da estação, colhidas na semana',
            price: 45.00,
            tags: ['alimentos', 'orgânico', 'hortaliças', 'saudável'],
            is_featured: true,
            featuredUntil: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // Vencida
            viewCount: 300,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_5',
            storeId: 'store_2',
            storeName: 'Sabores da Terra',
            region: '2ª Região',
            title: 'Mel orgânico 500g',
            description: 'Mel puro de abelhas sem ferrão, produção artesanal',
            price: 35.00,
            tags: ['alimentos', 'mel', 'orgânico', 'natural'],
            is_featured: true,
            featuredUntil: new Date(Date.now() + 5 * 24 * 60 * 60 * 1000), // Ativa
            viewCount: 89,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        {
            id: 'product_6',
            storeId: 'store_2',
            storeName: 'Sabores da Terra',
            region: '2ª Região',
            title: 'Ovos caipira (dúzia)',
            description: 'Ovos de galinhas criadas soltas, alimentação natural',
            price: 18.00,
            tags: ['alimentos', 'ovos', 'caipira', 'natural'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 3 - Artesanato Amazônico
        {
            id: 'product_7',
            storeId: 'store_3',
            storeName: 'Artesanato Amazônico',
            region: '4ª Região',
            title: 'Colar de sementes amazônicas',
            description: 'Colar artesanal feito com sementes nativas da Amazônia',
            price: 45.00,
            tags: ['artesanato', 'acessório', 'amazônia', 'sustentável'],
            is_featured: true,
            featuredUntil: new Date(Date.now() + 15 * 24 * 60 * 60 * 1000), // Ativa
            viewCount: 220,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_8',
            storeId: 'store_3',
            storeName: 'Artesanato Amazônico',
            region: '4ª Região',
            title: 'Cestaria indígena',
            description: 'Cesta artesanal com técnica tradicional indígena',
            price: 120.00,
            tags: ['artesanato', 'cestaria', 'indígena', 'cultura'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 4 - Delícias do Cerrado
        {
            id: 'product_9',
            storeId: 'store_4',
            storeName: 'Delícias do Cerrado',
            region: '5ª Região',
            title: 'Castanha de baru torrada 200g',
            description: 'Castanha de baru torrada e levemente salgada',
            price: 28.00,
            tags: ['alimentos', 'cerrado', 'castanha', 'snack'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        {
            id: 'product_10',
            storeId: 'store_4',
            storeName: 'Delícias do Cerrado',
            region: '5ª Região',
            title: 'Doce de pequi caseiro 300g',
            description: 'Doce tradicional de pequi, receita da vovó',
            price: 22.00,
            tags: ['alimentos', 'cerrado', 'doce', 'regional'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 5 - Moda Nordestina
        {
            id: 'product_11',
            storeId: 'store_5',
            storeName: 'Moda Nordestina',
            region: '3ª Região',
            title: 'Vestido estampado nordestino',
            description: 'Vestido leve com estampas inspiradas na cultura nordestina',
            price: 95.00,
            tags: ['vestuário', 'vestido', 'moda', 'nordeste'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_12',
            storeId: 'store_5',
            storeName: 'Moda Nordestina',
            region: '3ª Região',
            title: 'Chapéu de palha decorado',
            description: 'Chapéu de palha com decoração artesanal',
            price: 42.00,
            tags: ['acessório', 'chapéu', 'artesanato', 'moda'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 7 - Cosméticos Naturais da Camila
        {
            id: 'product_13',
            storeId: 'store_7',
            storeName: 'Cosméticos Naturais da Camila',
            region: '6ª Região',
            title: 'Kit sabonetes artesanais (5 unidades)',
            description: 'Sabonetes feitos à mão com óleos essenciais e ingredientes naturais. Aromas: lavanda, capim-limão, hortelã, camomila e alecrim.',
            price: 65.00,
            tags: ['cosméticos', 'sabonete', 'natural', 'artesanal'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_14',
            storeId: 'store_7',
            storeName: 'Cosméticos Naturais da Camila',
            region: '6ª Região',
            title: 'Óleo essencial de lavanda 10ml',
            description: 'Óleo essencial puro de lavanda, ideal para aromaterapia e cuidados com a pele.',
            price: 38.00,
            tags: ['cosméticos', 'óleo essencial', 'aromaterapia', 'natural'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        {
            id: 'product_15',
            storeId: 'store_7',
            storeName: 'Cosméticos Naturais da Camila',
            region: '6ª Região',
            title: 'Creme hidratante corporal 200g',
            description: 'Creme hidratante com manteiga de karité e óleo de coco. Pele macia e nutrida.',
            price: 52.00,
            tags: ['cosméticos', 'hidratante', 'natural', 'pele'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 8 - Marcenaria & Decoração Pereira
        {
            id: 'product_16',
            storeId: 'store_8',
            storeName: 'Marcenaria & Decoração Pereira',
            region: '7ª Região',
            title: 'Tábua de corte em madeira nobre',
            description: 'Tábua artesanal em madeira de reflorestamento com acabamento em óleo mineral. 40x25cm.',
            price: 135.00,
            tags: ['marcenaria', 'cozinha', 'madeira', 'artesanal'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_17',
            storeId: 'store_8',
            storeName: 'Marcenaria & Decoração Pereira',
            region: '7ª Região',
            title: 'Prateleira flutuante rústica 60cm',
            description: 'Prateleira de parede em madeira maciça com suportes ocultos. Estilo rústico.',
            price: 89.00,
            tags: ['marcenaria', 'decoração', 'madeira', 'prateleira'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 9 - Ateliê Patrícia Mendes
        {
            id: 'product_18',
            storeId: 'store_9',
            storeName: 'Ateliê Patrícia Mendes – Bordados e Tecidos Artesanais',
            region: '8ª Região',
            title: 'Blusa bordada à mão (sob medida)',
            description: 'Blusa em algodão com bordado artesanal exclusivo. Feita sob medida conforme suas preferências.',
            price: 180.00,
            tags: ['vestuário', 'bordado', 'sob medida', 'artesanal'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_19',
            storeId: 'store_9',
            storeName: 'Ateliê Patrícia Mendes – Bordados e Tecidos Artesanais',
            region: '8ª Região',
            title: 'Kit bordado para iniciantes',
            description: 'Kit completo com bastidor, linhas, agulhas e tecido estampado com guia de pontos. Ideal para quem quer aprender.',
            price: 55.00,
            tags: ['bordado', 'kit', 'educação', 'artesanato'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 10 - Tech Soluções Comunitárias
        {
            id: 'product_20',
            storeId: 'store_10',
            storeName: 'Tech Soluções Comunitárias',
            region: '9ª Região',
            title: 'Criação de site profissional',
            description: 'Site responsivo com até 5 páginas, domínio próprio e hospedagem inclusa por 1 ano. Ideal para pequenos negócios.',
            price: 350.00,
            tags: ['tecnologia', 'site', 'web', 'serviço'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        {
            id: 'product_21',
            storeId: 'store_10',
            storeName: 'Tech Soluções Comunitárias',
            region: '9ª Região',
            title: 'Consultoria digital para empreendedores',
            description: 'Sessão de 2 horas para orientar sua presença digital: redes sociais, Google Meu Negócio, WhatsApp Business.',
            price: 120.00,
            tags: ['tecnologia', 'consultoria', 'digital', 'marketing'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        // Store 11 - Ervas & Temperos da Isabela
        {
            id: 'product_22',
            storeId: 'store_11',
            storeName: 'Ervas & Temperos da Isabela',
            region: '10ª Região',
            title: 'Kit de temperos frescos (6 potes)',
            description: 'Potes com manjericão, alecrim, tomilho, orégano, salsinha e cebolinha desidratados. Sem conservantes.',
            price: 48.00,
            tags: ['alimentos', 'tempero', 'ervas', 'natural'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
        {
            id: 'product_23',
            storeId: 'store_11',
            storeName: 'Ervas & Temperos da Isabela',
            region: '10ª Região',
            title: 'Chá de camomila artesanal 50g',
            description: 'Camomila colhida à mão e seca naturalmente. Sabor puro e aroma intenso.',
            price: 18.00,
            tags: ['alimentos', 'chá', 'ervas', 'saúde'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            imageCount: 1,
        },
        {
            id: 'product_24',
            storeId: 'store_11',
            storeName: 'Ervas & Temperos da Isabela',
            region: '10ª Região',
            title: 'Kit de cultivo de ervas em casa',
            description: 'Kit com vasinhos, terra adubada e sementes de 4 ervas para cultivar em casa. Acompanha manual ilustrado.',
            price: 62.00,
            tags: ['alimentos', 'cultivo', 'sustentável', 'ervas'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            imageCount: 2,
        },
    ];

    console.log('   📸 Uploading product images...');

    for (const product of products) {
        const { imageCount, ...productData } = product;

        // Upload 1-2 product images (600x600 square product photos)
        const imagePromises: Promise<string>[] = [];
        for (let i = 0; i < imageCount; i++) {
            imagePromises.push(
                seedImage(
                    `seed/products/${product.storeId}/${product.id}_${i}.jpg`,
                    600,
                    600,
                    nextSeed(),
                )
            );
        }
        const images = await Promise.all(imagePromises);

        // Write to store's products subcollection
        await adminDb.collection('stores').doc(product.storeId).collection('products').doc(product.id).set({
            ...productData,
            viewCount: productData.viewCount ?? 0,
            images,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }

    console.log(`✅ Created ${products.length} products with images`);
}

async function seedCourses() {
    console.log('📝 Seeding courses...');

    const courses = [
        {
            id: 'course_1',
            instructorId: 'user_3',
            title: 'Gestão Financeira para Pequenos Negócios',
            description: 'Aprenda a controlar as finanças do seu negócio de forma simples e eficaz. Conceitos básicos, fluxo de caixa e mais!',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'Iniciante' as CourseLevel,
            tags: ['gestão', 'finanças', 'negócios'],
            enrollmentCount: 142,
            rating_avg: 4.8,
            isFree: false,
            price: 99.90,
            salesMode: 'whatsapp_manual',
            providerWhatsApp: '41999990003',
            modality: 'online',
            meetingUrl: 'https://meet.google.com/abc-defg-hij',
        },
        {
            id: 'course_2',
            instructorId: 'user_3',
            title: 'Marketing Digital para Iniciantes',
            description: 'Descubra como divulgar seu negócio nas redes sociais e conquistar mais clientes',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'Iniciante' as CourseLevel,
            tags: ['marketing', 'digital', 'redes sociais'],
            enrollmentCount: 238,
            rating_avg: 4.9,
            isFree: true,
            price: 0,
            salesMode: 'free_auto',
            modality: 'online',
            meetingUrl: 'https://zoom.us/j/123456789',
        },
        {
            id: 'course_3',
            instructorId: 'user_7',
            title: 'Fotografia de Produtos com Celular',
            description: 'Tire fotos profissionais dos seus produtos usando apenas o celular. Aprenda técnicas de iluminação e composição.',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'Iniciante' as CourseLevel,
            tags: ['fotografia', 'marketing', 'produtos'],
            enrollmentCount: 187,
            rating_avg: 4.7,
            isFree: false,
            price: 49.90,
            salesMode: 'whatsapp_manual',
            providerWhatsApp: '13999990007',
            modality: 'presencial',
            address: 'Rua das Flores, 123, Centro - SP',
        },
        {
            id: 'course_4',
            instructorId: 'user_3',
            title: 'Precificação Inteligente',
            description: 'Como calcular o preço dos seus produtos de forma justa e lucrativa',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'Intermediário' as CourseLevel,
            tags: ['gestão', 'finanças', 'vendas'],
            enrollmentCount: 95,
            rating_avg: 4.6,
            isFree: false,
            price: 149.90,
            salesMode: 'whatsapp_manual',
            providerWhatsApp: '41999990003',
            modality: 'online',
            meetingUrl: 'https://meet.google.com/xyz-cvbn-mkl',
        },
        {
            id: 'course_5',
            instructorId: 'user_7',
            title: 'Estratégias de Vendas Online',
            description: 'Técnicas comprovadas para vender mais pela internet e fidelizar clientes',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'Intermediário' as CourseLevel,
            tags: ['vendas', 'online', 'estratégia'],
            enrollmentCount: 156,
            rating_avg: 4.8,
            isFree: true,
            price: 0,
            salesMode: 'free_auto',
            modality: 'online',
            meetingUrl: 'https://zoom.us/j/987654321',
        },
        {
            id: 'course_6',
            instructorId: 'user_3',
            title: 'Atendimento ao Cliente de Excelência',
            description: 'Como encantar seus clientes e transformá-los em promotores do seu negócio',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'Iniciante' as CourseLevel,
            tags: ['atendimento', 'cliente', 'vendas'],
            enrollmentCount: 203,
            rating_avg: 4.9,
            isFree: false,
            price: 79.90,
            salesMode: 'whatsapp_manual',
            providerWhatsApp: '41999990003',
            modality: 'presencial',
            address: 'Av. Paulista, 1000 - Bela Vista, SP',
        },
        {
            id: 'course_7',
            instructorId: 'user_7',
            title: 'Embalagens Criativas para Seus Produtos',
            description: 'Aprenda a criar embalagens atrativas que valorizam seus produtos',
            modules: [],
            status: 'pending_review' as CourseStatus,
            level: 'Iniciante' as CourseLevel,
            tags: ['design', 'embalagem', 'produtos'],
            enrollmentCount: 0,
            rating_avg: 0,
            isFree: false,
            price: 89.90,
            salesMode: 'whatsapp_manual',
            providerWhatsApp: '13999990007',
            modality: 'online',
            meetingUrl: 'https://meet.google.com/qwe-rtyu-iop',
        },
    ];

    console.log('   📸 Uploading course cover images...');

    for (const course of courses) {
        // Upload cover image (1200x630 - social/card aspect ratio)
        const coverImage = await seedImage(
            `seed/courses/${course.id}/cover.jpg`,
            1200,
            630,
            nextSeed(),
        );

        await adminDb.collection('courses').doc(course.id).set({
            ...course,
            owner: ownerRefs[course.instructorId],
            coverImage,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }

    console.log(`✅ Created ${courses.length} courses with cover images`);
}

async function seedCourseModules() {
    console.log('📝 Seeding course modules and lessons...');

    const modules = [
        // Course 1 - Gestão Financeira
        {
            id: 'module_1_1',
            title: 'Introdução à Gestão Financeira',
            description: 'Conceitos básicos e importância do controle financeiro',
            order: 1,
            lessons: [
                {
                    id: 'lesson_1_1_1',
                    title: 'Por que controlar as finanças?',
                    description: 'Entenda a importância do controle financeiro',
                    videoUrl: 'https://www.youtube.com/watch?v=R6A1N5M6Q5E',
                    duration: 15,
                    order: 1,
                    materials: [
                        {
                            id: 'material_1_1_1_md',
                            title: 'Resumo da Aula (Markdown)',
                            type: 'markdown',
                            markdown: '# Controle Financeiro\n\n- Receita\n- Despesa\n- Lucro\n\n> Dica: registre entradas e saídas diariamente.',
                        },
                        {
                            id: 'material_1_1_1_link',
                            title: 'Planilha de fluxo de caixa (modelo)',
                            type: 'external_link',
                            url: 'https://docs.google.com/spreadsheets/d/1WwR4kY1JQ-cashflow-template/edit',
                            description: 'Você será direcionado para um recurso externo',
                        },
                    ],
                },
                {
                    id: 'lesson_1_1_2',
                    title: 'Principais conceitos financeiros',
                    description: 'Receita, despesa, lucro e mais',
                    videoUrl: 'https://www.youtube.com/watch?v=hyz6J2eYw3g',
                    duration: 20,
                    order: 2,
                    materials: [
                        {
                            id: 'material_1_1_2_md',
                            title: 'Glossário Financeiro',
                            type: 'markdown',
                            markdown: '## Termos importantes\n\n- Margem\n- Ticket médio\n- Capital de giro',
                        },
                    ],
                },
            ],
        },
        {
            id: 'module_1_2',
            title: 'Fluxo de Caixa',
            description: 'Como controlar entradas e saídas de dinheiro',
            order: 2,
            lessons: [
                {
                    id: 'lesson_1_2_1',
                    title: 'O que é fluxo de caixa?',
                    description: 'Conceito e importância',
                    videoUrl: 'https://www.youtube.com/watch?v=0fY6j6m4X34',
                    duration: 18,
                    order: 1,
                    materials: [
                        {
                            id: 'material_1_2_1_link',
                            title: 'Artigo complementar sobre fluxo de caixa',
                            type: 'external_link',
                            url: 'https://www.sebrae.com.br/sites/PortalSebrae/ufs/df/artigos/fluxo-de-caixa',
                        },
                    ],
                },
                {
                    id: 'lesson_1_2_2',
                    title: 'Como montar seu fluxo de caixa',
                    description: 'Passo a passo prático',
                    videoUrl: 'https://www.youtube.com/watch?v=5bM7XfM0dr8',
                    duration: 25,
                    order: 2,
                    materials: [
                        {
                            id: 'material_1_2_2_md',
                            title: 'Checklist de implantação',
                            type: 'markdown',
                            markdown: '- Defina categorias\n- Registre diariamente\n- Revise semanalmente\n- Compare realizado x previsto',
                        },
                    ],
                },
            ],
        },
        // Course 2 - Marketing Digital
        {
            id: 'module_2_1',
            title: 'Fundamentos do Marketing Digital',
            description: 'Conceitos básicos para começar',
            order: 1,
            lessons: [
                {
                    id: 'lesson_2_1_1',
                    title: 'O que é Marketing Digital?',
                    description: 'Introdução ao universo digital',
                    videoUrl: 'https://www.youtube.com/watch?v=Vv8NfGf9Wm8',
                    duration: 12,
                    order: 1,
                    materials: [
                        {
                            id: 'material_2_1_1_md',
                            title: 'Mapa dos canais digitais',
                            type: 'markdown',
                            markdown: '### Canais principais\n\n1. Instagram\n2. WhatsApp\n3. Google Meu Negócio',
                        },
                    ],
                },
                {
                    id: 'lesson_2_1_2',
                    title: 'Conhecendo seu público',
                    description: 'Como identificar e entender seu cliente',
                    videoUrl: 'https://www.youtube.com/watch?v=Ag2W8f8L2A4',
                    duration: 18,
                    order: 2,
                    materials: [
                        {
                            id: 'material_2_1_2_link',
                            title: 'Template de persona',
                            type: 'external_link',
                            url: 'https://www.canva.com/templates/?query=buyer-persona',
                        },
                    ],
                },
            ],
        },
        {
            id: 'module_2_2',
            title: 'Redes Sociais para Negócios',
            description: 'Como usar Instagram, Facebook e WhatsApp',
            order: 2,
            lessons: [
                {
                    id: 'lesson_2_2_1',
                    title: 'Instagram para negócios',
                    description: 'Configuração e primeiras publicações',
                    videoUrl: 'https://www.youtube.com/watch?v=2v8r3M7PjzQ',
                    duration: 22,
                    order: 1,
                    materials: [
                        {
                            id: 'material_2_2_1_md',
                            title: 'Roteiro de 7 posts iniciais',
                            type: 'markdown',
                            markdown: '- Apresentação\n- Prova social\n- Bastidores\n- Oferta\n- FAQ\n- Caso real\n- Chamada para WhatsApp',
                        },
                    ],
                },
                {
                    id: 'lesson_2_2_2',
                    title: 'WhatsApp Business',
                    description: 'Otimize seu atendimento',
                    videoUrl: 'https://www.youtube.com/watch?v=vJxR0Q5Wb7U',
                    duration: 20,
                    order: 2,
                    materials: [
                        {
                            id: 'material_2_2_2_link',
                            title: 'Guia oficial do WhatsApp Business',
                            type: 'external_link',
                            url: 'https://faq.whatsapp.com/business/',
                        },
                    ],
                },
            ],
        },
        {
            id: 'module_3_1',
            title: 'Fundamentos da Fotografia Mobile',
            description: 'Configuração, enquadramento e luz para fotos de produto',
            order: 1,
            lessons: [
                {
                    id: 'lesson_3_1_1',
                    title: 'Luz natural e enquadramento',
                    description: 'Como montar um mini estúdio com recursos simples',
                    videoUrl: 'https://www.youtube.com/watch?v=u6I1vQj3W6Q',
                    duration: 19,
                    order: 1,
                    materials: [
                        {
                            id: 'material_3_1_1_md',
                            title: 'Checklist de setup rápido',
                            type: 'markdown',
                            markdown: '- Janela lateral\n- Fundo neutro\n- Distância da câmera\n- Teste de foco',
                        },
                    ],
                },
            ],
        },
        {
            id: 'module_4_1',
            title: 'Precificação estratégica',
            description: 'Margem, concorrência e percepção de valor',
            order: 1,
            lessons: [
                {
                    id: 'lesson_4_1_1',
                    title: 'Formação do preço com margem',
                    description: 'Estruture seus custos e defina margem mínima',
                    videoUrl: 'https://www.youtube.com/watch?v=fU5x7nA9V8k',
                    duration: 24,
                    order: 1,
                    materials: [
                        {
                            id: 'material_4_1_1_link',
                            title: 'Calculadora de margem',
                            type: 'external_link',
                            url: 'https://www.omie.com.br/blog/como-calcular-margem-de-lucro/',
                        },
                    ],
                },
            ],
        },
        {
            id: 'module_5_1',
            title: 'Vendas online com WhatsApp',
            description: 'Organização de atendimento e follow-up',
            order: 1,
            lessons: [
                {
                    id: 'lesson_5_1_1',
                    title: 'Roteiro de atendimento comercial',
                    description: 'Padronize mensagens para ganhar velocidade',
                    videoUrl: 'https://www.youtube.com/watch?v=0vD0xwJcCzA',
                    duration: 17,
                    order: 1,
                    materials: [
                        {
                            id: 'material_5_1_1_md',
                            title: 'Script de atendimento',
                            type: 'markdown',
                            markdown: '1. Saudação\n2. Diagnóstico\n3. Oferta\n4. Prova social\n5. Fechamento',
                        },
                    ],
                },
            ],
        },
        {
            id: 'module_6_1',
            title: 'Experiência do cliente',
            description: 'Atendimento humanizado e pós-venda',
            order: 1,
            lessons: [
                {
                    id: 'lesson_6_1_1',
                    title: 'Atendimento de excelência em 5 passos',
                    description: 'Modelo prático para equipes pequenas',
                    videoUrl: 'https://www.youtube.com/watch?v=E5xt0D5jT8k',
                    duration: 21,
                    order: 1,
                    materials: [
                        {
                            id: 'material_6_1_1_link',
                            title: 'Boas práticas de atendimento',
                            type: 'external_link',
                            url: 'https://www.sebrae.com.br/sites/PortalSebrae/artigos/atendimento-ao-cliente',
                        },
                    ],
                },
            ],
        },
        {
            id: 'module_7_1',
            title: 'Design de embalagens',
            description: 'Estratégia, identidade e percepção de valor',
            order: 1,
            lessons: [
                {
                    id: 'lesson_7_1_1',
                    title: 'Embalagem como diferencial de marca',
                    description: 'Elementos essenciais para pequena produção',
                    videoUrl: 'https://www.youtube.com/watch?v=Rz-9N0Wl2-o',
                    duration: 16,
                    order: 1,
                    materials: [
                        {
                            id: 'material_7_1_1_md',
                            title: 'Checklist visual da embalagem',
                            type: 'markdown',
                            markdown: '- Nome da marca\n- Informações legais\n- Benefício principal\n- Contato/WhatsApp',
                        },
                    ],
                },
            ],
        },
    ];

    const modulesWithCourseId = modules.map(module => ({
        ...module,
        courseId: 'course_' + module.id.split('_')[1] as string,
    }));

    const modulesByCourse: Record<string, typeof modulesWithCourseId> = {};

    for (const module of modulesWithCourseId) {
        if (!modulesByCourse[module.courseId]) {
            modulesByCourse[module.courseId] = [];
        }
        modulesByCourse[module.courseId].push(module);
    }

    for (const [courseId, courseModules] of Object.entries(modulesByCourse)) {
        for (const module of courseModules) {
            await adminDb.collection('courses').doc(courseId).collection('modules').doc(module.id).set(module);
        }
    }

    console.log(`✅ Created ${modules.length} course modules as subcollection of courses`);
}

async function seedEnrollments() {
    console.log('📝 Seeding enrollments...');

    const enrollments = [
        {
            id: 'enrollment_1',
            userId: 'user_1',
            courseId: 'course_1',
            status: 'approved',
            progress: 45,
            completed_lessons: ['lesson_1_1_1', 'lesson_1_1_2'],
            requestedAt: new Date(Date.now() - 16 * 24 * 60 * 60 * 1000),
            approvedAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
            enrolledAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000),
            lastAccessedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
        },
        {
            id: 'enrollment_2',
            userId: 'user_1',
            courseId: 'course_2',
            status: 'approved',
            progress: 100,
            completed_lessons: ['lesson_2_1_1', 'lesson_2_1_2', 'lesson_2_2_1', 'lesson_2_2_2'],
            requestedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000),
            approvedAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            enrolledAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000),
            lastAccessedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        },
        {
            id: 'enrollment_3',
            userId: 'user_2',
            courseId: 'course_1',
            status: 'approved',
            progress: 25,
            completed_lessons: ['lesson_1_1_1'],
            requestedAt: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000),
            approvedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            enrolledAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
            lastAccessedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
        {
            id: 'enrollment_4',
            userId: 'user_2',
            courseId: 'course_3',
            status: 'pending_payment',
            progress: 60,
            completed_lessons: [],
            requestedAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            paymentContactPhone: '13999990007',
            enrolledAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            lastAccessedAt: new Date(),
        },
        {
            id: 'enrollment_5',
            userId: 'user_4',
            courseId: 'course_2',
            status: 'approved',
            progress: 10,
            completed_lessons: ['lesson_2_1_1'],
            requestedAt: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000),
            approvedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            enrolledAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000),
            lastAccessedAt: new Date(),
        },
        {
            id: 'enrollment_6',
            userId: 'user_6',
            courseId: 'course_1',
            status: 'approved',
            progress: 0,
            completed_lessons: [],
            requestedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
            approvedAt: new Date(),
            enrolledAt: new Date(),
            lastAccessedAt: new Date(),
        },
        {
            id: 'enrollment_7',
            userId: 'user_6',
            courseId: 'course_6',
            status: 'pending_payment',
            progress: 30,
            completed_lessons: [],
            requestedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            paymentContactPhone: '41999990003',
            enrolledAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
            lastAccessedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000),
        },
    ];

    for (const enrollment of enrollments) {
        const courseId = enrollment.courseId;
        await adminDb.collection('courses').doc(courseId).collection('enrollments').doc(enrollment.id).set(enrollment);
    }

    console.log(`✅ Created ${enrollments.length} enrollments as subcollection of courses`);
}

async function seedResources() {
    console.log('📝 Seeding resources...');

    const resources = [
        {
            id: 'resource_1',
            title: 'Modelo de Plano de Negócios',
            description: 'Estrutura completa para você planejar seu novo empreendimento. Inclui análise de mercado, plano financeiro e estratégias de marketing.',
            category: 'Gestão',
            type: 'DOC',
        },
        {
            id: 'resource_2',
            title: 'Planilha de Fluxo de Caixa',
            description: 'Controle as entradas e saídas do seu negócio com facilidade. Planilha pronta com fórmulas automáticas e gráficos.',
            category: 'Finanças',
            type: 'XLS',
        },
        {
            id: 'resource_3',
            title: 'Guia de Marketing para Instagram',
            description: 'Dicas práticas para crescer seu perfil e vender mais. Aprenda a criar conteúdo engajador e usar as ferramentas do Instagram.',
            category: 'Marketing',
            type: 'PDF',
        },
        {
            id: 'resource_4',
            title: 'Modelo de Contrato de Prestação de Serviços',
            description: 'Segurança jurídica para suas negociações. Modelo completo adaptável para diferentes tipos de serviços.',
            category: 'Jurídico',
            type: 'DOC',
        },
        {
            id: 'resource_5',
            title: 'Checklist de Abertura de Empresa',
            description: 'Passo a passo para formalizar o seu negócio. Inclui documentos necessários e prazos importantes.',
            category: 'Gestão',
            type: 'PDF',
        },
        {
            id: 'resource_6',
            title: 'Script de Vendas por WhatsApp',
            description: 'Modelos de mensagens para converter clientes. Templates prontos para diferentes situações de venda.',
            category: 'Vendas',
            type: 'PDF',
        },
        {
            id: 'resource_7',
            title: 'Planilha de Precificação',
            description: 'Calcule o preço ideal dos seus produtos considerando todos os custos. Inclui margem de lucro e impostos.',
            category: 'Finanças',
            type: 'XLS',
        },
        {
            id: 'resource_8',
            title: 'Guia de Fotografia de Produtos',
            description: 'Aprenda a tirar fotos profissionais dos seus produtos usando apenas o celular. Técnicas de iluminação e composição.',
            category: 'Marketing',
            type: 'PDF',
        },
        {
            id: 'resource_9',
            title: 'Modelo de Nota Fiscal',
            description: 'Template para emissão de notas fiscais de serviço. Compatível com principais sistemas de emissão.',
            category: 'Jurídico',
            type: 'DOC',
        },
        {
            id: 'resource_10',
            title: 'Planilha de Controle de Estoque',
            description: 'Mantenha seu estoque organizado e evite perdas. Controle de entrada, saída e alertas de reposição.',
            category: 'Gestão',
            type: 'XLS',
        },
        {
            id: 'resource_11',
            title: 'Guia de Atendimento ao Cliente',
            description: 'Melhore seu atendimento e fidelize clientes. Técnicas de comunicação e resolução de conflitos.',
            category: 'Vendas',
            type: 'PDF',
        },
        {
            id: 'resource_12',
            title: 'Apresentação de Pitch de Vendas',
            description: 'Template de apresentação para apresentar seu negócio a clientes e investidores.',
            category: 'Vendas',
            type: 'PPT',
        },
        {
            id: 'resource_13',
            title: 'Declaração de Imposto de Renda PJ',
            description: 'Guia completo para declarar imposto de renda da sua empresa. Passo a passo simplificado.',
            category: 'Finanças',
            type: 'PDF',
        },
        {
            id: 'resource_14',
            title: 'Modelo de Termo de Compromisso',
            description: 'Documento para formalizar parcerias e acordos comerciais. Modelo personalizável.',
            category: 'Jurídico',
            type: 'DOC',
        },
        {
            id: 'resource_15',
            title: 'Guia de SEO para Pequenos Negócios',
            description: 'Aprenda a otimizar seu site e aparecer nas buscas do Google. Estratégias simples e eficazes.',
            category: 'Marketing',
            type: 'PDF',
        },
    ];

    for (const resource of resources) {
        await adminDb.collection('resources').doc(resource.id).set({
            ...resource,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }

    console.log(`✅ Created ${resources.length} resources`);
}

async function seedEvents() {
    console.log('📝 Seeding events...');

    const today = new Date();
    const getDate = (daysOffset: number) => {
        const date = new Date(today);
        date.setDate(date.getDate() + daysOffset);
        return date.toISOString().split('T')[0];
    };

    const events = [
        {
            id: 'event_1',
            title: 'Workshop de Gestão Financeira',
            description: 'Aprenda a organizar as finanças do seu negócio e planejar o crescimento. Inclui planilhas práticas e mentoria ao vivo.',
            date: getDate(15),
            time: '14:00',
            region: '1ª Região',
            location: 'São Paulo, SP',
            category: 'Workshop',
        },
        {
            id: 'event_2',
            title: 'Feira de Artesanato Regional',
            description: 'Exponha seus produtos e conheça outros artesãos da região. Espaço gratuito para associados UDV.',
            date: getDate(20),
            time: '09:00',
            region: '5ª Região',
            location: 'Recife, PE',
            category: 'Feira',
        },
        {
            id: 'event_3',
            title: 'Networking para Empreendedores',
            description: 'Encontro para trocar experiências e fazer parcerias. Roda de conversas e dinâmicas de networking.',
            date: getDate(10),
            time: '19:00',
            region: '3ª Região',
            location: 'Curitiba, PR',
            category: 'Networking',
        },
        {
            id: 'event_4',
            title: 'Palestra: Marketing Digital',
            description: 'Estratégias para vender mais nas redes sociais. Aprenda a criar conteúdo que converte.',
            date: getDate(25),
            time: '15:00',
            region: '8ª Região',
            location: 'Brasília, DF',
            category: 'Palestra',
        },
        {
            id: 'event_5',
            title: 'Curso Presencial de Costura',
            description: 'Técnicas avançadas de corte e costura para iniciantes. Material incluso.',
            date: getDate(30),
            time: '08:00',
            region: '10ª Região',
            location: 'Manaus, AM',
            category: 'Curso Presencial',
        },
        {
            id: 'event_6',
            title: 'Workshop de Fotografia de Produtos',
            description: 'Aprenda a tirar fotos profissionais com seu celular. Técnicas de iluminação e edição.',
            date: getDate(12),
            time: '10:00',
            region: '2ª Região',
            location: 'Rio de Janeiro, RJ',
            category: 'Workshop',
        },
        {
            id: 'event_7',
            title: 'Feira de Gastronomia Regional',
            description: 'Mostre seus produtos gastronômicos para a comunidade. Prova de produtos e vendas diretas.',
            date: getDate(18),
            time: '11:00',
            region: '4ª Região',
            location: 'Belém, PA',
            category: 'Feira',
        },
        {
            id: 'event_8',
            title: 'Palestra: Precificação e Margem de Lucro',
            description: 'Como definir o preço certo para seus produtos. Análise de custos e estratégias de precificação.',
            date: getDate(22),
            time: '16:00',
            region: '6ª Região',
            location: 'Belo Horizonte, MG',
            category: 'Palestra',
        },
        {
            id: 'event_9',
            title: 'Networking Digital',
            description: 'Conexões online para empreendedores de todas as regiões. Encontro virtual via Google Meet.',
            date: getDate(8),
            time: '20:00',
            region: '1ª Região',
            location: 'Online',
            category: 'Networking',
        },
        {
            id: 'event_10',
            title: 'Curso de Embalagens Criativas',
            description: 'Crie embalagens que valorizam seus produtos. Técnicas com materiais acessíveis.',
            date: getDate(35),
            time: '09:00',
            region: '7ª Região',
            location: 'Goiânia, GO',
            category: 'Curso Presencial',
        },
        {
            id: 'event_11',
            title: 'Workshop de Vendas pelo WhatsApp',
            description: 'Transforme conversas em vendas. Técnicas de persuasão e automatização.',
            date: getDate(14),
            time: '14:00',
            region: '9ª Região',
            location: 'Porto Alegre, RS',
            category: 'Workshop',
        },
        {
            id: 'event_12',
            title: 'Feira de Natal Artesanal',
            description: 'Grande feira de produtos artesanais para o Natal. Oportunidade de vendas expressivas.',
            date: getDate(45),
            time: '10:00',
            region: '11ª Região',
            location: 'Salvador, BA',
            category: 'Feira',
        },
    ];

    for (const event of events) {
        await adminDb.collection('events').doc(event.id).set({
            ...event,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }

    console.log(`✅ Created ${events.length} events`);
}

async function seedDesapegaItems() {
    console.log('📝 Seeding desapega items...');

    const desapegaItems = [
        {
            id: 'desapega_1',
            title: 'iPhone 13 128GB Azul',
            description: 'iPhone 13 em ótimo estado, sem riscos na tela. Bateria com 87% de saúde. Vem com carregador e capa original. Usado por 1 ano.',
            price: 2800.00,
            originalPrice: 5600.00,
            condition: 'semi-novo' as const,
            category: 'Eletrônicos',
            status: 'available' as const,
            sellerId: 'user_1',
            sellerName: 'Maria Silva',
            sellerPhone: '11999990001',
            region: '1ª Região',
            state: 'SP',
            stateName: 'São Paulo',
            city: 'São Paulo',
            imageCount: 2,
        },
        {
            id: 'desapega_2',
            title: 'Sofá 3 lugares cinza',
            description: 'Sofá retrátil e reclinável, cor cinza chumbo. 2,20m de largura. Excelente estado, sem manchas. Compra de 2 anos atrás.',
            price: 1200.00,
            originalPrice: 2400.00,
            condition: 'usado' as const,
            category: 'Móveis',
            status: 'available' as const,
            sellerId: 'user_2',
            sellerName: 'João Santos',
            sellerPhone: '21999990002',
            region: '2ª Região',
            state: 'RJ',
            stateName: 'Rio de Janeiro',
            city: 'Rio de Janeiro',
            imageCount: 2,
        },
        {
            id: 'desapega_3',
            title: 'Bicicleta Mountain Bike Aro 29',
            description: 'Bike com quadro de alumínio, suspensão dianteira, 21 marchas. Pneus novos, freios a disco. Ideal para trilhas.',
            price: 950.00,
            originalPrice: 1900.00,
            condition: 'usado' as const,
            category: 'Esportes',
            status: 'sold' as const,
            donationType: 'receive' as const,
            sellerId: 'user_4',
            sellerName: 'Carlos Oliveira',
            sellerPhone: '91999990004',
            region: '4ª Região',
            state: 'PA',
            stateName: 'Pará',
            city: 'Belém',
            imageCount: 2,
        },
        {
            id: 'desapega_4',
            title: 'PlayStation 5 Digital',
            description: 'PS5 Edição Digital, 825GB de armazenamento. Com 2 controles originais. Comprado há 6 meses, pouco uso.',
            price: 3200.00,
            originalPrice: 6400.00,
            condition: 'semi-novo' as const,
            category: 'Eletrônicos',
            status: 'available' as const,
            sellerId: 'user_5',
            sellerName: 'Lúcia Ferreira',
            sellerPhone: '81999990005',
            region: '5ª Região',
            state: 'PE',
            stateName: 'Pernambuco',
            city: 'Recife',
            imageCount: 2,
        },
        {
            id: 'desapega_5',
            title: 'Geladeira Frost Free 400L',
            description: 'Geladeira Brastemp 400 litros, frost free. Cor branca, em perfeito funcionamento. 4 anos de uso.',
            price: 800.00,
            originalPrice: 1600.00,
            condition: 'usado' as const,
            category: 'Eletrodomésticos',
            status: 'sold' as const,
            donationType: 'donate' as const,
            donationNucleo: 'Núcleo Estrela da Manhã',
            sellerId: 'user_8',
            sellerName: 'Pedro Souza',
            sellerPhone: '85999990008',
            region: '3ª Região',
            state: 'CE',
            stateName: 'Ceará',
            city: 'Fortaleza',
            imageCount: 1,
        },
        {
            id: 'desapega_6',
            title: 'Kit de Panelas Antiaderentes',
            description: 'Conjunto com 5 panelas antiaderentes com tampa de vidro. Usadas apenas algumas vezes. Perfeito para quem está montando casa.',
            price: 150.00,
            condition: 'semi-novo' as const,
            category: 'Casa e Jardim',
            status: 'available' as const,
            sellerId: 'user_9',
            sellerName: 'Camila Rocha',
            sellerPhone: '31999990009',
            region: '6ª Região',
            state: 'MG',
            stateName: 'Minas Gerais',
            city: 'Belo Horizonte',
            imageCount: 1,
        },
        {
            id: 'desapega_7',
            title: 'Guitarra Elétrica Tagima TG-530',
            description: 'Guitarra Tagima TG-530 preta, com case original. Excelente para iniciantes. Cordas novas, braço reto.',
            price: 600.00,
            condition: 'usado' as const,
            category: 'Instrumentos Musicais',
            status: 'available' as const,
            sellerId: 'user_10',
            sellerName: 'Marcos Pereira',
            sellerPhone: '62999990010',
            region: '7ª Região',
            state: 'GO',
            stateName: 'Goiás',
            city: 'Goiânia',
            imageCount: 2,
        },
        {
            id: 'desapega_8',
            title: 'Mesa de Jantar 6 Lugares',
            description: 'Mesa de madeira maciça com 6 cadeiras estofadas. Cor mogno. Tampo retrátil. Estado de novo!',
            price: 1800.00,
            condition: 'novo' as const,
            category: 'Móveis',
            status: 'available' as const,
            sellerId: 'user_11',
            sellerName: 'Patrícia Mendes',
            sellerPhone: '61999990011',
            region: '8ª Região',
            state: 'DF',
            stateName: 'Distrito Federal',
            city: 'Brasília',
            imageCount: 2,
        },
        {
            id: 'desapega_9',
            title: 'MacBook Air M1 256GB',
            description: 'MacBook Air com chip M1, 8GB RAM, 256GB SSD. Cinza espacial. Bateria perfeita, screen protector original.',
            price: 4500.00,
            condition: 'semi-novo' as const,
            category: 'Eletrônicos',
            status: 'available' as const,
            sellerId: 'user_12',
            sellerName: 'Rafael Nunes',
            sellerPhone: '51999990012',
            region: '9ª Região',
            state: 'RS',
            stateName: 'Rio Grande do Sul',
            city: 'Porto Alegre',
            imageCount: 2,
        },
        {
            id: 'desapega_10',
            title: 'Armário de Cozinha 6 Portas',
            description: 'Armário de cozinha com 6 portas e 4 gavetas. Cor branca com puxadores cromados. 1,80m de altura. Montado.',
            price: 350.00,
            condition: 'usado' as const,
            category: 'Móveis',
            status: 'available' as const,
            sellerId: 'user_13',
            sellerName: 'Isabela Martins',
            sellerPhone: '92999990013',
            region: '10ª Região',
            state: 'AM',
            stateName: 'Amazonas',
            city: 'Manaus',
            imageCount: 1,
        },
        {
            id: 'desapega_11',
            title: 'Smart TV Samsung 50" 4K',
            description: 'Smart TV Samsung 50 polegadas, resolução 4K, HDR. Com controle remoto original. Perfeitas condições!',
            price: 1600.00,
            condition: 'semi-novo' as const,
            category: 'Eletrônicos',
            status: 'available' as const,
            sellerId: 'user_6',
            sellerName: 'Roberto Alves',
            sellerPhone: '19999990006',
            region: '1ª Região',
            state: 'SP',
            stateName: 'São Paulo',
            city: 'Campinas',
            imageCount: 2,
        },
        {
            id: 'desapega_12',
            title: 'Jogo de Quartos Completo',
            description: 'Jogo de quartos com guarda-roupa 6 portas, cama box casal e criado-mudo. Todos em madeira. Cor amêndoa.',
            price: 2200.00,
            condition: 'usado' as const,
            category: 'Móveis',
            status: 'available' as const,
            sellerId: 'user_7',
            sellerName: 'Fernanda Lima',
            sellerPhone: '13999990007',
            region: '1ª Região',
            state: 'SP',
            stateName: 'São Paulo',
            city: 'Santos',
            imageCount: 3,
        },
        // 11ª Região items
        {
            id: 'desapega_13',
            title: 'Xbox Series S 512GB',
            description: 'Xbox Series S branco, 512GB de armazenamento. Com 1 controle original. Perfeito estado, pouco uso.',
            price: 1800.00,
            condition: 'semi-novo' as const,
            category: 'Eletrônicos',
            status: 'available' as const,
            sellerId: 'user_14',
            sellerName: 'Paulo Rodrigues',
            sellerPhone: '71999990014',
            region: '11ª Região',
            state: 'BA',
            stateName: 'Bahia',
            city: 'Salvador',
            imageCount: 2,
        },
        {
            id: 'desapega_14',
            title: 'Tênis Nike Air Max 42',
            description: 'Tênis Nike Air Max original, tamanho 42. Cor preto/branco. Usado apenas 3 vezes. Na caixa original.',
            price: 350.00,
            condition: 'semi-novo' as const,
            category: 'Roupas e Acessórios',
            status: 'available' as const,
            sellerId: 'user_14',
            sellerName: 'Paulo Rodrigues',
            sellerPhone: '71999990014',
            region: '11ª Região',
            state: 'BA',
            stateName: 'Bahia',
            city: 'Salvador',
            imageCount: 2,
        },
        {
            id: 'desapega_15',
            title: 'Skate Profissional Completo',
            description: 'Skate com shape de 8.0", trucks de alumínio e rodas 54mm. Ideal para street e rampa.',
            price: 280.00,
            condition: 'usado' as const,
            category: 'Esportes',
            status: 'available' as const,
            sellerId: 'user_14',
            sellerName: 'Paulo Rodrigues',
            sellerPhone: '71999990014',
            region: '11ª Região',
            state: 'BA',
            stateName: 'Bahia',
            city: 'Salvador',
            imageCount: 2,
        },
    ];

    console.log('   📸 Uploading desapega item images...');

    for (const item of desapegaItems) {
        const { imageCount, ...itemData } = item;

        const imagePromises: Promise<string>[] = [];
        for (let i = 0; i < imageCount; i++) {
            imagePromises.push(
                seedImage(
                    `seed/desapega/${item.id}/image_${i}.jpg`,
                    600,
                    600,
                    nextSeed(),
                )
            );
        }
        const images = await Promise.all(imagePromises);

        const whatsappLink = `https://wa.me/55${item.sellerPhone.replace(/\D/g, '')}?text=${encodeURIComponent(`Olá! Vi seu anúncio "${item.title}" no Bazar do Desapego e tenho interesse.`)}`;

        await adminDb.collection('desapega_items').doc(item.id).set({
            ...itemData,
            images,
            whatsappLink,
            sellerPhotoURL: ownerRefs[item.sellerId]?.photoURL || '',
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }

    console.log(`✅ Created ${desapegaItems.length} desapega items with images`);
}

async function seedDesapegaChatGroups() {
    console.log('📝 Seeding desapega chat groups...');

    const chatGroups = [
        // Region groups
        {
            id: 'chat_region_1',
            name: 'Bazar do Desapego - 1ª Região',
            region: '1ª Região',
            state: '',
            stateName: '',
            city: '',
            nucleo: '',
            type: 'region' as const,
            memberCount: 15,
        },
        {
            id: 'chat_region_2',
            name: 'Bazar do Desapego - 2ª Região',
            region: '2ª Região',
            state: '',
            stateName: '',
            city: '',
            nucleo: '',
            type: 'region' as const,
            memberCount: 12,
        },
        {
            id: 'chat_region_3',
            name: 'Bazar do Desapego - 3ª Região',
            region: '3ª Região',
            state: '',
            stateName: '',
            city: '',
            nucleo: '',
            type: 'region' as const,
            memberCount: 18,
        },
        {
            id: 'chat_region_11',
            name: 'Bazar do Desapego - 11ª Região',
            region: '11ª Região',
            state: '',
            stateName: '',
            city: '',
            nucleo: '',
            type: 'region' as const,
            memberCount: 8,
        },
        // City groups
        {
            id: 'chat_city_sp',
            name: 'Bazar do Desapego - São Paulo/SP',
            region: '1ª Região',
            state: 'SP',
            stateName: 'São Paulo',
            city: 'São Paulo',
            nucleo: '',
            type: 'city' as const,
            memberCount: 25,
        },
        {
            id: 'chat_city_rj',
            name: 'Bazar do Desapego - Rio de Janeiro/RJ',
            region: '2ª Região',
            state: 'RJ',
            stateName: 'Rio de Janeiro',
            city: 'Rio de Janeiro',
            nucleo: '',
            type: 'city' as const,
            memberCount: 20,
        },
        {
            id: 'chat_city_fortaleza',
            name: 'Bazar do Desapego - Fortaleza/CE',
            region: '3ª Região',
            state: 'CE',
            stateName: 'Ceará',
            city: 'Fortaleza',
            nucleo: '',
            type: 'city' as const,
            memberCount: 22,
        },
        {
            id: 'chat_city_salvador',
            name: 'Bazar do Desapego - Salvador/BA',
            region: '11ª Região',
            state: 'BA',
            stateName: 'Bahia',
            city: 'Salvador',
            nucleo: '',
            type: 'city' as const,
            memberCount: 14,
        },
    ];

    for (const group of chatGroups) {
        await adminDb.collection('desapega_chat_groups').doc(group.id).set({
            ...group,
            createdAt: new Date(),
            updatedAt: new Date(),
        });
    }

    console.log(`✅ Created ${chatGroups.length} desapega chat groups`);
}

async function seedActiveSessions() {
    console.log('📝 Seeding active sessions...');

    const now = Date.now();
    const sessions = [
        {
            id: 'session_user_1',
            userId: 'user_1',
            userRole: 'vendedor',
            region: '1ª Região',
            pathname: '/my-store',
            lastSeen: new Date(now - 15 * 1000),
            createdAt: new Date(now - 20 * 60 * 1000),
            updatedAt: new Date(now - 15 * 1000),
        },
        {
            id: 'session_user_3',
            userId: 'user_3',
            userRole: 'instrutor',
            region: '3ª Região',
            pathname: '/my-courses',
            lastSeen: new Date(now - 22 * 1000),
            createdAt: new Date(now - 35 * 60 * 1000),
            updatedAt: new Date(now - 22 * 1000),
        },
        {
            id: 'session_admin_seed',
            userId: 'admin_seed',
            userRole: 'administrador',
            region: '11ª Região',
            pathname: '/admin/metrics',
            lastSeen: new Date(now - 8 * 1000),
            createdAt: new Date(now - 10 * 60 * 1000),
            updatedAt: new Date(now - 8 * 1000),
        },
    ];

    for (const session of sessions) {
        await adminDb.collection('active_sessions').doc(session.id).set(session);
    }

    console.log(`✅ Created ${sessions.length} active sessions`);
}

async function seedAuditLogs() {
    console.log('📝 Seeding audit logs...');

    const now = Date.now();
    const logs = [
        {
            id: 'audit_user_login_1',
            action: 'USER_LOGIN',
            entityType: 'user',
            entityId: 'user_14',
            entityName: 'Paulo Rodrigues',
            metadata: { method: 'email' },
            context: {
                userId: 'user_14',
                userEmail: 'paulo.rodrigues@example.com',
                userRole: 'vendedor',
                region: '11ª Região',
                source: 'auth',
            },
            timestamp: new Date(now - 55 * 60 * 1000),
        },
        {
            id: 'audit_store_created_1',
            action: 'STORE_CREATED',
            entityType: 'store',
            entityId: 'store_6',
            entityName: 'Oficina do Roberto – Consultoria Empresarial',
            metadata: { categories: ['Serviços Profissionais'] },
            context: {
                userId: 'user_6',
                userEmail: 'roberto.alves@example.com',
                userRole: 'membro',
                region: '1ª Região',
                source: 'marketplace.register',
            },
            timestamp: new Date(now - 45 * 60 * 1000),
        },
        {
            id: 'audit_store_status_approved_1',
            action: 'STORE_APPROVED',
            entityType: 'store',
            entityId: 'store_6',
            entityName: 'Oficina do Roberto – Consultoria Empresarial',
            metadata: {
                status: 'approved',
                previousStatus: 'pending_registration',
                newStatus: 'approved',
                reason: 'Documentação validada.',
            },
            context: {
                userId: 'admin_seed',
                userEmail: 'administrador@exemplo.com',
                userRole: 'administrador',
                region: '11ª Região',
                source: 'admin',
            },
            timestamp: new Date(now - 35 * 60 * 1000),
        },
        {
            id: 'audit_product_viewed_1',
            action: 'PRODUCT_VIEWED',
            entityType: 'product',
            entityId: 'product_4',
            entityName: 'Cesta de hortaliças orgânicas',
            metadata: { storeId: 'store_2' },
            context: {
                userId: 'user_6',
                userEmail: 'roberto.alves@example.com',
                userRole: 'membro',
                region: '1ª Região',
                source: 'product-detail',
            },
            timestamp: new Date(now - 25 * 60 * 1000),
        },
        {
            id: 'audit_purchase_intent_1',
            action: 'PURCHASE_INTENT',
            entityType: 'store',
            entityId: 'store_2',
            entityName: 'Sabores da Terra',
            metadata: {
                totalValue: 98,
                itemCount: 2,
                items: [
                    {
                        productId: 'product_4',
                        title: 'Cesta de hortaliças orgânicas',
                        category: 'Alimentos & Gastronomia',
                        quantity: 1,
                        unitPrice: 45,
                        subtotal: 45,
                    },
                    {
                        productId: 'product_5',
                        title: 'Mel orgânico 500g',
                        category: 'Alimentos & Gastronomia',
                        quantity: 1,
                        unitPrice: 53,
                        subtotal: 53,
                    },
                ],
            },
            context: {
                userId: 'user_6',
                userEmail: 'roberto.alves@example.com',
                userRole: 'membro',
                region: '1ª Região',
                source: 'cart',
            },
            timestamp: new Date(now - 15 * 60 * 1000),
        },
        {
            id: 'audit_marketing_attr_1',
            action: 'MARKETING_ATTRIBUTION_CAPTURED',
            entityType: 'session',
            entityId: 'user_6',
            entityName: 'Roberto Alves',
            metadata: {
                pathname: '/marketplace/store_2',
                source: 'instagram',
                medium: 'social',
                campaign: 'primavera_lpa',
            },
            context: {
                userId: 'user_6',
                userEmail: 'roberto.alves@example.com',
                userRole: 'membro',
                region: '1ª Região',
                source: 'analytics.marketing',
            },
            timestamp: new Date(now - 12 * 60 * 1000),
        },
        {
            id: 'audit_session_cleanup_1',
            action: 'SESSION_CLEANUP',
            entityType: 'session',
            entityId: 'cleanup_dry_run',
            entityName: 'Limpeza automática de sessões',
            metadata: {
                dryRun: true,
                staleCount: 2,
            },
            context: {
                userId: 'admin_seed',
                userEmail: 'administrador@exemplo.com',
                userRole: 'administrador',
                source: 'admin.cleanup',
            },
            timestamp: new Date(now - 5 * 60 * 1000),
        },
    ];

    for (const logEntry of logs) {
        await adminDb.collection('audit_logs').doc(logEntry.id).set(logEntry);
    }

    console.log(`✅ Created ${logs.length} audit logs`);
}

// ─── Main ───────────────────────────────────────────────────────────────────

async function main() {
    console.log('🚀 Starting seed process...\n');

    try {
        // Wipe existing data
        await wipeStorage();
        await wipeDatabase();

        // Seed all data with images
        await seedUsers();
        await seedStores();
        await seedProducts();
        await seedCourses();
        await seedCourseModules();
        await seedEnrollments();
        await seedResources();
        await seedEvents();
        await seedDesapegaItems();
        await seedDesapegaChatGroups();
        await seedActiveSessions();
        await seedAuditLogs();

        console.log('\n✨ Seed completed successfully!');
        console.log('\n📊 Summary:');
        console.log('   - Users merged (existing roles preserved)');
        console.log('   - 11 stores (with logos and covers)');
        console.log('   - 24 products (with 1-2 images each)');
        console.log('   - 7 courses (with cover images)');
        console.log('   - 4 course modules with lessons');
        console.log('   - 7 enrollments');
        console.log('   - 15 resources');
        console.log('   - 12 events');
        console.log('   - 15 desapega items (with images)');
        console.log('   - 8 desapega chat groups');
        console.log('   - 3 active sessions');
        console.log('   - 7 audit logs');
        console.log(`   - ${imageSeedCounter - 1000} images uploaded to Storage`);

        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding data:', error);
        process.exit(1);
    }
}

main();
