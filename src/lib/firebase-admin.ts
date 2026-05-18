import { initializeApp, getApps, cert, type ServiceAccount } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import { getFirestore } from "firebase-admin/firestore";
import { createLogger } from "@/lib/logger";

const log = createLogger("firebase-admin");

function initAdmin() {
    if (getApps().length > 0) return getApps()[0];

    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;

    if (serviceAccount) {
        try {
            const parsed = JSON.parse(serviceAccount) as ServiceAccount;
            return initializeApp({
                credential: cert(parsed),
                projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
            });
        } catch (error) {
            log.error("Failed to parse FIREBASE_SERVICE_ACCOUNT_KEY:", error instanceof Error ? error.message : String(error));
        }
    }

    // Falls back to Application Default Credentials (e.g., in Cloud Run / GCF)
    return initializeApp({
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
}

const app = initAdmin();

export const adminAuth = getAuth(app);
export const adminDb = getFirestore(app);
export { app as adminApp };
export default app;
