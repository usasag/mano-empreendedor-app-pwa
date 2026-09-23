"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireUser, requireAdmin } from "@/lib/auth/server";
import {
    SupportTicket,
    TicketMessage,
    TicketStatus,
    TicketCategory,
    TicketPriority,
    TicketContext,
    TicketMessageAuthorType,
} from "@/types/ticket";
import { removeUndefined } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { dispatchNotification } from "@/features/notifications/dispatch";
import { notifyUsersInApp } from "@/features/notifications/notify";

const log = createLogger("tickets");

const TICKETS_COLLECTION = "support_tickets";
const TICKET_MESSAGES_COLLECTION = "ticket_messages";

type TicketDoc = Omit<SupportTicket, "id"> & { _id: string };
type MessageDoc = Omit<TicketMessage, "id"> & { _id: string };

function mapTicket(doc: TicketDoc): SupportTicket {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id };
}

function mapMessage(doc: MessageDoc): TicketMessage {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id };
}

export interface CreateTicketInput {
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    context: TicketContext;
    requesterId: string;
    requesterName: string;
    requesterEmail: string;
    requesterRole?: string;
}

export interface CreateTicketMessageInput {
    ticketId: string;
    authorId: string;
    authorName: string;
    authorType: TicketMessageAuthorType;
    message: string;
}

/** Admin user ids from MongoDB — mirror of the trigger's getAdminUserIds (getUserIdsByRole("administrador")). */
async function getAdminUserIds(): Promise<string[]> {
    const docs = await mongoDb
        .collection<{ _id: string }>("users")
        .find({ role: "administrador" }, { limit: 100000 });
    return docs.map((d) => d._id);
}

/**
 * Write-path mirror of the Firestore `onTicketMessageCreated` trigger: an
 * `administracao` message notifies the requester (full dispatch); any other
 * author notifies all admins in-app. Caller wraps this best-effort.
 */
async function notifyNewMessage(
    ticket: { requesterId?: string; title?: string },
    message: { id: string; ticketId: string; authorName?: string; authorType: TicketMessageAuthorType }
): Promise<void> {
    const ticketTitle = ticket.title || "Chamado";
    const authorName = message.authorName || "Alguém";
    const ticketId = message.ticketId;
    const dedupeKey = `ticket:${ticketId}:message:${message.id}`;

    if (message.authorType === "administracao") {
        const recipientId = ticket.requesterId;
        if (!recipientId) return;
        await dispatchNotification({
            userId: recipientId,
            type: "ticket_message",
            title: "Nova mensagem no chamado",
            message: `${authorName} respondeu no chamado "${ticketTitle}"`,
            titleEn: "New ticket message",
            messageEn: `${authorName} replied in ticket "${ticketTitle}"`,
            link: "/tickets",
            metadata: { ticketId, authorName },
            dedupeKey,
        });
    } else {
        const adminIds = await getAdminUserIds();
        if (adminIds.length > 0) {
            await notifyUsersInApp(adminIds, {
                type: "ticket_message",
                title: "Nova mensagem no chamado",
                message: `${authorName} respondeu no chamado "${ticketTitle}"`,
                titleEn: "New ticket message",
                messageEn: `${authorName} replied in ticket "${ticketTitle}"`,
                link: "/admin",
                metadata: { ticketId, authorName },
                dedupeKey,
            });
        }
    }
}

