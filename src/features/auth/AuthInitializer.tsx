"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/store";

const PUBLIC_PAGES = [
    "/",
    "/login",
    "/register",
    "/recovery",
    "/complete-profile",
    "/termos",
    "/privacidade",
    "/faq",
];

export function AuthInitializer({ children }: { children: React.ReactNode }) {
    const initialize = useAuthStore((s) => s.initialize);
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const loading = useAuthStore((s) => s.loading);
    const initialized = useAuthStore((s) => s.initialized);
    const initialized_ref = useRef(false);
    const pathname = usePathname();
    const router = useRouter();

    const redirectToLoginWithNext = () => {
        const currentPath = typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : pathname;
        const safeNext = currentPath.startsWith("/") ? currentPath : "/";
        router.replace(`/login?next=${encodeURIComponent(safeNext)}`);
    };

    useEffect(() => {
        if (!initialized_ref.current) {
            initialized_ref.current = true;
            const unsubscribe = initialize();
            return unsubscribe;
        }
    }, [initialize]);

    useEffect(() => {
        if (!initialized || loading) return;

        const isPublicPage = PUBLIC_PAGES.some((p) => pathname === p || (p !== "/" && pathname.startsWith(p)));

        if (user && profile && !profile.profileComplete && !pathname.startsWith("/complete-profile")) {
            router.replace("/complete-profile");
            return;
        }

        if (!user && !isPublicPage) {
            redirectToLoginWithNext();
        }
    }, [initialized, loading, user, profile, pathname, router]);

    return <>{children}</>;
}
