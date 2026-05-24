"use client";

import { getToken, onMessage, getMessaging } from "firebase/messaging";
import { doc, updateDoc, arrayRemove, onSnapshot, query, collection, where, orderBy, limit, writeBatch, getDocs, getDoc } from "firebase/firestore";
import { db } from "./firebase";
import { createLogger } from "./logger";
import type { AppNotification } from "@/types/notification";

const log = createLogger("fcm");
const VAPID_KEY = process.env.NEXT_PUBLIC_FIREBASE_VAPID_KEY || "";
const MAX_FCM_TOKENS_PER_USER = 3;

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

        // Save token to user document (dedupe + limit + stale token cleanup for this device)
        const userRef = doc(db, "users", userId);
        const userSnap = await getDoc(userRef);
        const existingTokensRaw = userSnap.exists() ? userSnap.data()?.fcmTokens : [];
        const existingTokens = Array.isArray(existingTokensRaw)
            ? existingTokensRaw.filter((t): t is string => typeof t === "string" && t.length > 0)
            : [];

        const previousToken = typeof window !== "undefined"
            ? window.localStorage.getItem(tokenStorageKey(userId))
            : null;

        // Deduplicate: remove the current token if already present, remove the
        // previous token from this device (it's been rotated), then deduplicate
        // the entire array to eliminate any other duplicates that may have crept in.
        const uniqueExisting = Array.from(new Set(
            existingTokens.filter((t) => t !== token && t !== previousToken)
        ));

        // Put current token first, cap at MAX_FCM_TOKENS_PER_USER
        const normalized = [token, ...uniqueExisting].slice(0, MAX_FCM_TOKENS_PER_USER);

        if (userSnap.exists()) {
            await updateDoc(userRef, {
                fcmTokens: normalized,
            });
        }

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
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, {
            fcmTokens: arrayRemove(token),
        });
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

// --- In-app notifications (Firestore real-time) ---

/**
 * Subscribe to unread notifications count for a user.
 * Returns an unsubscribe function.
 */
export function subscribeToUnreadCount(
    userId: string,
    callback: (count: number) => void
): () => void {
    const q = query(
        collection(db, "notifications"),
        where("userId", "==", userId),
        where("read", "==", false),
        limit(100)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        callback(snapshot.size);
    }, (error) => {
        log.error("Failed to subscribe to unread count:", error);
    });

    return unsubscribe;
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
    const q = query(
        collection(db, "notifications"),
        where("userId", "==", userId),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
        const notifications: AppNotification[] = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                id: doc.id,
                userId: data.userId,
                type: data.type,
                title: data.title,
                message: data.message,
                read: data.read,
                link: data.link,
                metadata: data.metadata,
                createdAt: data.createdAt?.toDate?.() || new Date(),
                readAt: data.readAt?.toDate?.(),
            };
        });
        callback(notifications);
    }, (error) => {
        log.error("Failed to subscribe to notifications:", error);
    });

    return unsubscribe;
}

/**
 * Mark a single notification as read.
 */
export async function markNotificationAsRead(notificationId: string): Promise<void> {
    try {
        const ref = doc(db, "notifications", notificationId);
        await updateDoc(ref, {
            read: true,
            readAt: new Date(),
        });
    } catch (error) {
        log.error("Failed to mark notification as read:", error);
    }
}

/**
 * Mark all unread notifications as read for a user.
 */
export async function markAllAsRead(userId: string): Promise<void> {
    try {
        const q = query(
            collection(db, "notifications"),
            where("userId", "==", userId),
            where("read", "==", false)
        );
        const snapshot = await getDocs(q);

        const batch = writeBatch(db);
        snapshot.docs.forEach((docSnap) => {
            batch.update(docSnap.ref, { read: true, readAt: new Date() });
        });
        await batch.commit();
    } catch (error) {
        log.error("Failed to mark all as read:", error);
    }
}
