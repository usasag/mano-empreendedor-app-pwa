import { NotificationPayload, NotificationType } from "./types";
import { createNotification } from "./notifications";
import { sendPushNotification } from "./fcm";
import { sendNotificationEmail } from "./email";
import {
    getUserPreferences,
    getPreferencesFromUserDoc,
    shouldSendPushFromPreferences,
    shouldSendEmailFromPreferences,
    getUserEmailFromUserDoc,
    getUserLocaleFromUserDoc,
} from "./preferences";
import * as admin from "firebase-admin";
import type { NotificationPreferences } from "./types";

export type { NotificationPayload, NotificationType } from "./types";
export { createNotification, createNotificationsForUsers } from "./notifications";
export { sendPushNotification } from "./fcm";
export { sendNotificationEmail } from "./email";
export {
    getUserPreferences,
    shouldSendPush,
    shouldSendEmail,
    getUserEmail,
    getUserLocale,
    getUserDisplayName,
    getAdminUserIds,
} from "./preferences";

/**
 * Main dispatch function: creates in-app notification, sends push + email
 * based on user preferences. Use this from all trigger functions.
 */
export async function dispatchNotification(payload: NotificationPayload): Promise<void> {
    try {
        await createNotification(payload);
    } catch (error) {
        console.error(`Failed to create notification for user ${payload.userId}:`, error);
    }

    let userDoc: admin.firestore.DocumentSnapshot<admin.firestore.DocumentData> | null = null;
    let prefs: NotificationPreferences | null = null;

    try {
        userDoc = await admin.firestore().collection("users").doc(payload.userId).get();
        prefs = getPreferencesFromUserDoc(userDoc);
    } catch (error) {
        console.error(`Failed to load preferences for user ${payload.userId}:`, error);
        try {
            prefs = await getUserPreferences(payload.userId);
        } catch (prefsError) {
            console.error(`Fallback preference loading failed for user ${payload.userId}:`, prefsError);
        }
    }

    const pushEnabled = prefs ? shouldSendPushFromPreferences(prefs, payload.type) : true;
    if (pushEnabled) {
        try {
            await sendPushNotification(payload.userId, payload);
        } catch (error) {
            console.error(`Failed to send push for user ${payload.userId}:`, error);
        }
    }

    const emailEnabled = prefs ? shouldSendEmailFromPreferences(prefs, payload.type) : true;
    if (emailEnabled) {
        const email = userDoc ? getUserEmailFromUserDoc(userDoc) : null;
        if (email && userDoc) {
            const locale = getUserLocaleFromUserDoc(userDoc);
            const subject = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
            const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
            const message = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
            try {
                await sendNotificationEmail({
                    to: email,
                    subject,
                    title,
                    message,
                    link: payload.link,
                    locale,
                });
            } catch (error) {
                console.error(`Failed to send email for user ${payload.userId}:`, error);
            }
        }
    }
}
