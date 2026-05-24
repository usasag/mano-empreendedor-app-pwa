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

/**
 * Set or remove the __session cookie used by middleware for route protection.
 * This is a lightweight signal — not a cryptographic session. Real auth is
 * enforced by Firestore rules and API route token verification.
 */
function syncSessionCookie(hasUser: boolean) {
    if (typeof document === "undefined") return;

    if (hasUser) {
        // Set a session cookie (14 days). Omit Secure in dev so it works on localhost.
        const isSecure = window.location.protocol === "https:";
        document.cookie = `__session=1; path=/; max-age=1209600; SameSite=Lax${isSecure ? "; Secure" : ""}`;
    } else {
        // Remove the session cookie
        document.cookie = "__session=; path=/; max-age=0; SameSite=Lax";
    }
}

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

    // Sync session cookie with auth state for middleware route protection
    useEffect(() => {
        if (!initialized) return;
        syncSessionCookie(!!user);
    }, [initialized, user]);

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
