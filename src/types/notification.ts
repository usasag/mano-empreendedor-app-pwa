import { Timestamp } from "firebase/firestore";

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

export interface AppNotification {
    id: string;
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    read: boolean;
    link?: string;
    metadata?: Record<string, string>;
    createdAt: Date;
    readAt?: Date;
}

export interface NotificationPreferences {
    email: Record<NotificationType, boolean>;
    push: Record<NotificationType, boolean>;
}

export const NOTIFICATION_TYPE_GROUPS = {
    "Marketplace": ["store_approved", "store_rejected", "product_approved", "product_rejected"] as NotificationType[],
    "Cursos": ["course_approved", "course_rejected", "enrollment_created", "enrollment_approved", "enrollment_rejected"] as NotificationType[],
    "Mentoria": ["mentorship_request_received", "mentorship_request_accepted", "mentorship_request_rejected"] as NotificationType[],
    "Suporte": ["ticket_created", "ticket_message", "ticket_status_changed"] as NotificationType[],
    "Geral": ["event_created", "resource_created", "role_changed", "new_review"] as NotificationType[],
} as const;

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
    store_approved: "Loja aprovada",
    store_rejected: "Loja rejeitada",
    product_approved: "Produto aprovado",
    product_rejected: "Produto rejeitado",
    course_approved: "Curso aprovado",
    course_rejected: "Curso rejeitado",
    enrollment_created: "Nova matrícula",
    enrollment_approved: "Matrícula aprovada",
    enrollment_rejected: "Matrícula rejeitada",
    mentorship_request_received: "Pedido de mentoria",
    mentorship_request_accepted: "Mentoria aceita",
    mentorship_request_rejected: "Mentoria rejeitada",
    ticket_created: "Novo chamado",
    ticket_message: "Nova mensagem",
    ticket_status_changed: "Chamado atualizado",
    event_created: "Novo evento",
    resource_created: "Novo recurso",
    role_changed: "Função alterada",
    new_review: "Nova avaliação",
};

export function createDefaultPreferences(): NotificationPreferences {
    const types = Object.keys(NOTIFICATION_TYPE_LABELS) as NotificationType[];
    return {
        email: Object.fromEntries(types.map((t) => [t, true])) as Record<NotificationType, boolean>,
        push: Object.fromEntries(types.map((t) => [t, true])) as Record<NotificationType, boolean>,
    };
}
