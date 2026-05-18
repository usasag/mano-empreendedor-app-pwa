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
exports.onProductWrite = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
exports.onProductWrite = (0, firestore_1.onDocumentUpdated)({ document: "stores/{storeId}/products/{productId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const before = event.data?.before.data();
        const after = event.data?.after.data();
        if (!before || !after)
            return;
        const statusBefore = before.status;
        const statusAfter = after.status;
        if (statusBefore === statusAfter)
            return;
        const productTitle = after.title || "Seu produto";
        const storeId = event.params.storeId;
        const storeDoc = await db.collection("stores").doc(storeId).get();
        if (!storeDoc.exists)
            return;
        const ownerId = storeDoc.data()?.owner?.uid || storeDoc.data()?.ownerId;
        if (!ownerId)
            return;
        if (statusAfter === "approved") {
            await (0, helpers_1.dispatchNotification)({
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
        }
        else if (statusAfter === "rejected") {
            await (0, helpers_1.dispatchNotification)({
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
    }
    catch (error) {
        console.error(`onProductWrite failed for store ${event.params.storeId}, product ${event.params.productId}:`, error);
    }
});
