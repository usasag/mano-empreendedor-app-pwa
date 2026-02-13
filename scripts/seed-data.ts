/**
 * Seed script to populate Firestore with mock data
 * 
 * Usage:
 *   npm run seed
 * 
 * Prerequisites:
 *   - Set up .env.local with Firebase Admin credentials
 */

import { config as loadEnv } from 'dotenv';
import { resolve } from 'path';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';
import type { BrazilRegion, UserRole, StoreStatus, CourseStatus, CourseLevel } from '../src/types';

// Load environment variables from .env.local
const envPath = resolve(process.cwd(), '.env.local');
loadEnv({ path: envPath });

console.log(`📂 Loading environment from: ${envPath}`);

// Initialize Firebase Admin
function initAdmin() {
    if (getApps().length > 0) return getApps()[0];

    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

    if (!serviceAccount) {
        console.error('❌ FIREBASE_SERVICE_ACCOUNT_KEY is not set in .env.local');
        console.error('\nExpected format in .env.local:');
        console.error('FIREBASE_SERVICE_ACCOUNT_KEY=\'{"type":"service_account",...}\'');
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
        console.log(`📧 Service account: ${parsed.client_email || 'unknown'}\n`);

        return initializeApp({
            credential: cert(parsed),
            projectId,
        });
    } catch (error) {
        console.error('❌ Error initializing Firebase:', error);
        console.error('\nMake sure FIREBASE_SERVICE_ACCOUNT_KEY is a valid JSON string.');
        process.exit(1);
    }
}

const app = initAdmin();
const adminDb = getFirestore(app);