export const createSupportTicket = async (input: CreateTicketInput): Promise<string> => {
    const caller = await requireUser();
    if (input.requesterId !== caller.uid) {
        log.warn(`Rejected ticket creation: caller=${caller.uid} tried to create for requesterId=${input.requesterId}`);
        throw new Error("FORBIDDEN");
    }

    const ticketId = crypto.randomUUID();
    const now = new Date().toISOString();

    await mongoDb.collection(TICKETS_COLLECTION).insertOne(
        removeUndefined({
            _id: ticketId,
            ...input,
            status: "aberto" as TicketStatus,
            createdAt: now,
            updatedAt: now,
            lastMessageAt: now,
        })
    );

    const messageId = crypto.randomUUID();
    await mongoDb.collection(TICKET_MESSAGES_COLLECTION).insertOne(
        removeUndefined({
            _id: messageId,
            ticketId,
            authorId: input.requesterId,
            authorName: input.requesterName,
            authorType: "solicitante" as TicketMessageAuthorType,
            message: input.description,
            createdAt: now,
        })
    );

    // Write-path notifications (replace the onTicketCreated + onTicketMessageCreated
    // triggers). Best-effort: never fail ticket creation on a notification error.
    const requesterName = input.requesterName || "Usuário";
    const title = input.title || "Sem título";
    try {
        const adminIds = await getAdminUserIds();
        if (adminIds.length > 0) {
            await notifyUsersInApp(adminIds, {
                type: "ticket_created",
                title: "Novo chamado de suporte",
                message: `${requesterName} abriu um chamado: "${title}"`,
                titleEn: "New support ticket",
                messageEn: `${requesterName} opened a ticket: "${title}"`,
                link: "/admin",
                metadata: { ticketId, requesterName },
                dedupeKey: `ticket:${ticketId}:created`,
            });
        }
    } catch (err) {
        log.error("Failed to dispatch ticket-created notification:", err);
    }

    // The initial message is a `solicitante` post — mirror onTicketMessageCreated
    // (notifies admins), exactly as the message trigger would have fired.
    try {
        await notifyNewMessage(
            { requesterId: input.requesterId, title },
            { id: messageId, ticketId, authorName: requesterName, authorType: "solicitante" }
        );
    } catch (err) {
        log.error("Failed to dispatch ticket initial-message notification:", err);
    }

    return ticketId;
};

export const listTicketsByRequester = async (requesterId: string): Promise<SupportTicket[]> => {
    const caller = await requireUser();
    if (caller.role !== "administrador" && caller.uid !== requesterId) {
        throw new Error("FORBIDDEN");
    }
    const docs = await mongoDb.collection<TicketDoc>(TICKETS_COLLECTION).find(
        { requesterId },
        { sort: { lastMessageAt: -1 }, limit: 100 }
    );
    return docs.map(mapTicket);
};

export const listTicketsForAdmin = async (options?: {
    status?: TicketStatus | "";
    category?: TicketCategory | "";
}): Promise<SupportTicket[]> => {
    await requireAdmin();

    const filter: Record<string, unknown> = {};
    if (options?.status) filter.status = options.status;
    if (options?.category) filter.category = options.category;

    const docs = await mongoDb.collection<TicketDoc>(TICKETS_COLLECTION).find(filter, {
        sort: { lastMessageAt: -1 },
        limit: 200,
    });
    return docs.map(mapTicket);
};

export const getTicketById = async (ticketId: string): Promise<SupportTicket | null> => {
    const caller = await requireUser();
    const doc = await mongoDb.collection<TicketDoc>(TICKETS_COLLECTION).findOne({ _id: ticketId });
    if (!doc) return null;
    if (caller.role !== "administrador" && doc.requesterId !== caller.uid) {
        throw new Error("FORBIDDEN");
    }
    return mapTicket(doc);
};

export const listMessagesByTicket = async (ticketId: string): Promise<TicketMessage[]> => {
    const caller = await requireUser();
    const ticket = await mongoDb.collection<TicketDoc>(TICKETS_COLLECTION).findOne({ _id: ticketId });
    if (!ticket) return [];
    if (caller.role !== "administrador" && ticket.requesterId !== caller.uid) {
        throw new Error("FORBIDDEN");
    }
    const docs = await mongoDb.collection<MessageDoc>(TICKET_MESSAGES_COLLECTION).find(
        { ticketId },
        { sort: { createdAt: 1 }, limit: 500 }
    );
    return docs.map(mapMessage);
};

