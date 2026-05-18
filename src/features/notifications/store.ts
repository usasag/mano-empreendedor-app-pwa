"use client";

import { create } from "zustand";
import type { AppNotification, NotificationPreferences } from "@/types/notification";
import { createDefaultPreferences } from "@/types/notification";
import {
    subscribeToUnreadCount,
    subscribeToNotifications,
    markNotificationAsRead,
    markAllAsRead,
    requestNotificationPermission,
} from "@/lib/notifications";
import { doc, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";

interface NotificationState {
    unreadCount: number;
    notifications: AppNotification[];
    loading: boolean;
    pushSupported: boolean;
    pushToken: string | null;

    // Subscriptions
    _unreadUnsub: (() => void) | null;
    _listUnsub: (() => void) | null;

    // Actions
    subscribe: (userId: string) => void;
    unsubscribe: () => void;
    markAsRead: (notificationId: string) => Promise<void>;
    markAllRead: (userId: string) => Promise<void>;
    enablePush: (userId: string) => Promise<void>;
    updatePreferences: (userId: string, preferences: NotificationPreferences) => Promise<void>;
}

export const useNotificationStore = create<NotificationState>((set, get) => ({
    unreadCount: 0,
    notifications: [],
    loading: false,
    pushSupported: typeof window !== "undefined" && "Notification" in window,
    pushToken: null,
    _unreadUnsub: null,
    _listUnsub: null,

    subscribe: (userId: string) => {
        // Clean up previous subscriptions
        get().unsubscribe();

        const unreadUnsub = subscribeToUnreadCount(userId, (count) => {
            set({ unreadCount: count });
        });

        const listUnsub = subscribeToNotifications(userId, 20, (notifications) => {
            set({ notifications, loading: false });
        });

        set({
            _unreadUnsub: unreadUnsub,
            _listUnsub: listUnsub,
            loading: true,
        });
    },

    unsubscribe: () => {
        const { _unreadUnsub, _listUnsub } = get();
        if (_unreadUnsub) _unreadUnsub();
        if (_listUnsub) _listUnsub();
        set({ _unreadUnsub: null, _listUnsub: null });
    },

    markAsRead: async (notificationId: string) => {
        await markNotificationAsRead(notificationId);
    },

    markAllRead: async (userId: string) => {
        await markAllAsRead(userId);
    },

    enablePush: async (userId: string) => {
        const token = await requestNotificationPermission(userId);
        if (token) {
            set({ pushToken: token });
        }
    },

    updatePreferences: async (userId: string, preferences: NotificationPreferences) => {
        const userRef = doc(db, "users", userId);
        await updateDoc(userRef, {
            notificationPreferences: preferences,
        });
    },
}));
