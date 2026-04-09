import { onDocumentCreated, onDocumentUpdated } from "firebase-functions/v2/firestore";
import { dispatchNotification } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";

export const onMentorshipRequestCreated = onDocumentCreated(
    { document: "mentorship_requests/{requestId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        const data = event.data?.data();
        if (!data) return;

        const mentorId = data.mentorId;
        const menteeName = data.menteeName || "Um membro";

        if (!mentorId) return;

        await dispatchNotification({
            userId: mentorId,
            type: "mentorship_request_received",
            title: "Novo pedido de mentoria",
            message: `${menteeName} solicitou sua mentoria. Confira os detalhes e responda.`,
            link: `/mentorship/my-requests`,
            metadata: { requestId: event.params.requestId, menteeName },
            dedupeKey: `mentorship:${event.params.requestId}:created`,
        });
    }
);

export const onMentorshipRequestUpdated = onDocumentUpdated(
    { document: "mentorship_requests/{requestId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        const before = event.data?.before.data();
        const after = event.data?.after.data();

        if (!before || !after) return;

        const statusBefore = before.status;
        const statusAfter = after.status;

        if (statusBefore === statusAfter) return;

        const menteeId = after.menteeId;
        const mentorName = after.mentorName || "Seu mentor";

        if (!menteeId) return;

        if (statusAfter === "accepted") {
            await dispatchNotification({
                userId: menteeId,
                type: "mentorship_request_accepted",
                title: "Mentoria aceita!",
                message: `${mentorName} aceitou seu pedido de mentoria. Entre em contato para alinhar os próximos passos.`,
                link: `/mentorship/my-requests`,
                metadata: { requestId: event.params.requestId, mentorName },
                dedupeKey: `mentorship:${event.params.requestId}:accepted`,
            });
        } else if (statusAfter === "rejected") {
            await dispatchNotification({
                userId: menteeId,
                type: "mentorship_request_rejected",
                title: "Mentoria rejeitada",
                message: `${mentorName} não pôde aceitar seu pedido de mentoria no momento.`,
                link: `/mentorship`,
                metadata: { requestId: event.params.requestId, mentorName },
                dedupeKey: `mentorship:${event.params.requestId}:rejected`,
            });
        }
    }
);