export const addTicketMessage = async (input: CreateTicketMessageInput): Promise<string> => {
    const caller = await requireUser();
    const isAdmin = caller.role === "administrador";
    if (input.authorId !== caller.uid && !isAdmin) {
        log.warn(`Rejected ticket message: caller=${caller.uid} tried to post as authorId=${input.authorId}`);
        throw new Error("FORBIDDEN");
    }

    const messageId = crypto.randomUUID();
    const now = new Date().toISOString();

    await mongoDb.collection(TICKET_MESSAGES_COLLECTION).insertOne(
        removeUndefined({ _id: messageId, ...input, createdAt: now })
    );

    await mongoDb.collection(TICKETS_COLLECTION).updateOne(
        { _id: input.ticketId },
        { $set: { updatedAt: now, lastMessageAt: now } }
    );

    // Write-path notification (replaces onTicketMessageCreated): notify the other
    // party. Best-effort: never fail the message write on a notification error.
    try {
        const ticket = await mongoDb
            .collection<TicketDoc>(TICKETS_COLLECTION)
            .findOne({ _id: input.ticketId });
        if (ticket) {
            await notifyNewMessage(
                { requesterId: ticket.requesterId, title: ticket.title },
                { id: messageId, ticketId: input.ticketId, authorName: input.authorName, authorType: input.authorType }
            );
        }
    } catch (err) {
        log.error("Failed to dispatch ticket-message notification:", err);
    }

    return messageId;
};

export const updateTicketStatus = async (
    ticketId: string,
    status: TicketStatus,
    admin?: { uid: string; displayName?: string }
): Promise<void> => {
    await requireAdmin();

    const current = await mongoDb
        .collection<TicketDoc>(TICKETS_COLLECTION)
        .findOne({ _id: ticketId });
    const currentStatus = current?.status as TicketStatus | undefined;

    const now = new Date().toISOString();

    await mongoDb.collection(TICKETS_COLLECTION).updateOne(
        { _id: ticketId },
        {
            $set: removeUndefined({
                status,
                assignedAdminId: admin?.uid,
                assignedAdminName: admin?.displayName || "Administração",
                resolvedAt: status === "resolvido" || status === "fechado" ? now : null,
                updatedAt: now,
                lastMessageAt: now,
            }),
        }
    );

    // Friendly automatic acknowledgement when admin picks up the ticket.
    let ackMessageId: string | null = null;
    if (status === "em_analise" && currentStatus !== "em_analise") {
        ackMessageId = crypto.randomUUID();
        await mongoDb.collection(TICKET_MESSAGES_COLLECTION).insertOne(
            removeUndefined({
                _id: ackMessageId,
                ticketId,
                authorId: admin?.uid || "admin-system",
                authorName: admin?.displayName || "Equipe de Suporte",
                authorType: "administracao" as TicketMessageAuthorType,
                message: "Recebemos seu chamado e ele já está em análise. Nossa equipe retornará o mais breve possível com orientações.",
                createdAt: now,
            })
        );
    }

    // Write-path notification (replaces onTicketUpdated): status change notifies
    // the requester. Only when the status actually changed, like the trigger.
    if (currentStatus !== status) {
        try {
            const requesterId = current?.requesterId;
            if (requesterId) {
                const statusLabels: Record<string, string> = {
                    aberto: "Aberto",
                    em_analise: "Em análise",
                    aguardando_usuario: "Aguardando você",
                    resolvido: "Resolvido",
                    fechado: "Fechado",
                };
                const label = statusLabels[status] || status;
                await dispatchNotification({
                    userId: requesterId,
                    type: "ticket_status_changed",
                    title: "Chamado atualizado",
                    message: `Seu chamado foi atualizado para: ${label}`,
                    titleEn: "Ticket updated",
                    messageEn: `Your ticket status was updated to: ${status}`,
                    link: "/tickets",
                    metadata: { ticketId, status },
                    dedupeKey: `ticket:${ticketId}:status:${status}`,
                });
            }
        } catch (err) {
            log.error("Failed to dispatch ticket-status notification:", err);
        }
    }

    // The auto-acknowledgement is an `administracao` message — mirror
    // onTicketMessageCreated (notifies the requester), as the trigger would have.
    if (ackMessageId) {
        try {
            await notifyNewMessage(
                { requesterId: current?.requesterId, title: current?.title },
                {
                    id: ackMessageId,
                    ticketId,
                    authorName: admin?.displayName || "Equipe de Suporte",
                    authorType: "administracao",
                }
            );
        } catch (err) {
            log.error("Failed to dispatch ticket ack-message notification:", err);
        }
    }
};
