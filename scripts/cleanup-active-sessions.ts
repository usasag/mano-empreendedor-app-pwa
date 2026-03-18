/**
 * Remove stale active sessions from Firestore.
 *
 * Usage:
 *   npm run cleanup-sessions
 *   npm run cleanup-sessions -- --minutes=2 --dry-run
 */

import { config as loadEnv } from "dotenv";
import { resolve } from "path";
import { adminDb } from "../src/lib/firebase-admin";

loadEnv({ path: resolve(process.cwd(), ".env.local") });

function parseArgs() {
    const args = process.argv.slice(2);
    const out = {
        minutes: 2,
        dryRun: false,
    };

    args.forEach((arg) => {
        if (arg.startsWith("--minutes=")) {
            const value = Number(arg.split("=")[1]);
            if (!Number.isNaN(value) && value > 0) {
                out.minutes = value;
            }
        }
        if (arg === "--dry-run") {
            out.dryRun = true;
        }
    });

    return out;
}

async function main() {
    const options = parseArgs();
    const cutoffMs = Date.now() - options.minutes * 60 * 1000;

    const snapshot = await adminDb.collection("active_sessions").get();
    const stale = snapshot.docs.filter((docSnap) => {
        const data = docSnap.data() as { lastSeen?: { toDate?: () => Date } };
        const lastSeen = data.lastSeen?.toDate?.();
        if (!lastSeen) return true;
        return lastSeen.getTime() < cutoffMs;
    });

    if (options.dryRun) {
        console.log(`[dry-run] stale sessions found: ${stale.length}`);
        stale.slice(0, 20).forEach((docSnap) => {
            console.log(` - ${docSnap.id}`);
        });
        return;
    }

    if (stale.length === 0) {
        console.log("No stale sessions to remove.");
        return;
    }

    const chunkSize = 400;
    for (let i = 0; i < stale.length; i += chunkSize) {
        const chunk = stale.slice(i, i + chunkSize);
        const batch = adminDb.batch();
        chunk.forEach((docSnap) => {
            batch.delete(docSnap.ref);
        });
        await batch.commit();
    }

    console.log(`Removed ${stale.length} stale sessions.`);
}

main().catch((error) => {
    console.error("Failed to cleanup sessions", error);
    process.exit(1);
});
