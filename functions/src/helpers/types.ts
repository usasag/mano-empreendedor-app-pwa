export type NotificationType =
    | "store_approved"
    | "store_rejected"
    | "product_approved"
    | "product_rejected"
    | "course_approved"
    | "course_rejected"
    | "enrollment_created"
    | "enrollment_approved"
    | "enrollment_rejected"
    | "mentorship_request_received"
    | "mentorship_request_accepted"
    | "mentorship_request_rejected"
    | "ticket_created"
    | "ticket_message"
    | "ticket_status_changed"
    | "event_created"
    | "resource_created"
    | "role_changed"
    | "new_review";

export interface NotificationPreferences {
    email: Record<NotificationType, boolean>;
    push: Record<NotificationType, boolean>;
}

export interface NotificationPayload {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    titleEn?: string;
    messageEn?: string;
    link?: string;
    metadata?: Record<string, string>;
    dedupeKey?: string;
}

const ALL_TYPES: NotificationType[] = [
    "store_approved", "store_rejected",
    "product_approved", "product_rejected",
    "course_approved", "course_rejected",
    "enrollment_created", "enrollment_approved", "enrollment_rejected",
    "mentorship_request_received", "mentorship_request_accepted", "mentorship_request_rejected",
    "ticket_created", "ticket_message", "ticket_status_changed",
    "event_created", "resource_created", "role_changed", "new_review",
];

export function createDefaultPreferences(): NotificationPreferences {
    return {
        email: Object.fromEntries(ALL_TYPES.map((t) => [t, true])) as Record<NotificationType, boolean>,
        push: Object.fromEntries(ALL_TYPES.map((t) => [t, true])) as Record<NotificationType, boolean>,
    };
}
