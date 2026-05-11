import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { dispatchNotification } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";
import * as admin from "firebase-admin";

const db = admin.firestore();

export const onProductWrite = onDocumentUpdated(
    { document: "stores/{storeId}/products/{productId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const before = event.data?.before.data();
            const after = event.data?.after.data();

            if (!before || !after) return;

            const statusBefore = before.status;
            const statusAfter = after.status;

            if (statusBefore === statusAfter) return;

            const productTitle = after.title || "Seu produto";
            const storeId = event.params.storeId;

            const storeDoc = await db.collection("stores").doc(storeId).get();
            if (!storeDoc.exists) return;

            const ownerId = storeDoc.data()?.owner?.uid || storeDoc.data()?.ownerId;
            if (!ownerId) return;

            if (statusAfter === "approved") {
                await dispatchNotification({
                    userId: ownerId,
                    type: "product_approved",
                    title: "Produto aprovado!",
                    message: `Seu produto "${productTitle}" foi aprovado e já está visível no mercado.`,
                    titleEn: "Product approved!",
                    messageEn: `Your product "${productTitle}" was approved and is now visible in the marketplace.`,
                    link: `/marketplace/${storeId}/product/${event.params.productId}`,
                    metadata: { storeId, productId: event.params.productId, productTitle },
                    dedupeKey: `product:${event.params.productId}:approved`,
                });
            } else if (statusAfter === "rejected") {
                await dispatchNotification({
                    userId: ownerId,
                    type: "product_rejected",
                    title: "Produto rejeitado",
                    message: `Seu produto "${productTitle}" foi rejeitado pela moderação.`,
                    titleEn: "Product rejected",
                    messageEn: `Your product "${productTitle}" was rejected by moderation.`,
                    link: `/my-store`,
                    metadata: { storeId, productId: event.params.productId, productTitle },
                    dedupeKey: `product:${event.params.productId}:rejected:${statusBefore || "unknown"}`,
                });
            }
        } catch (error) {
            console.error(
                `onProductWrite failed for store ${event.params.storeId}, product ${event.params.productId}:`,
                error
            );
        }
    }
);
