export type TicketCategory =
    | "suporte_loja"
    | "suporte_mentoria"
    | "financeiro"
    | "tecnico"
    | "outro";

export type TicketPriority = "baixa" | "média" | "alta" | "urgente";

export type TicketStatus =
    | "aberto"
    | "em_analise"
    | "aguardando_usuario"
    | "resolvido"
    | "fechado";

export type TicketContext = "vendedor" | "mentor" | "geral";

export type TicketMessageAuthorType = "solicitante" | "administracao";

export interface SupportTicket {
    id: string;
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    status: TicketStatus;
    context: TicketContext;
    requesterId: string;
    requesterName: string;
    requesterEmail: string;
    requesterRole?: string;
    assignedAdminId?: string;
    assignedAdminName?: string;
    resolvedAt?: unknown;
    createdAt: unknown;
    updatedAt: unknown;
    lastMessageAt: unknown;
}

export interface TicketMessage {
    id: string;
    ticketId: string;
    authorId: string;
    authorName: string;
    authorType: TicketMessageAuthorType;
    message: string;
    createdAt: unknown;
}
