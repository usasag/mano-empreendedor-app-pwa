/**
 * Test script to verify Firebase Admin connection
 * 
 * Usage: npm run test-firebase
 */

import { config as loadEnv } from 'dotenv';
import { resolve } from 'path';
import { initializeApp, cert } from 'firebase-admin/app';
import { getFirestore } from 'firebase-admin/firestore';

const envPath = resolve(process.cwd(), '.env.local');
loadEnv({ path: envPath });

async function testFirebase() {
    console.log('🔍 Firebase Configuration Test\n');

    // Check environment variables
    const serviceAccountKey = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    const projectId = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;

    console.log('Environment Variables:');
    console.log(`✓ FIREBASE_SERVICE_ACCOUNT_KEY: ${serviceAccountKey ? 'Set (' + serviceAccountKey.length + ' chars)' : '❌ NOT SET'}`);
    console.log(`✓ NEXT_PUBLIC_FIREBASE_PROJECT_ID: ${projectId || '❌ NOT SET'}\n`);

    if (!serviceAccountKey) {
        console.error('❌ FIREBASE_SERVICE_ACCOUNT_KEY is missing!');
        process.exit(1);
    }

    // Try to parse the service account
    try {
        const parsed = JSON.parse(serviceAccountKey);
        console.log('Service Account Details:');
        console.log(`  Type: ${parsed.type || 'unknown'}`);
        console.log(`  Project ID: ${parsed.project_id || 'unknown'}`);
        console.log(`  Client Email: ${parsed.client_email || 'unknown'}`);
        console.log(`  Private Key: ${parsed.private_key ? '✓ Present' : '❌ Missing'}`);
        console.log(`  Private Key ID: ${parsed.private_key_id ? '✓ Present' : '❌ Missing'}\n`);

        // Check if project IDs match
        if (projectId && parsed.project_id && projectId !== parsed.project_id) {
            console.warn(`⚠️  Warning: NEXT_PUBLIC_FIREBASE_PROJECT_ID (${projectId}) doesn't match service account project_id (${parsed.project_id})`);
        }

        // Try to initialize Firebase
        console.log('Attempting to initialize Firebase Admin...');
        
        // Fix private key formatting
        if (parsed.private_key) {
            parsed.private_key = parsed.private_key.replace(/\\n/g, '\n');
        }

        const app = initializeApp({
            credential: cert(parsed),
            projectId: projectId || parsed.project_id,
        });

        console.log('✅ Firebase Admin initialized successfully!');

        // Try to access Firestore
        const db = getFirestore(app);
        console.log('✅ Firestore instance created successfully!');

        // Try to list collections (will fail if no permissions but confirms connection)
        try {
            const collections = await db.listCollections();
            console.log(`✅ Connected to Firestore! Found ${collections.length} root collections.`);
            if (collections.length > 0) {
                console.log(`   Collections: ${collections.map(c => c.id).join(', ')}`);
            }
        } catch (error: any) {
            if (error.code === 7) {
                console.log('✅ Connection successful but missing permissions to list collections (this is OK)');
            } else {
                throw error;
            }
        }

        console.log('\n✨ All checks passed! You can now run "npm run seed"');
        process.exit(0);

    } catch (error: any) {
        console.error('\n❌ Error:', error.message);
        if (error.code === 2 && error.details?.includes('invalid_rapt')) {
            console.error('\n💡 Suggestions:');
            console.error('   1. Your service account key might be expired or invalid');
            console.error('   2. Go to Firebase Console → Project Settings → Service Accounts');
            console.error('   3. Generate a new private key');
            console.error('   4. Copy the entire JSON content');
            console.error('   5. Update FIREBASE_SERVICE_ACCOUNT_KEY in .env.local');
            console.error('   6. Make sure to wrap it in single quotes');
        } else if (error instanceof SyntaxError) {
            console.error('\n💡 The service account JSON is malformed. Check for:');
            console.error('   - Missing quotes around the JSON');
            console.error('   - Unescaped special characters');
            console.error('   - Correct format: FIREBASE_SERVICE_ACCOUNT_KEY=\'{"type":"service_account",...}\'');
        }
        console.error('\nFull error:', error);
        process.exit(1);
    }
}

testFirebase();
