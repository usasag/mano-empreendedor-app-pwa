import type { UDVRegion, UserRole } from "@/types";

export type AuditEntityType =
    | "user"
    | "store"
    | "product"
    | "course"
    | "lesson"
    | "enrollment"
    | "mentor"
    | "mentorship"
    | "event"
    | "resource"
    | "session"
    | "system";

export type AuditAction =
    | "USER_REGISTERED"
    | "USER_LOGIN"
    | "USER_LOGOUT"
    | "USER_PROFILE_COMPLETED"
    | "USER_ROLE_CHANGED"
    | "STORE_CREATED"
    | "STORE_SUBMITTED"
    | "STORE_STATUS_UPDATED"
    | "STORE_APPROVED"
    | "STORE_REJECTED"
    | "STORE_REVISION_REQUESTED"
    | "PRODUCT_CREATED"
    | "PRODUCT_UPDATED"
    | "PRODUCT_DELETED"
    | "PRODUCT_VIEWED"
    | "PURCHASE_INTENT"
    | "COURSE_CREATED"
    | "COURSE_SUBMITTED"
    | "COURSE_STATUS_UPDATED"
    | "COURSE_APPROVED"
    | "COURSE_REJECTED"
    | "COURSE_REVISION_REQUESTED"
    | "COURSE_ENROLLED"
    | "LESSON_COMPLETED"
    | "MENTOR_REGISTERED"
    | "MENTORSHIP_REQUESTED"
    | "MENTORSHIP_ACCEPTED"
    | "EVENT_CREATED"
    | "EVENT_REGISTERED"
    | "RESOURCE_CREATED"
    | "RESOURCE_DOWNLOADED"
    | "SESSION_HEARTBEAT"
    | "SESSION_CLEANUP"
    | "MARKETING_ATTRIBUTION_CAPTURED"
    | "ERROR";

export interface AuditContext {
    userId?: string;
    userEmail?: string;
    userRole?: UserRole;
    region?: UDVRegion;
    source?: string;
    ip?: string;
    userAgent?: string;
}

export interface AuditLogInput {
    action: AuditAction;
    entityType: AuditEntityType;
    entityId: string;
    entityName?: string;
    metadata?: Record<string, unknown>;
    context?: AuditContext;
}

/** A stored audit log as returned to callers. `timestamp` is an ISO string. */
export interface AuditLogRecord {
    id: string;
    action?: string;
    entityType?: string;
    entityId?: string;
    entityName?: string;
    metadata?: Record<string, unknown>;
    context?: AuditContext;
    timestamp?: string;
}
