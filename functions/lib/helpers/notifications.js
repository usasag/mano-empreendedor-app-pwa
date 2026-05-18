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
exports.createNotification = createNotification;
exports.createNotificationsForUsers = createNotificationsForUsers;
const admin = __importStar(require("firebase-admin"));
const preferences_1 = require("./preferences");
const db = admin.firestore();
const APP_URL = process.env.APP_URL || "https://mercado-profamilia-app.web.app";
function normalizeDedupeKey(value) {
    return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 180);
}
function buildNotificationDocId(payload) {
    if (!payload.dedupeKey)
        return null;
    const dedupe = normalizeDedupeKey(payload.dedupeKey);
    return `${payload.userId}_${payload.type}_${dedupe}`;
}
async function createNotification(payload) {
    const now = admin.firestore.Timestamp.now();
    const docId = buildNotificationDocId(payload);
    const docRef = docId ? db.collection("notifications").doc(docId) : db.collection("notifications").doc();
    const locale = await (0, preferences_1.getUserLocale)(payload.userId);
    const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
    const message = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
    if (docId) {
        const existing = await docRef.get();
        if (existing.exists) {
            return docRef.id;
        }
    }
    await docRef.set({
        userId: payload.userId,
        type: payload.type,
        title,
        message,
        read: false,
        link: payload.link ? `${APP_URL}${payload.link}` : undefined,
        metadata: payload.metadata || {},
        dedupeKey: payload.dedupeKey || undefined,
        dedupeCreatedAt: now,
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return docRef.id;
}
async function createNotificationsForUsers(userIds, payload) {
    const batch = db.batch();
    const users = await Promise.all(userIds.map(async (userId) => {
        const locale = await (0, preferences_1.getUserLocale)(userId);
        return { userId, locale };
    }));
    for (const { userId, locale } of users) {
        const dedupeKey = payload.dedupeKey;
        const ref = dedupeKey
            ? db.collection("notifications").doc(`${userId}_${payload.type}_${normalizeDedupeKey(dedupeKey)}`)
            : db.collection("notifications").doc();
        const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
        const message = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
        batch.set(ref, {
            userId,
            type: payload.type,
            title,
            message,
            read: false,
            link: payload.link ? `${APP_URL}${payload.link}` : undefined,
            metadata: payload.metadata || {},
            dedupeKey: dedupeKey || undefined,
            dedupeCreatedAt: admin.firestore.Timestamp.now(),
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    await batch.commit();
}
