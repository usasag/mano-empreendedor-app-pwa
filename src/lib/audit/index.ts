import { addDoc, collection, serverTimestamp } from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { AuditLogInput } from "@/lib/audit/types";
import { removeUndefined } from "@/lib/utils";

const AUDIT_COLLECTION = "audit_logs";

export async function writeAuditLog(input: AuditLogInput): Promise<void> {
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
        console.error("[audit] Failed to write audit log", {
            action: input.action,
            entityType: input.entityType,
            entityId: input.entityId,
            error,
        });
    }
}
