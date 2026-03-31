import * as admin from "firebase-admin";
import { NotificationPayload } from "./types";

const db = admin.firestore();
const messaging = admin.messaging();

interface SendPushResult {
    success: number;
    failure: number;
    invalidTokens: string[];
}

export async function sendPushNotification(
    userId: string,
    payload: NotificationPayload
): Promise<SendPushResult> {
    const result: SendPushResult = { success: 0, failure: 0, invalidTokens: [] };

    const userDoc = await db.collection("users").doc(userId).get();
    if (!userDoc.exists) return result;

    const tokens: string[] = userDoc.data()?.fcmTokens || [];
    if (tokens.length === 0) return result;

    const message: admin.messaging.MulticastMessage = {
        tokens,
        notification: {
            title: payload.title,
            body: payload.message,
        },
        data: {
            type: payload.type,
            link: payload.link || "/",
            ...payload.metadata,
        },
        webpush: {
            fcmOptions: {
                link: payload.link || "/",
            },
            notification: {
                icon: "/icons/icon-192x192.png",
                badge: "/icons/icon-72x72.png",
                tag: payload.type,
                renotify: true,
            },
        },
    };

    try {
        const response = await messaging.sendEachForMulticast(message);

        result.success = response.successCount;
        result.failure = response.failureCount;

        // Collect invalid tokens for cleanup
        response.responses.forEach((resp, idx) => {
            if (!resp.success && resp.error) {
                const errorCode = resp.error.code;
                if (
                    errorCode === "messaging/registration-token-not-registered" ||
                    errorCode === "messaging/invalid-registration-token"
                ) {
                    result.invalidTokens.push(tokens[idx]);
                }
            }
        });

        // Clean up invalid tokens
        if (result.invalidTokens.length > 0) {
            const validTokens = tokens.filter((t) => !result.invalidTokens.includes(t));
            await db.collection("users").doc(userId).update({
                fcmTokens: validTokens,
            });
        }
    } catch (error) {
        console.error(`Failed to send push to user ${userId}:`, error);
    }

    return result;
}
