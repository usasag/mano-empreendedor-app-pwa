"use client";

import { useEffect, useRef } from "react";
import { useAuthStore } from "@/features/auth/store";
import { useNotificationStore } from "@/features/notifications/store";
import { onForegroundMessage } from "@/lib/notifications";
import { toaster } from "@/components/ui/toaster";

export function NotificationInitializer() {
    const user = useAuthStore((s) => s.user);
    const initialized = useAuthStore((s) => s.initialized);
    const isLoggingOut = useAuthStore((s) => s.isLoggingOut);
    const subscribe = useNotificationStore((s) => s.subscribe);
    const unsubscribe = useNotificationStore((s) => s.unsubscribe);
    const enablePush = useNotificationStore((s) => s.enablePush);
    const unsubForeground = useRef<(() => void) | null>(null);
    const prevUid = useRef<string | null>(null);
    const isClient = typeof window !== "undefined";

    useEffect(() => {
        // Skip if we're in the process of logging out
        if (isLoggingOut) {
            return;
        }

        if (!isClient || !initialized || !user?.uid) {
            // Skip unsubscribe if logging out
            return;
        }

        // Skip if user hasn't changed (prevents duplicate initialization)
        if (prevUid.current === user.uid) {
            return;
        }
        prevUid.current = user.uid;

        // Longer delay to ensure auth token is fully established
        const timer = setTimeout(() => {
            try {
                subscribe(user.uid);
            } catch (error) {
                console.warn("Notification subscription error:", error);
            }
            
            // Only try push notifications if supported and permission not denied
            if (Notification.permission !== "denied") {
                try {
                    enablePush(user.uid);
                } catch (error) {
                    console.warn("Push enable error:", error);
                }
                
                try {
                    unsubForeground.current = onForegroundMessage((payload) => {
                        toaster.info({
                            title: payload.title,
                            description: payload.body,
                        });
                    });
                } catch (error) {
                    console.warn("Foreground message error:", error);
                }
            }
        }, 1500);

        return () => {
            clearTimeout(timer);
            unsubscribe();
            if (unsubForeground.current) {
                unsubForeground.current();
                unsubForeground.current = null;
            }
        };
    }, [initialized, user?.uid, isClient, isLoggingOut]);

    return null;
}