async function seedUsers() {
    console.log('📝 Seeding users...');
    
    const users = [
        {
            uid: 'user_1',
            email: 'maria.silva@example.com',
            displayName: 'Maria Silva',
            role: 'vendor' as UserRole,
            region: 'Sudeste' as BrazilRegion,
            nucleo_local: 'Núcleo São Paulo - Centro',
            badges: ['Vendedor Verificado', 'Membro Ativo'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            uid: 'user_2',
            email: 'joao.santos@example.com',
            displayName: 'João Santos',
            role: 'vendor' as UserRole,
            region: 'Sul' as BrazilRegion,
            nucleo_local: 'Núcleo Porto Alegre - Zona Sul',
            badges: ['Vendedor Verificado'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            uid: 'user_3',
            email: 'ana.costa@example.com',
            displayName: 'Ana Costa',
            role: 'instructor' as UserRole,
            region: 'Nordeste' as BrazilRegion,
            nucleo_local: 'Núcleo Salvador - Pelourinho',
            badges: ['Instrutor Certificado', 'Mentor Experiente'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            uid: 'user_4',
            email: 'carlos.oliveira@example.com',
            displayName: 'Carlos Oliveira',
            role: 'vendor' as UserRole,
            region: 'Norte' as BrazilRegion,
            nucleo_local: 'Núcleo Manaus - Centro Histórico',
            badges: ['Vendedor Verificado', 'Produtos Sustentáveis'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            uid: 'user_5',
            email: 'lucia.ferreira@example.com',
            displayName: 'Lúcia Ferreira',
            role: 'vendor' as UserRole,
            region: 'Centro-Oeste' as BrazilRegion,
            nucleo_local: 'Núcleo Brasília - Asa Sul',
            badges: ['Vendedor Verificado', 'Destaque Regional'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            uid: 'user_6',
            email: 'roberto.alves@example.com',
            displayName: 'Roberto Alves',
            role: 'member' as UserRole,
            region: 'Sudeste' as BrazilRegion,
            nucleo_local: 'Núcleo Rio de Janeiro - Zona Norte',
            badges: [],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            uid: 'user_7',
            email: 'fernanda.lima@example.com',
            displayName: 'Fernanda Lima',
            role: 'instructor' as UserRole,
            region: 'Sudeste' as BrazilRegion,
            nucleo_local: 'Núcleo São Paulo - Zona Leste',
            badges: ['Instrutor Certificado', 'Especialista em Marketing'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            uid: 'user_8',
            email: 'pedro.souza@example.com',
            displayName: 'Pedro Souza',
            role: 'vendor' as UserRole,
            region: 'Nordeste' as BrazilRegion,
            nucleo_local: 'Núcleo Recife - Boa Viagem',
            badges: ['Vendedor Verificado', 'Produto Local'],
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ];

    for (const user of users) {
        await adminDb.collection('users').doc(user.uid).set(user);
    }
    
    console.log(`✅ Created ${users.length} users`);
}

async function seedStores() {
    console.log('📝 Seeding stores...');
    
    const stores = [
        {
            id: 'store_1',
            name: 'Arte em Crochê da Maria',
            description: 'Peças artesanais em crochê feitas com carinho. Bolsas, toalhas, tapetes e muito mais!',
            ownerId: 'user_1',
            region: 'Sudeste',
            status: 'approved' as StoreStatus,
            rating_avg: 4.8,
            rating_count: 24,
            categories: ['Artesanato', 'Moda'],
            coverImage: '',
            logoImage: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'store_2',
            name: 'Sabores da Terra',
            description: 'Produtos orgânicos direto do produtor. Hortaliças, frutas, mel e muito mais!',
            ownerId: 'user_2',
            region: 'Sul',
            status: 'approved' as StoreStatus,
            rating_avg: 4.9,
            rating_count: 38,
            categories: ['Alimentos', 'Orgânicos'],
            coverImage: '',
            logoImage: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'store_3',
            name: 'Artesanato Amazônico',
            description: 'Arte e cultura da Amazônia em cada peça. Produtos sustentáveis e únicos.',
            ownerId: 'user_4',
            region: 'Norte',
            status: 'approved' as StoreStatus,
            rating_avg: 4.7,
            rating_count: 15,
            categories: ['Artesanato', 'Decoração'],
            coverImage: '',
            logoImage: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'store_4',
            name: 'Delícias do Cerrado',
            description: 'Alimentos típicos do Cerrado brasileiro. Baru, pequi, mel selvagem e mais.',
            ownerId: 'user_5',
            region: 'Centro-Oeste',
            status: 'approved' as StoreStatus,
            rating_avg: 4.6,
            rating_count: 12,
            categories: ['Alimentos', 'Regional'],
            coverImage: '',
            logoImage: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'store_5',
            name: 'Moda Nordestina',
            description: 'Roupas e acessórios com o estilo e cores do Nordeste',
            ownerId: 'user_8',
            region: 'Nordeste',
            status: 'approved' as StoreStatus,
            rating_avg: 4.5,
            rating_count: 19,
            categories: ['Vestuário', 'Moda'],
            coverImage: '',
            logoImage: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'store_6',
            name: 'Loja em Aprovação',
            description: 'Esta loja está aguardando aprovação',
            ownerId: 'user_6',
            region: 'Sudeste',
            status: 'pending' as StoreStatus,
            rating_avg: 0,
            rating_count: 0,
            categories: ['Serviços'],
            coverImage: '',
            logoImage: '',
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ];

    for (const store of stores) {
        await adminDb.collection('stores').doc(store.id).set(store);
    }
    
    console.log(`✅ Created ${stores.length} stores`);
}

async function seedProducts() {
    console.log('📝 Seeding products...');
    
    const products = [
        // Store 1 - Arte em Crochê
        {
            id: 'product_1',
            storeId: 'store_1',
            storeName: 'Arte em Crochê da Maria',
            region: 'Sudeste',
            title: 'Bolsa de crochê média',
            description: 'Bolsa artesanal feita em crochê com alça reforçada. Perfeita para o dia a dia!',
            price: 89.90,
            images: [],
            tags: ['artesanato', 'bolsa', 'crochê', 'moda'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'product_2',
            storeId: 'store_1',
            storeName: 'Arte em Crochê da Maria',
            region: 'Sudeste',
            title: 'Toalha de mesa artesanal',
            description: 'Toalha de mesa em crochê, 1.5m x 1.5m. Linda para decorar sua casa!',
            price: 150.00,
            images: [],
            tags: ['artesanato', 'crochê', 'decoração', 'casa'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'product_3',
            storeId: 'store_1',
            storeName: 'Arte em Crochê da Maria',
            region: 'Sudeste',
            title: 'Jogo americano (4 peças)',
            description: 'Conjunto com 4 jogos americanos em crochê para sua mesa',
            price: 75.00,
            images: [],
            tags: ['artesanato', 'crochê', 'decoração', 'mesa'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        // Store 2 - Sabores da Terra
        {
            id: 'product_4',
            storeId: 'store_2',
            storeName: 'Sabores da Terra',
            region: 'Sul',
            title: 'Cesta de hortaliças orgânicas',
            description: 'Cesta com variedade de hortaliças da estação, colhidas na semana',
            price: 45.00,
            images: [],
            tags: ['alimentos', 'orgânico', 'hortaliças', 'saudável'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'product_5',
            storeId: 'store_2',
            storeName: 'Sabores da Terra',
            region: 'Sul',
            title: 'Mel orgânico 500g',
            description: 'Mel puro de abelhas sem ferrão, produção artesanal',
            price: 35.00,
            images: [],
            tags: ['alimentos', 'mel', 'orgânico', 'natural'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'product_6',
            storeId: 'store_2',
            storeName: 'Sabores da Terra',
            region: 'Sul',
            title: 'Ovos caipira (dúzia)',
            description: 'Ovos de galinhas criadas soltas, alimentação natural',
            price: 18.00,
            images: [],
            tags: ['alimentos', 'ovos', 'caipira', 'natural'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        // Store 3 - Artesanato Amazônico
        {
            id: 'product_7',
            storeId: 'store_3',
            storeName: 'Artesanato Amazônico',
            region: 'Norte',
            title: 'Colar de sementes amazônicas',
            description: 'Colar artesanal feito com sementes nativas da Amazônia',
            price: 45.00,
            images: [],
            tags: ['artesanato', 'acessório', 'amazônia', 'sustentável'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'product_8',
            storeId: 'store_3',
            storeName: 'Artesanato Amazônico',
            region: 'Norte',
            title: 'Cestaria indígena',
            description: 'Cesta artesanal com técnica tradicional indígena',
            price: 120.00,
            images: [],
            tags: ['artesanato', 'cestaria', 'indígena', 'cultura'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        // Store 4 - Delícias do Cerrado
        {
            id: 'product_9',
            storeId: 'store_4',
            storeName: 'Delícias do Cerrado',
            region: 'Centro-Oeste',
            title: 'Castanha de baru torrada 200g',
            description: 'Castanha de baru torrada e levemente salgada',
            price: 28.00,
            images: [],
            tags: ['alimentos', 'cerrado', 'castanha', 'snack'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'product_10',
            storeId: 'store_4',
            storeName: 'Delícias do Cerrado',
            region: 'Centro-Oeste',
            title: 'Doce de pequi caseiro 300g',
            description: 'Doce tradicional de pequi, receita da vovó',
            price: 22.00,
            images: [],
            tags: ['alimentos', 'cerrado', 'doce', 'regional'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        // Store 5 - Moda Nordestina
        {
            id: 'product_11',
            storeId: 'store_5',
            storeName: 'Moda Nordestina',
            region: 'Nordeste',
            title: 'Vestido estampado nordestino',
            description: 'Vestido leve com estampas inspiradas na cultura nordestina',
            price: 95.00,
            images: [],
            tags: ['vestuário', 'vestido', 'moda', 'nordeste'],
            is_featured: true,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'product_12',
            storeId: 'store_5',
            storeName: 'Moda Nordestina',
            region: 'Nordeste',
            title: 'Chapéu de palha decorado',
            description: 'Chapéu de palha com decoração artesanal',
            price: 42.00,
            images: [],
            tags: ['acessório', 'chapéu', 'artesanato', 'moda'],
            is_featured: false,
            status: 'approved' as StoreStatus,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ];

    for (const product of products) {
        const storeId = product.storeId;
        await adminDb.collection('stores').doc(storeId).collection('products').doc(product.id).set(product);
    }
    
    console.log(`✅ Created ${products.length} products as subcollection of stores`);
}

async function seedCourses() {
    console.log('📝 Seeding courses...');
    
    const courses = [
        {
            id: 'course_1',
            instructorId: 'user_3',
            instructorName: 'Ana Costa',
            title: 'Gestão Financeira para Pequenos Negócios',
            description: 'Aprenda a controlar as finanças do seu negócio de forma simples e eficaz. Conceitos básicos, fluxo de caixa e mais!',
            coverImage: '',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'beginner' as CourseLevel,
            tags: ['gestão', 'finanças', 'negócios'],
            enrollmentCount: 142,
            rating_avg: 4.8,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'course_2',
            instructorId: 'user_3',
            instructorName: 'Ana Costa',
            title: 'Marketing Digital para Iniciantes',
            description: 'Descubra como divulgar seu negócio nas redes sociais e conquistar mais clientes',
            coverImage: '',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'beginner' as CourseLevel,
            tags: ['marketing', 'digital', 'redes sociais'],
            enrollmentCount: 238,
            rating_avg: 4.9,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'course_3',
            instructorId: 'user_7',
            instructorName: 'Fernanda Lima',
            title: 'Fotografia de Produtos com Celular',
            description: 'Tire fotos profissionais dos seus produtos usando apenas o celular. Aprenda técnicas de iluminação e composição.',
            coverImage: '',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'beginner' as CourseLevel,
            tags: ['fotografia', 'marketing', 'produtos'],
            enrollmentCount: 187,
            rating_avg: 4.7,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'course_4',
            instructorId: 'user_3',
            instructorName: 'Ana Costa',
            title: 'Precificação Inteligente',
            description: 'Como calcular o preço dos seus produtos de forma justa e lucrativa',
            coverImage: '',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'intermediate' as CourseLevel,
            tags: ['gestão', 'finanças', 'vendas'],
            enrollmentCount: 95,
            rating_avg: 4.6,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'course_5',
            instructorId: 'user_7',
            instructorName: 'Fernanda Lima',
            title: 'Estratégias de Vendas Online',
            description: 'Técnicas comprovadas para vender mais pela internet e fidelizar clientes',
            coverImage: '',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'intermediate' as CourseLevel,
            tags: ['vendas', 'online', 'estratégia'],
            enrollmentCount: 156,
            rating_avg: 4.8,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'course_6',
            instructorId: 'user_3',
            instructorName: 'Ana Costa',
            title: 'Atendimento ao Cliente de Excelência',
            description: 'Como encantar seus clientes e transformá-los em promotores do seu negócio',
            coverImage: '',
            modules: [],
            status: 'approved' as CourseStatus,
            level: 'beginner' as CourseLevel,
            tags: ['atendimento', 'cliente', 'vendas'],
            enrollmentCount: 203,
            rating_avg: 4.9,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
        {
            id: 'course_7',
            instructorId: 'user_7',
            instructorName: 'Fernanda Lima',
            title: 'Embalagens Criativas para Seus Produtos',
            description: 'Aprenda a criar embalagens atrativas que valorizam seus produtos',
            coverImage: '',
            modules: [],
            status: 'pending' as CourseStatus,
            level: 'beginner' as CourseLevel,
            tags: ['design', 'embalagem', 'produtos'],
            enrollmentCount: 0,
            rating_avg: 0,
            createdAt: new Date(),
            updatedAt: new Date(),
        },
    ];

    for (const course of courses) {
        await adminDb.collection('courses').doc(course.id).set(course);
    }
    
    console.log(`✅ Created ${courses.length} courses`);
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
                    videoUrl: '',
                    duration: 15,
                    order: 1,
                    materials: [],
                },
                {
                    id: 'lesson_1_1_2',
                    title: 'Principais conceitos financeiros',
                    description: 'Receita, despesa, lucro e mais',
                    videoUrl: '',
                    duration: 20,
                    order: 2,
                    materials: [],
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
                    videoUrl: '',
                    duration: 18,
                    order: 1,
                    materials: [],
                },
                {
                    id: 'lesson_1_2_2',
                    title: 'Como montar seu fluxo de caixa',
                    description: 'Passo a passo prático',
                    videoUrl: '',
                    duration: 25,
                    order: 2,
                    materials: [],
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
                    videoUrl: '',
                    duration: 12,
                    order: 1,
                    materials: [],
                },
                {
                    id: 'lesson_2_1_2',
                    title: 'Conhecendo seu público',
                    description: 'Como identificar e entender seu cliente',
                    videoUrl: '',
                    duration: 18,
                    order: 2,
                    materials: [],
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
                    videoUrl: '',
                    duration: 22,
                    order: 1,
                    materials: [],
                },
                {
                    id: 'lesson_2_2_2',
                    title: 'WhatsApp Business',
                    description: 'Otimize seu atendimento',
                    videoUrl: '',
                    duration: 20,
                    order: 2,
                    materials: [],
                },
            ],
        },
    ];

    const modulesWithCourseId = modules.map(module => ({
        ...module,
        courseId: 'course_' + module.id.split('_')[1] as string,
    }));

    const modulesByCourse: Record<string, typeof modulesWithCourseId> = {
        course_1: [],
        course_2: [],
    };

    for (const module of modulesWithCourseId) {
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
            progress: 45,
            completed_lessons: ['lesson_1_1_1', 'lesson_1_1_2'],
            enrolledAt: new Date(Date.now() - 15 * 24 * 60 * 60 * 1000), // 15 days ago
            lastAccessedAt: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000), // 2 days ago
        },
        {
            id: 'enrollment_2',
            userId: 'user_1',
            courseId: 'course_2',
            progress: 100,
            completed_lessons: ['lesson_2_1_1', 'lesson_2_1_2', 'lesson_2_2_1', 'lesson_2_2_2'],
            enrolledAt: new Date(Date.now() - 30 * 24 * 60 * 60 * 1000), // 30 days ago
            lastAccessedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
        },
        {
            id: 'enrollment_3',
            userId: 'user_2',
            courseId: 'course_1',
            progress: 25,
            completed_lessons: ['lesson_1_1_1'],
            enrolledAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000), // 7 days ago
            lastAccessedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        },
        {
            id: 'enrollment_4',
            userId: 'user_2',
            courseId: 'course_3',
            progress: 60,
            completed_lessons: [],
            enrolledAt: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000), // 10 days ago
            lastAccessedAt: new Date(),
        },
        {
            id: 'enrollment_5',
            userId: 'user_4',
            courseId: 'course_2',
            progress: 10,
            completed_lessons: ['lesson_2_1_1'],
            enrolledAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000), // 3 days ago
            lastAccessedAt: new Date(),
        },
        {
            id: 'enrollment_6',
            userId: 'user_6',
            courseId: 'course_1',
            progress: 0,
            completed_lessons: [],
            enrolledAt: new Date(),
            lastAccessedAt: new Date(),
        },
        {
            id: 'enrollment_7',
            userId: 'user_6',
            courseId: 'course_6',
            progress: 30,
            completed_lessons: [],
            enrolledAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000), // 5 days ago
            lastAccessedAt: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000), // 1 day ago
        },
    ];

    for (const enrollment of enrollments) {
        const courseId = enrollment.courseId;
        await adminDb.collection('courses').doc(courseId).collection('enrollments').doc(enrollment.id).set(enrollment);
    }
    
    console.log(`✅ Created ${enrollments.length} enrollments as subcollection of courses`);
}

async function wipeDatabase() {
    // TODO: Delete this function once the app is in production
    console.log('⚠️  Wiping database...');
    
    const collections = ['users', 'stores', 'courses'];
    
    for (const col of collections) {
        const snapshot = await adminDb.collection(col).get();
        const batch = adminDb.batch();
        
        for (const doc of snapshot.docs) {
            batch.delete(doc.ref);
        }
        
        await batch.commit();
        console.log(`   - Deleted all documents from ${col}`);
    }
    
    console.log('✅ Database wiped\n');
}

async function main() {
    console.log('🚀 Starting seed process...\n');
    
    try {
        await wipeDatabase();
        
        await seedUsers();
        await seedStores();
        await seedProducts();
        await seedCourses();
        await seedCourseModules();
        await seedEnrollments();
        
        console.log('\n✨ Seed completed successfully!');
        console.log('\n📊 Summary:');
        console.log('   - 8 users');
        console.log('   - 6 stores');
        console.log('   - 12 products');
        console.log('   - 7 courses');
        console.log('   - 4 course modules with lessons');
        console.log('   - 7 enrollments');
        
        process.exit(0);
    } catch (error) {
        console.error('❌ Error seeding data:', error);
        process.exit(1);
    }
}

main();
