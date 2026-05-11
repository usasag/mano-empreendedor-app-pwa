import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { createNotificationsForUsers } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";
import * as admin from "firebase-admin";

const db = admin.firestore();

export const onResourceCreated = onDocumentCreated(
    { document: "resources/{resourceId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const data = event.data?.data();
            if (!data) return;

            const resourceTitle = data.title || "Novo recurso";
            const resourceCategory = data.category || "";

            const snapshot = await db.collection("users").select().get();
            const userIds = snapshot.docs.map((doc) => doc.id);

            if (userIds.length === 0) return;

            const batchSize = 400;
            for (let i = 0; i < userIds.length; i += batchSize) {
                const batch = userIds.slice(i, i + batchSize);
                await createNotificationsForUsers(batch, {
                    type: "resource_created",
                    title: "Novo recurso disponível",
                    message: `"${resourceTitle}"${resourceCategory ? ` (${resourceCategory})` : ""} foi adicionado à biblioteca de recursos.`,
                    titleEn: "New resource available",
                    messageEn: `"${resourceTitle}"${resourceCategory ? ` (${resourceCategory})` : ""} was added to the resources library.`,
                    link: `/resources`,
                    metadata: { resourceId: event.params.resourceId, resourceTitle },
                    dedupeKey: `resource:${event.params.resourceId}:created`,
                });
            }
        } catch (error) {
            console.error(`onResourceCreated failed for resource ${event.params.resourceId}:`, error);
        }
    }
);
