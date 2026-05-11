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
        try {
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
                    const directOwnerId = data.targetOwnerId || data.productOwnerId;
                    if (directOwnerId) {
                        ownerId = directOwnerId;
                        break;
                    }

                    const storeId = data.parentDocId || data.storeId;
                    if (storeId) {
                        const storeDoc = await db.collection("stores").doc(storeId).get();
                        if (storeDoc.exists) {
                            ownerId = storeDoc.data()?.owner?.uid || storeDoc.data()?.ownerId;
                            break;
                        }
                    }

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
                case "instructor": {
                    ownerId = targetId;
                    break;
                }
                case "course": {
                    const doc = await db.collection("courses").doc(targetId).get();
                    if (doc.exists) {
                        ownerId = doc.data()?.owner?.uid || doc.data()?.instructorId;
                    }
                    break;
                }
                default:
                    break;
            }

            if (!ownerId) return;

            const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
            const stars = "★".repeat(safeRating) + "☆".repeat(5 - safeRating);

            await dispatchNotification({
                userId: ownerId,
                type: "new_review",
                title: "Nova avaliação recebida",
                message: `${authorName} avaliou sua ${targetLabel} com ${stars} (${safeRating}/5).`,
                titleEn: "New review received",
                messageEn: `${authorName} reviewed your ${targetLabel} with ${stars} (${safeRating}/5).`,
                link: targetType === "course" ? `/learn/${targetId}` : `/marketplace`,
                metadata: { targetId, targetType, rating: String(safeRating), authorName },
                dedupeKey: `review:${event.params.reviewId}`,
            });
        } catch (error) {
            console.error(`onReviewCreated failed for review ${event.params.reviewId}:`, error);
        }
    }
);
