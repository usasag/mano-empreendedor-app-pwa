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
exports.onReviewCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
const TARGET_LABELS = {
    store: "loja",
    product: "produto",
    mentor: "perfil de mentor",
    instructor: "perfil de instrutor",
    course: "curso",
    lesson: "aula",
};
exports.onReviewCreated = (0, firestore_1.onDocumentCreated)({ document: "reviews/{reviewId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const data = event.data?.data();
        if (!data)
            return;
        const targetId = data.targetId;
        const targetType = data.targetType;
        const authorName = data.authorName || "Alguém";
        const rating = data.rating || 0;
        const targetLabel = TARGET_LABELS[targetType] || targetType;
        let ownerId;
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
        if (!ownerId)
            return;
        const safeRating = Math.max(0, Math.min(5, Number(rating) || 0));
        const stars = "★".repeat(safeRating) + "☆".repeat(5 - safeRating);
        await (0, helpers_1.dispatchNotification)({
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
    }
    catch (error) {
        console.error(`onReviewCreated failed for review ${event.params.reviewId}:`, error);
    }
});
