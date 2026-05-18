import { onDocumentUpdated } from "firebase-functions/v2/firestore";
import { dispatchNotification } from "../helpers";
import { RESEND_API_KEY } from "../helpers/secrets";

export const onStoreWrite = onDocumentUpdated(
    { document: "stores/{storeId}", secrets: [RESEND_API_KEY] },
    async (event) => {
        try {
            const before = event.data?.before.data();
            const after = event.data?.after.data();

            if (!before || !after) return;

            const statusBefore = before.status;
            const statusAfter = after.status;

            if (statusBefore === statusAfter) return;

            const storeName = after.name || "Sua loja";
            const ownerId = after.owner?.uid || after.ownerId;
            if (!ownerId) return;

            if (statusAfter === "approved") {
                await dispatchNotification({
                    userId: ownerId,
                    type: "store_approved",
                    title: "Loja aprovada!",
                    message: `Sua loja "${storeName}" foi aprovada e já está visível no mercado.`,
                    titleEn: "Store approved!",
                    messageEn: `Your store "${storeName}" was approved and is now visible in the marketplace.`,
                    link: `/marketplace/${event.params.storeId}`,
                    metadata: { storeId: event.params.storeId, storeName },
                    dedupeKey: `store:${event.params.storeId}:approved`,
                });
            } else if (statusAfter === "rejected") {
                const comment = after.adminComment ? ` Motivo: ${after.adminComment}` : "";
                const commentEn = after.adminComment ? ` Reason: ${after.adminComment}` : "";
                await dispatchNotification({
                    userId: ownerId,
                    type: "store_rejected",
                    title: "Loja rejeitada",
                    message: `Sua loja "${storeName}" foi rejeitada.${comment}`,
                    titleEn: "Store rejected",
                    messageEn: `Your store "${storeName}" was rejected.${commentEn}`,
                    link: `/my-store`,
                    metadata: { storeId: event.params.storeId, storeName },
                    dedupeKey: `store:${event.params.storeId}:rejected:${statusBefore || "unknown"}`,
                });
            }
        } catch (error) {
            console.error(`onStoreWrite failed for store ${event.params.storeId}:`, error);
        }
    }
);
