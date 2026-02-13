"use client";

import { useEffect, useRef } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/store";

const AUTH_PAGES = ["/login", "/register", "/recovery", "/complete-profile"];

export function AuthInitializer({ children }: { children: React.ReactNode }) {
    const initialize = useAuthStore((s) => s.initialize);
    const user = useAuthStore((s) => s.user);
    const profile = useAuthStore((s) => s.profile);
    const loading = useAuthStore((s) => s.loading);
    const initialized = useAuthStore((s) => s.initialized);
    const initialized_ref = useRef(false);
    const pathname = usePathname();
    const router = useRouter();

    useEffect(() => {
        if (!initialized_ref.current) {
            initialized_ref.current = true;
            const unsubscribe = initialize();
            return unsubscribe;
        }
    }, [initialize]);

    // Redirect logged-in users with incomplete profiles to /complete-profile
    useEffect(() => {
        if (!initialized || loading) return;

        const isAuthPage = AUTH_PAGES.some((p) => pathname.startsWith(p));

        if (user && profile && !profile.profileComplete && !isAuthPage) {
            router.replace("/complete-profile");
        }
    }, [initialized, loading, user, profile, pathname, router]);

    return <>{children}</>;
}
