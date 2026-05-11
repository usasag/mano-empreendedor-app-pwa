import * as admin from "firebase-admin";
import { NotificationPayload } from "./types";
import { getUserLocale } from "./preferences";

const db = admin.firestore();
const APP_URL = process.env.APP_URL || "https://mercado-profamilia-app.web.app";

function normalizeDedupeKey(value: string): string {
    return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 180);
}

function buildNotificationDocId(payload: NotificationPayload): string | null {
    if (!payload.dedupeKey) return null;
    const dedupe = normalizeDedupeKey(payload.dedupeKey);
    return `${payload.userId}_${payload.type}_${dedupe}`;
}

export async function createNotification(payload: NotificationPayload): Promise<string> {
    const now = admin.firestore.Timestamp.now();
    const docId = buildNotificationDocId(payload);
    const docRef = docId ? db.collection("notifications").doc(docId) : db.collection("notifications").doc();
    const locale = await getUserLocale(payload.userId);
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

export async function createNotificationsForUsers(
    userIds: string[],
    payload: Omit<NotificationPayload, "userId">
): Promise<void> {
    const batch = db.batch();
    const users = await Promise.all(userIds.map(async (userId) => {
        const locale = await getUserLocale(userId);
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
