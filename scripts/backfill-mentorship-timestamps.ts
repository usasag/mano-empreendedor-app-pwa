/**
 * Backfill invalid/missing createdAt/updatedAt in mentorship collections.
 *
 * Usage:
 *   npx tsx scripts/backfill-mentorship-timestamps.ts --dry-run
 *   npx tsx scripts/backfill-mentorship-timestamps.ts --apply
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "path";
import { initializeApp, getApps, cert, type ServiceAccount } from "firebase-admin/app";
import { getFirestore, FieldValue, Timestamp } from "firebase-admin/firestore";

loadEnv({ path: resolve(process.cwd(), ".env.local") });

function initAdmin() {
    if (getApps().length > 0) return getApps()[0];

    const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_KEY;
    if (!serviceAccount) {
        throw new Error("FIREBASE_SERVICE_ACCOUNT_KEY is not set in .env.local");
    }

    const parsed = JSON.parse(serviceAccount) as ServiceAccount & { private_key?: string };
    const normalized = {
        ...parsed,
        privateKey: parsed.privateKey || parsed.private_key,
    };

    if (normalized.privateKey) {
        normalized.privateKey = normalized.privateKey.replace(/\\n/g, "\n");
    }

    return initializeApp({
        credential: cert(normalized),
        projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
    });
}

function parseArgs() {
    const args = process.argv.slice(2);
    return {
        dryRun: args.includes("--dry-run") || !args.includes("--apply"),
        apply: args.includes("--apply"),
    };
}

function isValidTimestamp(value: unknown): value is Timestamp {
    if (!value || typeof value !== "object") return false;
    if (!("toDate" in value) || typeof (value as { toDate?: unknown }).toDate !== "function") return false;
    const date = (value as { toDate: () => Date }).toDate();
    return !Number.isNaN(date.getTime());
}

type DocData = {
    createdAt?: unknown;
    updatedAt?: unknown;
};

function buildUpdate(data: DocData): Record<string, unknown> | null {
    const createdValid = isValidTimestamp(data.createdAt);
    const updatedValid = isValidTimestamp(data.updatedAt);

    if (createdValid && updatedValid) return null;

    const update: Record<string, unknown> = {};

    if (!createdValid && updatedValid) {
        update.createdAt = data.updatedAt as Timestamp;
    } else if (!createdValid) {
        update.createdAt = FieldValue.serverTimestamp();
    }

    if (!updatedValid) {
        update.updatedAt = FieldValue.serverTimestamp();
    }

    return update;
}

async function processCollection(
    db: FirebaseFirestore.Firestore,
    collectionName: string,
    dryRun: boolean
) {
    const snapshot = await db.collection(collectionName).get();
    const toUpdate: Array<{ ref: FirebaseFirestore.DocumentReference; update: Record<string, unknown> }> = [];

    snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data() as DocData;
        const update = buildUpdate(data);
        if (update) {
            toUpdate.push({ ref: docSnap.ref, update });
        }
    });

    console.log(`[${collectionName}] docs: ${snapshot.size}, needing backfill: ${toUpdate.length}`);

    if (dryRun || toUpdate.length === 0) {
        toUpdate.slice(0, 20).forEach((item) => {
            console.log(` - ${item.ref.id}: ${Object.keys(item.update).join(", ")}`);
        });
        return { total: snapshot.size, updated: 0, needing: toUpdate.length };
    }

    const chunkSize = 400;
    let updated = 0;
    for (let i = 0; i < toUpdate.length; i += chunkSize) {
        const chunk = toUpdate.slice(i, i + chunkSize);
        const batch = db.batch();
        chunk.forEach((item) => {
            batch.update(item.ref, item.update);
        });
        await batch.commit();
        updated += chunk.length;
    }

    return { total: snapshot.size, updated, needing: toUpdate.length };
}

async function main() {
    const { dryRun, apply } = parseArgs();
    const mode = dryRun ? "DRY RUN" : apply ? "APPLY" : "DRY RUN";
    console.log(`Running mentorship timestamp backfill (${mode})...`);

    initAdmin();
    const db = getFirestore();

    const mentors = await processCollection(db, "mentors", dryRun);
    const requests = await processCollection(db, "mentorship_requests", dryRun);

    console.log("\nSummary");
    console.log(` - mentors: ${mentors.needing} needing update${dryRun ? " (not applied)" : `, ${mentors.updated} updated`}`);
    console.log(` - mentorship_requests: ${requests.needing} needing update${dryRun ? " (not applied)" : `, ${requests.updated} updated`}`);
}

main().catch((error) => {
    console.error("Backfill failed", error);
    process.exit(1);
});
