export type NotificationType =
    | "store_registration_requested"
    | "store_review_requested"
    | "store_registration_approved"
    | "store_approved"
    | "store_revision_requested"
    | "store_rejected"
    | "product_approved"
    | "product_rejected"
    | "course_registration_requested"
    | "course_review_requested"
    | "course_registration_approved"
    | "course_revision_requested"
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
    "Marketplace": ["store_registration_requested", "store_review_requested", "store_registration_approved", "store_approved", "store_revision_requested", "store_rejected", "product_approved", "product_rejected"] as NotificationType[],
    "Cursos": ["course_registration_requested", "course_review_requested", "course_registration_approved", "course_approved", "course_revision_requested", "course_rejected", "enrollment_created", "enrollment_approved", "enrollment_rejected"] as NotificationType[],
    "Mentoria": ["mentorship_request_received", "mentorship_request_accepted", "mentorship_request_rejected"] as NotificationType[],
    "Suporte": ["ticket_created", "ticket_message", "ticket_status_changed"] as NotificationType[],
    "Geral": ["event_created", "resource_created", "role_changed", "new_review"] as NotificationType[],
} as const;

export const NOTIFICATION_TYPE_LABELS: Record<NotificationType, string> = {
    store_registration_requested: "Nova solicitação de loja",
    store_review_requested: "Loja enviada para revisão",
    store_registration_approved: "Cadastro de loja aprovado",
    store_approved: "Loja aprovada",
    store_revision_requested: "Ajustes solicitados na loja",
    store_rejected: "Loja rejeitada",
    product_approved: "Produto aprovado",
    product_rejected: "Produto rejeitado",
    course_registration_requested: "Nova solicitação de curso",
    course_review_requested: "Curso enviado para revisão",
    course_registration_approved: "Cadastro de curso aprovado",
    course_revision_requested: "Ajustes solicitados no curso",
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
    store_registration_requested: { accent: "blue.500", softBg: "blue.500/10", dotBg: "blue.500", border: "blue.500/20" },
    store_review_requested: { accent: "blue.500", softBg: "blue.500/10", dotBg: "blue.500", border: "blue.500/20" },
    store_registration_approved: { accent: "blue.500", softBg: "blue.500/10", dotBg: "blue.500", border: "blue.500/20" },
    store_revision_requested: { accent: "orange.500", softBg: "orange.500/10", dotBg: "orange.500", border: "orange.500/20" },
    store_approved: { accent: "blue.500", softBg: "blue.500/10", dotBg: "blue.500", border: "blue.500/20" },
    store_rejected: { accent: "blue.500", softBg: "blue.500/10", dotBg: "blue.500", border: "blue.500/20" },
    product_approved: { accent: "blue.500", softBg: "blue.500/10", dotBg: "blue.500", border: "blue.500/20" },
    product_rejected: { accent: "blue.500", softBg: "blue.500/10", dotBg: "blue.500", border: "blue.500/20" },

    // Cursos (lilas)
    course_registration_requested: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },
    course_review_requested: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },
    course_registration_approved: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },
    course_revision_requested: { accent: "orange.500", softBg: "orange.500/10", dotBg: "orange.500", border: "orange.500/20" },
    course_approved: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },
    course_rejected: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },
    enrollment_created: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },
    enrollment_approved: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },
    enrollment_rejected: { accent: "purple.500", softBg: "purple.500/10", dotBg: "purple.500", border: "purple.500/20" },

    // Mentoria
    mentorship_request_received: { accent: "cyan.500", softBg: "cyan.500/10", dotBg: "cyan.500", border: "cyan.500/20" },
    mentorship_request_accepted: { accent: "cyan.500", softBg: "cyan.500/10", dotBg: "cyan.500", border: "cyan.500/20" },
    mentorship_request_rejected: { accent: "cyan.500", softBg: "cyan.500/10", dotBg: "cyan.500", border: "cyan.500/20" },

    // Tickets (laranja)
    ticket_created: { accent: "orange.500", softBg: "orange.500/10", dotBg: "orange.500", border: "orange.500/20" },
    ticket_message: { accent: "orange.500", softBg: "orange.500/10", dotBg: "orange.500", border: "orange.500/20" },
    ticket_status_changed: { accent: "orange.500", softBg: "orange.500/10", dotBg: "orange.500", border: "orange.500/20" },

    // Recursos (verde-agua)
    resource_created: { accent: "teal.500", softBg: "teal.500/10", dotBg: "teal.500", border: "teal.500/20" },

    // Administrativo (vermelho)
    role_changed: { accent: "red.500", softBg: "red.500/10", dotBg: "red.500", border: "red.500/20" },

    // Geral
    event_created: { accent: "blue.400", softBg: "blue.400/10", dotBg: "blue.400", border: "blue.400/20" },
    new_review: { accent: "yellow.500", softBg: "yellow.500/10", dotBg: "yellow.500", border: "yellow.500/20" },
};

export function createDefaultPreferences(): NotificationPreferences {
    const types = Object.keys(NOTIFICATION_TYPE_LABELS) as NotificationType[];
    return {
        email: Object.fromEntries(types.map((t) => [t, true])) as Record<NotificationType, boolean>,
        push: Object.fromEntries(types.map((t) => [t, true])) as Record<NotificationType, boolean>,
    };
}
