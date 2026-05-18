import { NotificationPayload } from "./types";
interface SendPushResult {
    success: number;
    failure: number;
    invalidTokens: string[];
}
export declare function sendPushNotification(userId: string, payload: NotificationPayload): Promise<SendPushResult>;
export {};
