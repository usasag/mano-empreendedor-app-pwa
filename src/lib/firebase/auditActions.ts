import type { AuditAction } from "@/lib/audit/types";

/** Actions clients may write to `audit_logs` (must stay in sync with firestore.rules). */
export const CLIENT_AUDIT_ACTIONS: readonly AuditAction[] = [
    "USER_REGISTERED",
    "USER_LOGIN",
    "USER_LOGOUT",
    "USER_PROFILE_COMPLETED",
    "STORE_CREATED",
    "STORE_SUBMITTED",
    "PRODUCT_CREATED",
    "PRODUCT_UPDATED",
    "PRODUCT_DELETED",
    "PRODUCT_VIEWED",
    "PURCHASE_INTENT",
    "COURSE_CREATED",
    "COURSE_SUBMITTED",
    "COURSE_ENROLLED",
    "LESSON_COMPLETED",
    "MENTOR_REGISTERED",
    "MENTORSHIP_REQUESTED",
    "EVENT_REGISTERED",
    "RESOURCE_DOWNLOADED",
    "SESSION_HEARTBEAT",
    "MARKETING_ATTRIBUTION_CAPTURED",
    "ERROR",
] as const;

export const CLIENT_AUDIT_ACTION_SET = new Set<string>(CLIENT_AUDIT_ACTIONS);
