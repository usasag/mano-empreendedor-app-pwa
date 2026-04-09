import { onDocumentCreated } from "firebase-functions/v2/firestore";
import { dispatchNotification } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";
import * as admin from "firebase-admin";

const db = admin.firestore();

const TARGET_LABELS: Record<string, string> = {
    store: "loja",
    product: "produto",
    mentor: "perfil de mentor",
    instructor: "perfil de instrutor",
    course: "curso",
    lesson: "aula",
};

export const onReviewCreated = onDocumentCreated(
    { document: "reviews/{reviewId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        const data = event.data?.data();
        if (!data) return;

        const targetId = data.targetId;
        const targetType = data.targetType;
        const authorName = data.authorName || "Alguém";
        const rating = data.rating || 0;
        const targetLabel = TARGET_LABELS[targetType] || targetType;

        let ownerId: string | undefined;

        switch (targetType) {
            case "store": {
                const doc = await db.collection("stores").doc(targetId).get();
                if (doc.exists) {
                    ownerId = doc.data()?.owner?.uid || doc.data()?.ownerId;
                }
                break;
            }
            case "product": {
                const storesSnapshot = await db.collection("stores").get();
                for (const storeDoc of storesSnapshot.docs) {
                    const productDoc = await storeDoc.ref.collection("products").doc(targetId).get();
                    if (productDoc.exists) {
                        ownerId = storeDoc.data()?.owner?.uid || storeDoc.data()?.ownerId;
                        break;
                    }
                }
                break;
            }
            case "mentor": {
                const doc = await db.collection("mentors").doc(targetId).get();
                if (doc.exists) {
                    ownerId = doc.data()?.userId || targetId;
                }
                break;
            }
            case "instructor":
            case "course": {
                const doc = await db.collection("courses").doc(targetId).get();
                if (doc.exists) {
                    ownerId = doc.data()?.owner?.uid || doc.data()?.instructorId;
                }
                break;
            }
        }

        if (!ownerId) return;

        const stars = "★".repeat(rating) + "☆".repeat(5 - rating);

        await dispatchNotification({
            userId: ownerId,
            type: "new_review",
            title: "Nova avaliação recebida",
            message: `${authorName} avaliou sua ${targetLabel} com ${stars} (${rating}/5).`,
            link: targetType === "course" ? `/learn/${targetId}` : `/marketplace`,
            metadata: { targetId, targetType, rating: String(rating), authorName },
            dedupeKey: `review:${event.params.reviewId}`,
        });
    }
);
