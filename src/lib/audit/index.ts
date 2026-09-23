"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireAdmin, getCurrentUser } from "@/lib/auth/server";
import type { AuditLogInput, AuditLogRecord } from "@/lib/audit/types";
import { removeUndefined } from "@/lib/utils";
import { createLogger } from "@/lib/logger";

const log = createLogger("audit");

const AUDIT_COLLECTION = "audit_logs";

interface AuditLogDoc extends Omit<AuditLogRecord, "id"> {
    _id: string;
}

export async function writeAuditLog(input: AuditLogInput): Promise<void> {
    // The actor comes from the verified session, never from the caller: this is
    // a public "use server" endpoint, so a client-supplied context.userId let
    // anyone attribute an audit entry to somebody else.
    const actor = await getCurrentUser();
    if (!actor) {
        return;
    }

    try {
        const payload = removeUndefined({
            _id: crypto.randomUUID(),
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId,
            entityName: input.entityName || "",
            metadata: input.metadata || {},
            context: {
                ...(input.context || {}),
                userId: actor.uid,
                userEmail: actor.email,
                userRole: actor.role,
            },
            timestamp: new Date().toISOString(),
        });

        await mongoDb.collection(AUDIT_COLLECTION).insertOne(payload);
    } catch (error) {
        // Auditing must never break the action it is recording.
        log.error("Failed to write audit log", {
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId,
            error,
        });
    }
}

/** Most recent audit log entries, newest first. Admin-only. */
export async function listAuditLogs(limitCount = 300): Promise<AuditLogRecord[]> {
    await requireAdmin();
    const docs = await mongoDb
        .collection<AuditLogDoc>(AUDIT_COLLECTION)
        .find({}, { sort: { timestamp: -1 }, limit: limitCount });
    return docs.map(({ _id, ...rest }) => ({ ...rest, id: _id }));
}
