import { NotificationPayload, NotificationType } from "./types";
import { createNotification } from "./notifications";
import { sendPushNotification } from "./fcm";
import { sendNotificationEmail } from "./email";
import { shouldSendPush, shouldSendEmail, getUserEmail } from "./preferences";

export type { NotificationPayload, NotificationType } from "./types";
export { createNotification, createNotificationsForUsers } from "./notifications";
export { sendPushNotification } from "./fcm";
export { sendNotificationEmail } from "./email";
export {
    getUserPreferences,
    shouldSendPush,
    shouldSendEmail,
    getUserEmail,
    getUserDisplayName,
    getAdminUserIds,
} from "./preferences";

/**
 * Main dispatch function: creates in-app notification, sends push + email
 * based on user preferences. Use this from all trigger functions.
 */
export async function dispatchNotification(payload: NotificationPayload): Promise<void> {
    // 1. Always create in-app notification
    await createNotification(payload);

    // 2. Check preferences and send push
    const pushEnabled = await shouldSendPush(payload.userId, payload.type);
    if (pushEnabled) {
        await sendPushNotification(payload.userId, payload);
    }

    // 3. Check preferences and send email
    const emailEnabled = await shouldSendEmail(payload.userId, payload.type);
    if (emailEnabled) {
        const email = await getUserEmail(payload.userId);
        if (email) {
            await sendNotificationEmail({
                to: email,
                subject: payload.title,
                title: payload.title,
                message: payload.message,
                link: payload.link,
            });
        }
    }
}
