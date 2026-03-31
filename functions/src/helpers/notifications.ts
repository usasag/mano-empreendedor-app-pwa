import * as admin from "firebase-admin";
import { NotificationPayload } from "./types";

const db = admin.firestore();
const APP_URL = process.env.APP_URL || "https://mercado-profamilia-app.web.app";

export async function createNotification(payload: NotificationPayload): Promise<string> {
    const docRef = await db.collection("notifications").add({
        userId: payload.userId,
        type: payload.type,
        title: payload.title,
        message: payload.message,
        read: false,
        link: payload.link ? `${APP_URL}${payload.link}` : undefined,
        metadata: payload.metadata || {},
        createdAt: admin.firestore.FieldValue.serverTimestamp(),
    });
    return docRef.id;
}

export async function createNotificationsForUsers(
    userIds: string[],
    payload: Omit<NotificationPayload, "userId">
): Promise<void> {
    const batch = db.batch();
    for (const userId of userIds) {
        const ref = db.collection("notifications").doc();
        batch.set(ref, {
            userId,
            type: payload.type,
            title: payload.title,
            message: payload.message,
            read: false,
            link: payload.link ? `${APP_URL}${payload.link}` : undefined,
            metadata: payload.metadata || {},
            createdAt: admin.firestore.FieldValue.serverTimestamp(),
        });
    }
    await batch.commit();
}
