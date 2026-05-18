import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";
import { z } from "zod";

const cleanupSchema = z.object({
    minutes: z.number().int().min(1).max(120).optional().default(2),
    dryRun: z.boolean().optional().default(false),
});

async function requireAdmin(request: NextRequest) {
    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

    if (!token) {
        return { error: NextResponse.json({ error: "Missing auth token" }, { status: 401 }) };
    }

    try {
        const decoded = await adminAuth.verifyIdToken(token);
        const userDoc = await adminDb.collection("users").doc(decoded.uid).get();
        const role = userDoc.data()?.role;

        if (role !== "administrador") {
            return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
        }

        return { uid: decoded.uid };
    } catch (error) {
        return { error: NextResponse.json({ error: "Unauthorized", details: String(error) }, { status: 401 }) };
    }
}

export async function POST(request: NextRequest) {
    try {
        const auth = await requireAdmin(request);
        if ("error" in auth) {
            return auth.error;
        }

        const rawBody = await request.json().catch(() => ({}));
        const validation = cleanupSchema.safeParse(rawBody);

        if (!validation.success) {
            return NextResponse.json(
                { error: "Invalid request body", details: validation.error.format() },
                { status: 400 }
            );
        }

        const { minutes, dryRun } = validation.data;

        // Rate limit: check if this user has performed a cleanup in the last 60 seconds
        const oneMinuteAgo = new Date(Date.now() - 60000);
        const recentAudit = await adminDb
            .collection("audit_logs")
            .where("action", "==", "SESSION_CLEANUP")
            .where("context.userId", "==", auth.uid)
            .where("timestamp", ">", oneMinuteAgo)
            .limit(1)
            .get();

        if (!recentAudit.empty) {
            return NextResponse.json(
                { error: "Too many requests. Please wait 60 seconds." },
                { status: 429 }
            );
        }

        const cutoffDate = new Date(Date.now() - minutes * 60 * 1000);

        // Optimized query to fetch stale sessions.
        // We filter by lastSeen < cutoffDate to avoid fetching all documents.
        // Sessions without lastSeen are not caught by this query but this is a
        // trade-off for DoS protection on large datasets.
        const snapshot = await adminDb
            .collection("active_sessions")
            .where("lastSeen", "<", cutoffDate)
            .limit(1000) // Safety limit for single batch
            .get();

        const stale = snapshot.docs;

        if (!dryRun && stale.length > 0) {
            const chunkSize = 400;
            for (let i = 0; i < stale.length; i += chunkSize) {
                const chunk = stale.slice(i, i + chunkSize);
                const batch = adminDb.batch();
                chunk.forEach((docSnap) => batch.delete(docSnap.ref));
                await batch.commit();
            }
        }

        // Always log the action for audit and rate-limiting
        await adminDb.collection("audit_logs").add({
            action: "SESSION_CLEANUP",
            entityType: "session",
            entityId: auth.uid,
            entityName: dryRun ? "cleanup_dry_run" : "cleanup_executed",
            metadata: {
                minutes,
                dryRun,
                staleCount: stale.length,
                limitReached: stale.length === 1000
            },
            context: {
                userId: auth.uid,
                source: "api.admin.cleanup-sessions",
            },
            timestamp: FieldValue.serverTimestamp(),
        });

        return NextResponse.json({
            ok: true,
            dryRun,
            minutes,
            staleCount: stale.length,
            deletedCount: dryRun ? 0 : stale.length,
        });
    } catch (error) {
        return NextResponse.json(
            {
                error: "Failed to cleanup sessions",
                details: error instanceof Error ? error.message : String(error),
            },
            { status: 500 }
        );
    }
}
