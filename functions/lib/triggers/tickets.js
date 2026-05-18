"use strict";
var __createBinding = (this && this.__createBinding) || (Object.create ? (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    var desc = Object.getOwnPropertyDescriptor(m, k);
    if (!desc || ("get" in desc ? !m.__esModule : desc.writable || desc.configurable)) {
      desc = { enumerable: true, get: function() { return m[k]; } };
    }
    Object.defineProperty(o, k2, desc);
}) : (function(o, m, k, k2) {
    if (k2 === undefined) k2 = k;
    o[k2] = m[k];
}));
var __setModuleDefault = (this && this.__setModuleDefault) || (Object.create ? (function(o, v) {
    Object.defineProperty(o, "default", { enumerable: true, value: v });
}) : function(o, v) {
    o["default"] = v;
});
var __importStar = (this && this.__importStar) || (function () {
    var ownKeys = function(o) {
        ownKeys = Object.getOwnPropertyNames || function (o) {
            var ar = [];
            for (var k in o) if (Object.prototype.hasOwnProperty.call(o, k)) ar[ar.length] = k;
            return ar;
        };
        return ownKeys(o);
    };
    return function (mod) {
        if (mod && mod.__esModule) return mod;
        var result = {};
        if (mod != null) for (var k = ownKeys(mod), i = 0; i < k.length; i++) if (k[i] !== "default") __createBinding(result, mod, k[i]);
        __setModuleDefault(result, mod);
        return result;
    };
})();
Object.defineProperty(exports, "__esModule", { value: true });
exports.onTicketMessageCreated = exports.onTicketUpdated = exports.onTicketCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const preferences_1 = require("../helpers/preferences");
const secrets_1 = require("../helpers/secrets");
exports.onTicketCreated = (0, firestore_1.onDocumentCreated)({ document: "support_tickets/{ticketId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const data = event.data?.data();
        if (!data)
            return;
        const requesterName = data.requesterName || "Usuário";
        const title = data.title || "Sem título";
        const adminIds = await (0, preferences_1.getAdminUserIds)();
        if (adminIds.length === 0)
            return;
        await (0, helpers_1.createNotificationsForUsers)(adminIds, {
            type: "ticket_created",
            title: "Novo chamado de suporte",
            message: `${requesterName} abriu um chamado: "${title}"`,
            titleEn: "New support ticket",
            messageEn: `${requesterName} opened a ticket: "${title}"`,
            link: `/admin`,
            metadata: { ticketId: event.params.ticketId, requesterName },
            dedupeKey: `ticket:${event.params.ticketId}:created`,
        });
    }
    catch (error) {
        console.error(`onTicketCreated failed for ticket ${event.params.ticketId}:`, error);
    }
});
exports.onTicketUpdated = (0, firestore_1.onDocumentUpdated)({ document: "support_tickets/{ticketId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const before = event.data?.before.data();
        const after = event.data?.after.data();
        if (!before || !after)
            return;
        const statusBefore = before.status;
        const statusAfter = after.status;
        if (statusBefore === statusAfter)
            return;
        const requesterId = after.requesterId;
        if (!requesterId)
            return;
        const statusLabels = {
            aberto: "Aberto",
            em_analise: "Em análise",
            aguardando_usuario: "Aguardando você",
            resolvido: "Resolvido",
            fechado: "Fechado",
        };
        const label = statusLabels[statusAfter] || statusAfter;
        await (0, helpers_1.dispatchNotification)({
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
    }
    catch (error) {
        console.error(`onTicketUpdated failed for ticket ${event.params.ticketId}:`, error);
    }
});
exports.onTicketMessageCreated = (0, firestore_1.onDocumentCreated)({ document: "ticket_messages/{messageId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const data = event.data?.data();
        if (!data)
            return;
        const ticketId = data.ticketId;
        const authorName = data.authorName || "Alguém";
        const authorType = data.authorType;
        const admin = await Promise.resolve().then(() => __importStar(require("firebase-admin")));
        const db = admin.firestore();
        const ticketDoc = await db.collection("support_tickets").doc(ticketId).get();
        if (!ticketDoc.exists)
            return;
        const ticketData = ticketDoc.data();
        const ticketTitle = ticketData?.title || "Chamado";
        if (authorType === "administracao") {
            const recipientId = ticketData?.requesterId;
            if (!recipientId)
                return;
            await (0, helpers_1.dispatchNotification)({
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
        }
        else {
            const adminIds = await (0, preferences_1.getAdminUserIds)();
            if (adminIds.length > 0) {
                await (0, helpers_1.createNotificationsForUsers)(adminIds, {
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
    }
    catch (error) {
        console.error(`onTicketMessageCreated failed for message ${event.params.messageId}:`, error);
    }
});
