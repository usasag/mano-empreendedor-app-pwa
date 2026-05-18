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
exports.onResourceCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
exports.onResourceCreated = (0, firestore_1.onDocumentCreated)({ document: "resources/{resourceId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const data = event.data?.data();
        if (!data)
            return;
        const resourceTitle = data.title || "Novo recurso";
        const resourceCategory = data.category || "";
        const snapshot = await db.collection("users").select().get();
        const userIds = snapshot.docs.map((doc) => doc.id);
        if (userIds.length === 0)
            return;
        const batchSize = 400;
        for (let i = 0; i < userIds.length; i += batchSize) {
            const batch = userIds.slice(i, i + batchSize);
            await (0, helpers_1.createNotificationsForUsers)(batch, {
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
    }
    catch (error) {
        console.error(`onResourceCreated failed for resource ${event.params.resourceId}:`, error);
    }
});
