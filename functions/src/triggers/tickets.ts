import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { dispatchNotification, createNotificationsForUsers } from "../helpers";
import { getAdminUserIds } from "../helpers/preferences";
import { RESEND_API_KEY } from "../helpers/secrets";

export const onTicketCreated = onDocumentCreated(
    { document: "support_tickets/{ticketId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const data = event.data?.data();
            if (!data) return;

            const requesterName = data.requesterName || "Usuário";
            const title = data.title || "Sem título";

            const adminIds = await getAdminUserIds();
            if (adminIds.length === 0) return;

            await createNotificationsForUsers(adminIds, {
                type: "ticket_created",
                title: "Novo chamado de suporte",
                message: `${requesterName} abriu um chamado: "${title}"`,
                titleEn: "New support ticket",
                messageEn: `${requesterName} opened a ticket: "${title}"`,
                link: `/admin`,
                metadata: { ticketId: event.params.ticketId, requesterName },
                dedupeKey: `ticket:${event.params.ticketId}:created`,
            });
        } catch (error) {
            console.error(`onTicketCreated failed for ticket ${event.params.ticketId}:`, error);
        }
    }
);

export const onTicketUpdated = onDocumentUpdated(
    { document: "support_tickets/{ticketId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const before = event.data?.before.data();
            const after = event.data?.after.data();

            if (!before || !after) return;

            const statusBefore = before.status;
            const statusAfter = after.status;

            if (statusBefore === statusAfter) return;

            const requesterId = after.requesterId;
            if (!requesterId) return;

            const statusLabels: Record<string, string> = {
                aberto: "Aberto",
                em_analise: "Em análise",
                aguardando_usuario: "Aguardando você",
                resolvido: "Resolvido",
                fechado: "Fechado",
            };

            const label = statusLabels[statusAfter] || statusAfter;

            await dispatchNotification({
                userId: requesterId,
                type: "ticket_status_changed",
                title: "Chamado atualizado",
                message: `Seu chamado foi atualizado para: ${label}`,
                titleEn: "Ticket updated",
                messageEn: `Your ticket status was updated to: ${statusAfter}`,
                link: `/tickets`,
                metadata: { ticketId: event.params.ticketId, status: statusAfter },
                dedupeKey: `ticket:${event.params.ticketId}:status:${statusAfter}`,
            });
        } catch (error) {
            console.error(`onTicketUpdated failed for ticket ${event.params.ticketId}:`, error);
        }
    }
);

export const onTicketMessageCreated = onDocumentCreated(
    { document: "ticket_messages/{messageId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const data = event.data?.data();
            if (!data) return;

            const ticketId = data.ticketId;
            const authorName = data.authorName || "Alguém";
            const authorType = data.authorType;

            const admin = await import("firebase-admin");
            const db = admin.firestore();

            const ticketDoc = await db.collection("support_tickets").doc(ticketId).get();
            if (!ticketDoc.exists) return;

            const ticketData = ticketDoc.data();
            const ticketTitle = ticketData?.title || "Chamado";

            if (authorType === "administracao") {
                const recipientId = ticketData?.requesterId;
                if (!recipientId) return;

                await dispatchNotification({
                    userId: recipientId,
                    type: "ticket_message",
                    title: "Nova mensagem no chamado",
                    message: `${authorName} respondeu no chamado "${ticketTitle}"`,
                    titleEn: "New ticket message",
                    messageEn: `${authorName} replied in ticket "${ticketTitle}"`,
                    link: `/tickets`,
                    metadata: { ticketId, authorName },
                    dedupeKey: `ticket:${ticketId}:message:${event.params.messageId}`,
                });
            } else {
                const adminIds = await getAdminUserIds();
                if (adminIds.length > 0) {
                    await createNotificationsForUsers(adminIds, {
                        type: "ticket_message",
                        title: "Nova mensagem no chamado",
                        message: `${authorName} respondeu no chamado "${ticketTitle}"`,
                        titleEn: "New ticket message",
                        messageEn: `${authorName} replied in ticket "${ticketTitle}"`,
                        link: `/admin`,
                        metadata: { ticketId, authorName },
                        dedupeKey: `ticket:${ticketId}:message:${event.params.messageId}`,
                    });
                }
            }
        } catch (error) {
            console.error(`onTicketMessageCreated failed for message ${event.params.messageId}:`, error);
        }
    }
);
