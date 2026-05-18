"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onMentorshipRequestUpdated = exports.onMentorshipRequestCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
exports.onMentorshipRequestCreated = (0, firestore_1.onDocumentCreated)({ document: "mentorship_requests/{requestId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const data = event.data?.data();
        if (!data)
            return;
        const mentorId = data.mentorId;
        const menteeName = data.menteeName || "Um membro";
        if (!mentorId)
            return;
        await (0, helpers_1.dispatchNotification)({
            userId: mentorId,
            type: "mentorship_request_received",
            title: "Novo pedido de mentoria",
            message: `${menteeName} solicitou sua mentoria. Confira os detalhes e responda.`,
            titleEn: "New mentorship request",
            messageEn: `${menteeName} requested your mentorship. Check details and respond.`,
            link: `/mentorship/my-requests`,
            metadata: { requestId: event.params.requestId, menteeName },
            dedupeKey: `mentorship:${event.params.requestId}:created`,
        });
    }
    catch (error) {
        console.error(`onMentorshipRequestCreated failed for request ${event.params.requestId}:`, error);
    }
});
exports.onMentorshipRequestUpdated = (0, firestore_1.onDocumentUpdated)({ document: "mentorship_requests/{requestId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const before = event.data?.before.data();
        const after = event.data?.after.data();
        if (!before || !after)
            return;
        const statusBefore = before.status;
        const statusAfter = after.status;
        if (statusBefore === statusAfter)
            return;
        const menteeId = after.menteeId;
        const mentorName = after.mentorName || "Seu mentor";
        if (!menteeId)
            return;
        if (statusAfter === "accepted") {
            await (0, helpers_1.dispatchNotification)({
                userId: menteeId,
                type: "mentorship_request_accepted",
                title: "Mentoria aceita!",
                message: `${mentorName} aceitou seu pedido de mentoria. Entre em contato para alinhar os próximos passos.`,
                titleEn: "Mentorship accepted!",
                messageEn: `${mentorName} accepted your mentorship request. Contact them for next steps.`,
                link: `/mentorship/my-requests`,
                metadata: { requestId: event.params.requestId, mentorName },
                dedupeKey: `mentorship:${event.params.requestId}:accepted`,
            });
        }
        else if (statusAfter === "rejected") {
            await (0, helpers_1.dispatchNotification)({
                userId: menteeId,
                type: "mentorship_request_rejected",
                title: "Mentoria rejeitada",
                message: `${mentorName} não pôde aceitar seu pedido de mentoria no momento.`,
                titleEn: "Mentorship rejected",
                messageEn: `${mentorName} could not accept your mentorship request at this time.`,
                link: `/mentorship`,
                metadata: { requestId: event.params.requestId, mentorName },
                dedupeKey: `mentorship:${event.params.requestId}:rejected`,
            });
        }
    }
    catch (error) {
        console.error(`onMentorshipRequestUpdated failed for request ${event.params.requestId}:`, error);
    }
});
