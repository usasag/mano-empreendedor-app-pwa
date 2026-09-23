"use client";

import { getToken, onMessage, getMessaging } from "firebase/messaging";
import { createLogger } from "./logger";
import { addFcmToken, removeFcmToken } from "@/features/users/services";
import {
    listNotifications,
    getUnreadCount,
    markNotificationRead,
    markAllNotificationsRead,
} from "@/features/notifications/services";
import type { AppNotification } from "@/types/notification";

const log = createLogger("fcm");
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "";
const MAX_FCM_TOKENS_PER_USER = 3;
// Notifications live in MongoDB now, which has no client-side realtime channel,
// so the former Firestore onSnapshot subscriptions became polling. Push (FCM)
// still delivers instantly; this only governs how fast the badge/list catch up.
const POLL_INTERVAL_MS = 30_000;

function tokenStorageKey(userId: string): string {
    return `fcm_current_token:${userId}`;
}

let messagingInstance: ReturnType<typeof getMessaging> | null = null;

function getMessagingInstance() {
    if (typeof window === "undefined") return null;
    if (!("Notification" in window)) return null;
    try {
        if (!messagingInstance) {
            messagingInstance = getMessaging();
        }
        return messagingInstance;
    } catch {
        log.warn("Firebase Messaging not available in this context");
        return null;
    }
}

/**
 * Request notification permission and register FCM token.
 * Returns the token if successful, null otherwise.
 */
export async function requestNotificationPermission(userId: string): Promise<string | null> {
    const messaging = getMessagingInstance();
    if (!messaging) return null;

    try {
        const permission = await Notification.requestPermission();
        if (permission !== "granted") {
            log.info("Notification permission denied");
            return null;
        }

        const token = await getToken(messaging, { vapidKey: VAPID_KEY });
        if (!token) {
            log.warn("No FCM token returned");
            return null;
        }

        // Save token to the user profile (server-side dedupe + cap).
        await addFcmToken(userId, token, MAX_FCM_TOKENS_PER_USER);

        if (typeof window !== "undefined") {
            window.localStorage.setItem(tokenStorageKey(userId), token);
        }

        log.info("FCM token registered");
        return token;
    } catch (error) {
        log.error("Failed to register FCM token:", error);
        return null;
    }
}

/**
 * Remove an FCM token from the user document (e.g., on logout).
 */
export async function removeFCMToken(userId: string, token: string): Promise<void> {
    try {
        await removeFcmToken(userId, token);
        if (typeof window !== "undefined") {
            window.localStorage.removeItem(tokenStorageKey(userId));
        }
    } catch (error) {
        log.error("Failed to remove FCM token:", error);
    }
}

/**
 * Listen for foreground push notifications.
 * Returns an unsubscribe function.
 */
export function onForegroundMessage(
    callback: (payload: { title: string; body: string; data?: Record<string, string> }) => void
): () => void {
    const messaging = getMessagingInstance();
    if (!messaging) return () => {};

    const unsubscribe = onMessage(messaging, (payload) => {
        callback({
            title: payload.notification?.title || "Nova notificação",
            body: payload.notification?.body || "",
            data: payload.data,
        });
    });

    return unsubscribe;
}

// --- In-app notifications (MongoDB, polled) ---

/**
 * Poll `fetcher` immediately and then every POLL_INTERVAL_MS.
 * Returns an unsubscribe function, matching the previous onSnapshot contract.
 */
function poll(fetcher: () => Promise<void>, label: string): () => void {
    let cancelled = false;

    const run = async () => {
        if (cancelled) return;
        try {
            await fetcher();
        } catch (error) {
            log.error(`Failed to poll ${label}:`, error);
        }
    };

    void run();
    const timer = setInterval(run, POLL_INTERVAL_MS);

    return () => {
        cancelled = true;
        clearInterval(timer);
    };
}

/**
 * Subscribe to unread notifications count for a user.
 * Returns an unsubscribe function.
 */
export function subscribeToUnreadCount(
    userId: string,
    callback: (count: number) => void
): () => void {
    return poll(async () => {
        callback(await getUnreadCount(userId));
    }, "unread count");
}

/**
 * Subscribe to recent notifications for a user.
 * Returns an unsubscribe function.
 */
export function subscribeToNotifications(
    userId: string,
    limitCount: number,
    callback: (notifications: AppNotification[]) => void
): () => void {
    return poll(async () => {
        callback(await listNotifications(userId, limitCount));
    }, "notifications");
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
    try {
        await markNotificationRead(notificationId);
    } catch (error) {
        log.error("Failed to mark notification as read:", error);
    }
}

/**
 * Mark all unread notifications as read for a user.
 */
export async function markAllAsRead(userId: string): Promise<void> {
    try {
        await markAllNotificationsRead(userId);
    } catch (error) {
        log.error("Failed to mark all as read:", error);
    }
}
