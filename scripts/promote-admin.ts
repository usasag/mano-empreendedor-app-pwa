/**
 * Promote a user to admin role
 * 
 * Usage:
 *   npx tsx scripts/promote-admin.ts <UID>
 * 
 * Example:
 *   npx tsx scripts/promote-admin.ts t1T3b90MAngYiJHhGTSm4Im70oO2
 */

import { config as loadEnv } from 'dotenv';
import { resolve } from 'path';
import { initializeApp, getApps, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

// Load environment variables from .env.local
const envPath = resolve(process.cwd(), '.env.local');
loadEnv({ path: envPath });

// ─── Firebase Admin Initialization ──────────────────────────────────────────

function initAdmin() {
    if (getApps().length > 0) return getApps()[0];

    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

    if (!serviceAccount) {
        console.error('❌ FIREBASE_SERVICE_ACCOUNT_KEY is not set in .env.local');
        process.exit(1);
    }

    try {
        const parsed = JSON.parse(serviceAccount);
        
        if (parsed.private_key) {
            parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
        }

        return initializeApp({
            credential: cert(parsed),
        });
    } catch (err) {
        console.error('❌ Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:', err);
        process.exit(1);
    }
}

async function main() {
    const uid = process.argv[2];

    if (!uid) {
        console.error('❌ Usage: npx tsx scripts/promote-admin.ts <UID>');
        console.error('\nExample:');
        console.error('  npx tsx scripts/promote-admin.ts t1T3b90MAngYiJHhGTSm4Im70oO2');
        process.exit(1);
    }

    console.log('🚀 Initializing Firebase Admin...');
    initAdmin();
    const db = getFirestore();

    console.log(`🔍 Looking up user ${uid}...`);

    const userRef = db.collection('users').doc(uid);
    const userSnap = await userRef.get();

    if (!userSnap.exists) {
        console.log(`⚠️  User document "${uid}" does not exist in Firestore.`);
        console.log('   Creating document with role: administrador...');
        await userRef.set({
            role: 'administrador',
            updatedAt: new Date(),
        }, { merge: true });
    } else {
        const currentRole = userSnap.data()?.role;
        console.log(`📋 Current role: ${currentRole || 'none'}`);
        console.log('⬆️  Promoting to administrador...');
        await userRef.update({
            role: 'administrador',
            updatedAt: new Date(),
        });
    }

    const updatedSnap = await userRef.get();
    console.log('\n✅ User promoted to administrador successfully!');
    console.log('📋 User document:', JSON.stringify(updatedSnap.data(), null, 2));
}

main().catch((err) => {
    console.error('❌ Error:', err);
    process.exit(1);
});
