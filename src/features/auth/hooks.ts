"use client";

import { useEffect } from "react";
import { usePathname, useRouter } from "next/navigation";
import { useAuthStore } from "./store";
import type { UserRole } from "@/types";

export function useAuth() {
    const store = useAuthStore();
    return store;
}

export function useRequireAuth(redirectTo = "/login") {
    const { user, profile, loading, initialized } = useAuthStore();
    const router = useRouter();
    const pathname = usePathname();

    const getLoginRedirect = () => {
        if (redirectTo !== "/login") return redirectTo;
        const currentPath = typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : pathname;
        const safeNext = currentPath.startsWith("/") ? currentPath : "/";
        return `/login?next=${encodeURIComponent(safeNext)}`;
    };

    useEffect(() => {
        if (initialized && !loading && !user) {
            router.replace(getLoginRedirect());
        }
    }, [user, loading, initialized, router, redirectTo, pathname]);

    // Redirect to complete-profile if profile is incomplete
    useEffect(() => {
        if (initialized && !loading && user && profile && !profile.profileComplete) {
            router.replace("/complete-profile");
        }
    }, [user, profile, loading, initialized, router]);

    return { user, profile, loading, initialized };
}

export function useRequireRole(roles: UserRole[], redirectTo = "/") {
    const { user, profile, loading, initialized } = useAuthStore();
    const router = useRouter();
    const pathname = usePathname();

    const getLoginRedirect = () => {
        const currentPath = typeof window !== "undefined"
            ? `${window.location.pathname}${window.location.search}`
            : pathname;
        const safeNext = currentPath.startsWith("/") ? currentPath : "/";
        return `/login?next=${encodeURIComponent(safeNext)}`;
    };

    useEffect(() => {
        if (initialized && !loading) {
            if (!user) {
                router.replace(getLoginRedirect());
            } else if (profile && !profile.profileComplete) {
                router.replace("/complete-profile");
            } else if (profile && !roles.includes(profile.role)) {
                router.replace(redirectTo);
            }
        }
    }, [user, profile, loading, initialized, router, roles, redirectTo, pathname]);

    return { user, profile, loading, initialized };
}
