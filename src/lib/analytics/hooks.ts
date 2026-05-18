"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { analyticsTracker } from "@/lib/analytics/tracker";
import { startPresenceTracking } from "@/lib/analytics/presence";
import { useAuthStore } from "@/features/auth/store";
import type { AppPageCategory } from "@/lib/analytics/events";

function resolvePageCategory(pathname: string): AppPageCategory {
    if (pathname === "/") return "home";
    if (pathname.startsWith("/marketplace") || pathname.startsWith("/my-store") || pathname.startsWith("/cart")) return "marketplace";
    if (pathname.startsWith("/learn") || pathname.startsWith("/my-courses")) return "learn";
    if (pathname.startsWith("/mentorship")) return "mentorship";
    if (pathname.startsWith("/events")) return "events";
    if (pathname.startsWith("/resources")) return "resources";
    if (pathname.startsWith("/desapega")) return "desapega";
    if (pathname.startsWith("/login") || pathname.startsWith("/register") || pathname.startsWith("/complete-profile")) return "auth";
    if (pathname.startsWith("/profile")) return "profile";
    if (pathname.startsWith("/admin")) return "admin";
    return "other";
}

export function usePageTracking() {
    const pathname = usePathname();
    const profile = useAuthStore((s) => s.profile);

    useEffect(() => {
        if (!pathname) return;
        void analyticsTracker.pageView(pathname, {
            userId: profile?.uid,
            userEmail: profile?.email,
            userRole: profile?.role,
            region: profile?.region,
        });

        void analyticsTracker.pageCategoryView(pathname, resolvePageCategory(pathname), {
            userId: profile?.uid,
            userEmail: profile?.email,
            userRole: profile?.role,
            region: profile?.region,
        });
    }, [pathname, profile?.uid, profile?.email, profile?.role, profile?.region]);

    useEffect(() => {
        if (!pathname || typeof window === "undefined") return;

        const params = new URLSearchParams(window.location.search);
        const source = params.get("utm_source");
        const medium = params.get("utm_medium") || undefined;
        const campaign = params.get("utm_campaign") || undefined;

        if (source) {
            void analyticsTracker.marketingAttribution(
                pathname,
                source as "google" | "instagram" | "facebook" | "whatsapp" | "email" | "direct" | "other",
                medium,
                campaign,
                {
                    userId: profile?.uid,
                    userEmail: profile?.email,
                    userRole: profile?.role,
                    region: profile?.region,
                }
            );
        }
    }, [pathname, profile?.uid, profile?.email, profile?.role, profile?.region]);

    useEffect(() => {
        if (!pathname || typeof window === "undefined" || !window.performance) return;

        const nav = window.performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
        if (!nav) return;

        const ttfb = Math.max(0, nav.responseStart - nav.requestStart);
        const domReady = Math.max(0, nav.domContentLoadedEventEnd - nav.startTime);

        void analyticsTracker.performanceTiming("ttfb", Math.round(ttfb), pathname, {
            userId: profile?.uid,
            userEmail: profile?.email,
            userRole: profile?.role,
            region: profile?.region,
        });

        void analyticsTracker.performanceTiming("dom_ready", Math.round(domReady), pathname, {
            userId: profile?.uid,
            userEmail: profile?.email,
            userRole: profile?.role,
            region: profile?.region,
        });
    }, [pathname, profile?.uid, profile?.email, profile?.role, profile?.region]);
}

export function usePresenceTracking() {
    const pathname = usePathname();
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const initialized = useAuthStore((s) => s.initialized);

    useEffect(() => {
        const userId = profile?.uid || user?.uid;
        if (!pathname || !initialized || !userId) return;

        const stop = startPresenceTracking(
            {
                userId,
                userEmail: profile?.email || user?.email || undefined,
                userRole: profile?.role,
                region: profile?.region,
            },
            pathname
        );

        return stop;
    }, [initialized, pathname, user?.uid, user?.email, profile?.uid, profile?.email, profile?.role, profile?.region]);
}
