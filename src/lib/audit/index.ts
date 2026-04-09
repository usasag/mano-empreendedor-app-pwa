import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { AuditLogInput } from "@/lib/audit/types";
import { removeUndefined } from "@/lib/utils";

const AUDIT_COLLECTION = "audit_logs";

function isPermissionError(error: unknown): boolean {
    if (!(error instanceof Error)) return false;
    const message = error.message.toLowerCase();
    return message.includes("missing or insufficient permissions")
        || message.includes("permission-denied")
        || message.includes("insufficient permissions");
}

export async function writeAuditLog(input: AuditLogInput): Promise<void> {
    if (!input.context?.userId) {
        return;
    }

    try {
        const payload = removeUndefined({
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId,
            entityName: input.entityName || "",
            metadata: input.metadata || {},
            context: input.context || {},
            timestamp: serverTimestamp(),
        });

        await addDoc(collection(db, AUDIT_COLLECTION), payload);
    } catch (error) {
        if (isPermissionError(error)) {
            console.warn("[audit] Audit write denied by rules; skipping event", {
                action: input.action,
                entityType: input.entityType,
                entityId: input.entityId,
            });
            return;
        }

        console.error("[audit] Failed to write audit log", {
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId,
            error,
        });
    }
}
