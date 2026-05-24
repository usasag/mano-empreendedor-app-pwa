import * as admin from "firebase-admin";
import { NotificationPayload } from "./types";

const db = admin.firestore();
const messaging = admin.messaging();

interface SendPushResult {
    success: number;
    failure: number;
    invalidTokens: string[];
}

function uniqueStrings(values: string[]): string[] {
    return Array.from(new Set(values.filter((v) => typeof v === "string" && v.length > 0)));
}

export async function sendPushNotification(
    userId: string,
    payload: NotificationPayload
): Promise<SendPushResult> {
    const result: SendPushResult = { success: 0, failure: 0, invalidTokens: [] };

    const userDoc = await db.collection("users").doc(userId).get();
    if (!userDoc.exists) return result;
    const locale = userDoc.data()?.languagePreference === "en-US" ? "en-US" : "pt-BR";
    const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
    const messageText = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;

    const rawTokens: string[] = userDoc.data()?.fcmTokens || [];
    const tokens = uniqueStrings(rawTokens);
    if (tokens.length === 0) return result;

    if (tokens.length !== rawTokens.length) {
        await db.collection("users").doc(userId).update({
            fcmTokens: tokens,
        });
    }

    const message: admin.messaging.MulticastMessage = {
        tokens,
        notification: {
            title,
            body: messageText,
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
                // Use dedupeKey as tag so duplicate pushes (from multiple tokens on same device) collapse
                tag: payload.dedupeKey || payload.type,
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
