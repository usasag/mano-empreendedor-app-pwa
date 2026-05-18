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

export interface NotificationTheme {
    accent: string;
    softBg: string;
    dotBg: string;
    border: string;
}

export const NOTIFICATION_TYPE_THEMES: Record<NotificationType, NotificationTheme> = {
    // Loja / marketplace (azul)
    store_approved: { accent: "blue.600", softBg: "blue.50", dotBg: "blue.500", border: "blue.200" },
    store_rejected: { accent: "blue.600", softBg: "blue.50", dotBg: "blue.500", border: "blue.200" },
    product_approved: { accent: "blue.600", softBg: "blue.50", dotBg: "blue.500", border: "blue.200" },
    product_rejected: { accent: "blue.600", softBg: "blue.50", dotBg: "blue.500", border: "blue.200" },

    // Cursos (lilas)
    course_approved: { accent: "purple.600", softBg: "purple.50", dotBg: "purple.500", border: "purple.200" },
    course_rejected: { accent: "purple.600", softBg: "purple.50", dotBg: "purple.500", border: "purple.200" },
    enrollment_created: { accent: "purple.600", softBg: "purple.50", dotBg: "purple.500", border: "purple.200" },
    enrollment_approved: { accent: "purple.600", softBg: "purple.50", dotBg: "purple.500", border: "purple.200" },
    enrollment_rejected: { accent: "purple.600", softBg: "purple.50", dotBg: "purple.500", border: "purple.200" },

    // Mentoria
    mentorship_request_received: { accent: "cyan.700", softBg: "cyan.50", dotBg: "cyan.500", border: "cyan.200" },
    mentorship_request_accepted: { accent: "cyan.700", softBg: "cyan.50", dotBg: "cyan.500", border: "cyan.200" },
    mentorship_request_rejected: { accent: "cyan.700", softBg: "cyan.50", dotBg: "cyan.500", border: "cyan.200" },

    // Tickets (laranja)
    ticket_created: { accent: "orange.600", softBg: "orange.50", dotBg: "orange.500", border: "orange.200" },
    ticket_message: { accent: "orange.600", softBg: "orange.50", dotBg: "orange.500", border: "orange.200" },
    ticket_status_changed: { accent: "orange.600", softBg: "orange.50", dotBg: "orange.500", border: "orange.200" },

    // Recursos (verde-agua)
    resource_created: { accent: "teal.700", softBg: "teal.50", dotBg: "teal.500", border: "teal.200" },

    // Administrativo (vermelho)
    role_changed: { accent: "red.600", softBg: "red.50", dotBg: "red.500", border: "red.200" },

    // Geral
    event_created: { accent: "indigo.600", softBg: "indigo.50", dotBg: "indigo.500", border: "indigo.200" },
    new_review: { accent: "yellow.700", softBg: "yellow.50", dotBg: "yellow.500", border: "yellow.200" },
};

export function createDefaultPreferences(): NotificationPreferences {
    const types = Object.keys(NOTIFICATION_TYPE_LABELS) as NotificationType[];
    return {
        email: Object.fromEntries(types.map((t) => [t, true])) as Record<NotificationType, boolean>,
        push: Object.fromEntries(types.map((t) => [t, true])) as Record<NotificationType, boolean>,
    };
}
