"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.onStoreWrite = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
exports.onStoreWrite = (0, firestore_1.onDocumentUpdated)({ document: "stores/{storeId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    const before = event.data?.before.data();
    const after = event.data?.after.data();
    if (!before || !after)
        return;
    const statusBefore = before.status;
    const statusAfter = after.status;
    if (statusBefore === statusAfter)
        return;
    const storeName = after.name || "Sua loja";
    const ownerId = after.owner?.uid || after.ownerId;
    if (!ownerId)
        return;
    if (statusAfter === "approved") {
        await (0, helpers_1.dispatchNotification)({
            userId: ownerId,
            type: "store_approved",
            title: "Loja aprovada!",
            message: `Sua loja "${storeName}" foi aprovada e já está visível no mercado.`,
            link: `/marketplace/${event.params.storeId}`,
            metadata: { storeId: event.params.storeId, storeName },
            dedupeKey: `store:${event.params.storeId}:approved`,
        });
    }
    else if (statusAfter === "rejected") {
        const comment = after.adminComment ? ` Motivo: ${after.adminComment}` : "";
        await (0, helpers_1.dispatchNotification)({
            userId: ownerId,
            type: "store_rejected",
            title: "Loja rejeitada",
            message: `Sua loja "${storeName}" foi rejeitada.${comment}`,
            link: `/my-store`,
            metadata: { storeId: event.params.storeId, storeName },
            dedupeKey: `store:${event.params.storeId}:rejected:${statusBefore || "unknown"}`,
        });
    }
});
