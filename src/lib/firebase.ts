import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth } from "firebase/auth";

// Validate required environment variables
const requiredEnvVars = {
    apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
    authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
    projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    storageBucket: process.env.NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: process.env.NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID,
    appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
};

const missingVars = Object.entries(requiredEnvVars)
    .filter(([, value]) => !value)
    .map(([key]) => key);

if (missingVars.length > 0) {
    console.error(
        `[Firebase] Missing required environment variables: ${missingVars.join(", ")}. ` +
        `Create a .env.local file with the NEXT_PUBLIC_FIREBASE_* variables.`
    );
}

const firebaseConfig = {
    apiKey: requiredEnvVars.apiKey || "",
    authDomain: requiredEnvVars.authDomain || "",
    projectId: requiredEnvVars.projectId || "",
    storageBucket: requiredEnvVars.storageBucket || "",
    messagingSenderId: requiredEnvVars.messagingSenderId || "",
    appId: requiredEnvVars.appId || "",
};

const app = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);

// Only Auth (and Messaging, initialized separately) remain on Firebase — all
// data lives in MongoDB. Firestore must NOT be initialized here: its SDK pulls
// gRPC/protobufjs, which calls eval() at module init, and Cloudflare Workers
// forbids eval — that took down every server-rendered request.
export const auth = getAuth(app);
export default app;
