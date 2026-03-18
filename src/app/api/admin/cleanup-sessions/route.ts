import { NextRequest, NextResponse } from "next/server";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { FieldValue } from "firebase-admin/firestore";

async function requireAdmin(request: NextRequest) {
    const authHeader = request.headers.get("authorization") || "";
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : "";

    if (!token) {
        return { error: NextResponse.json({ error: "Missing auth token" }, { status: 401 }) };
    }

    const decoded = await adminAuth.verifyIdToken(token);
    const userDoc = await adminDb.collection("users").doc(decoded.uid).get();
    const role = userDoc.data()?.role;

    if (role !== "administrador") {
        return { error: NextResponse.json({ error: "Forbidden" }, { status: 403 }) };
    }

    return { uid: decoded.uid };
}

interface CleanupPayload {
    minutes?: number;
    dryRun?: boolean;
}

export async function POST(request: NextRequest) {
    try {
        const auth = await requireAdmin(request);
        if ("error" in auth) {
            return auth.error;
        }

        const body = (await request.json().catch(() => ({}))) as CleanupPayload;
        const minutes = Math.max(1, Math.min(120, Number(body.minutes || 2)));
        const dryRun = Boolean(body.dryRun);

        const cutoffMs = Date.now() - minutes * 60 * 1000;
        const snapshot = await adminDb.collection("active_sessions").get();
        const stale = snapshot.docs.filter((docSnap) => {
            const data = docSnap.data() as { lastSeen?: { toDate?: () => Date } };
            const lastSeen = data.lastSeen?.toDate?.();
            if (!lastSeen) return true;
            return lastSeen.getTime() < cutoffMs;
        });

        if (!dryRun && stale.length > 0) {
            const chunkSize = 400;
            for (let i = 0; i < stale.length; i += chunkSize) {
                const chunk = stale.slice(i, i + chunkSize);
                const batch = adminDb.batch();
                chunk.forEach((docSnap) => batch.delete(docSnap.ref));
                await batch.commit();
            }
        }

        await adminDb.collection("audit_logs").add({
            action: "SESSION_CLEANUP",
            entityType: "session",
            entityId: auth.uid,
            entityName: dryRun ? "cleanup_dry_run" : "cleanup_executed",
            metadata: {
                minutes,
                dryRun,
                staleCount: stale.length,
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
