import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { createNotificationsForUsers } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";
import * as admin from "firebase-admin";

const db = admin.firestore();

export const onEventCreated = onDocumentCreated(
    { document: "events/{eventId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const data = event.data?.data();
            if (!data) return;

            const eventTitle = data.title || "Novo evento";
            const eventRegion = data.region;
            const eventDate = data.date;

            let dateStr = "";
            if (eventDate?.toDate) {
                dateStr = eventDate.toDate().toLocaleDateString("pt-BR");
            }

            let query: admin.firestore.Query = db.collection("users");
            if (eventRegion) {
                query = query.where("region", "==", eventRegion);
            }

            const snapshot = await query.select().get();
            const userIds = snapshot.docs.map((doc) => doc.id);

            if (userIds.length === 0) return;

            const batchSize = 400;
            for (let i = 0; i < userIds.length; i += batchSize) {
                const batch = userIds.slice(i, i + batchSize);
                await createNotificationsForUsers(batch, {
                    type: "event_created",
                    title: "Novo evento disponível",
                    message: `${eventTitle}${dateStr ? ` em ${dateStr}` : ""}${eventRegion ? ` (${eventRegion})` : ""}. Confira os detalhes!`,
                    titleEn: "New event available",
                    messageEn: `${eventTitle}${dateStr ? ` on ${dateStr}` : ""}${eventRegion ? ` (${eventRegion})` : ""}. Check details!`,
                    link: `/events`,
                    metadata: { eventId: event.params.eventId, eventTitle },
                    dedupeKey: `event:${event.params.eventId}:created`,
                });
            }
        } catch (error) {
            console.error(`onEventCreated failed for event ${event.params.eventId}:`, error);
        }
    }
);
