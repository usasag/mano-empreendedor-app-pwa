import { NotificationPreferences, NotificationType } from "./types";
export declare function getUserPreferences(userId: string): Promise<NotificationPreferences>;
export declare function shouldSendPush(userId: string, type: NotificationType): Promise<boolean>;
export declare function shouldSendEmail(userId: string, type: NotificationType): Promise<boolean>;
export declare function getUserEmail(userId: string): Promise<string | null>;
export declare function getUserDisplayName(userId: string): Promise<string>;
export declare function getAdminUserIds(): Promise<string[]>;
