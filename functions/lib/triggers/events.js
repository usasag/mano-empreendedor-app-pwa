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
exports.onEventCreated = void 0;
const firestore_1 = require("firebase-functions/v2/firestore");
const helpers_1 = require("../helpers");
const secrets_1 = require("../helpers/secrets");
const admin = __importStar(require("firebase-admin"));
const db = admin.firestore();
exports.onEventCreated = (0, firestore_1.onDocumentCreated)({ document: "events/{eventId}", secrets: [secrets_1.RESEND_API_KEY] }, async (event) => {
    try {
        const data = event.data?.data();
        if (!data)
            return;
        const eventTitle = data.title || "Novo evento";
        const eventRegion = data.region;
        const eventDate = data.date;
        let dateStr = "";
        if (eventDate?.toDate) {
            dateStr = eventDate.toDate().toLocaleDateString("pt-BR");
        }
        let query = db.collection("users");
        if (eventRegion) {
            query = query.where("region", "==", eventRegion);
        }
        const snapshot = await query.select().get();
        const userIds = snapshot.docs.map((doc) => doc.id);
        if (userIds.length === 0)
            return;
        const batchSize = 400;
        for (let i = 0; i < userIds.length; i += batchSize) {
            const batch = userIds.slice(i, i + batchSize);
            await (0, helpers_1.createNotificationsForUsers)(batch, {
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
    }
    catch (error) {
        console.error(`onEventCreated failed for event ${event.params.eventId}:`, error);
    }
});
