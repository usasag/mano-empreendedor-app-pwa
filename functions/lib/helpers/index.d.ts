import { NotificationPayload } from "./types";
export type { NotificationPayload, NotificationType } from "./types";
export { createNotification, createNotificationsForUsers } from "./notifications";
export { sendPushNotification } from "./fcm";
export { sendNotificationEmail } from "./email";
export { getUserPreferences, shouldSendPush, shouldSendEmail, getUserEmail, getUserLocale, getUserDisplayName, getAdminUserIds, } from "./preferences";
/**
 * Main dispatch function: creates in-app notification, sends push + email
 * based on user preferences. Use this from all trigger functions.
 */
export declare function dispatchNotification(payload: NotificationPayload): Promise<void>;
