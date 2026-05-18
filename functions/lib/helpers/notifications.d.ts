import { NotificationPayload } from "./types";
export declare function createNotification(payload: NotificationPayload): Promise<string>;
export declare function createNotificationsForUsers(userIds: string[], payload: Omit<NotificationPayload, "userId">): Promise<void>;
