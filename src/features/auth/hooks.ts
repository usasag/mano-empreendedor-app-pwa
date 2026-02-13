"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAuthStore } from "./store";
import type { UserRole } from "@/types";

export function useAuth() {
    const store = useAuthStore();
    return store;
}

export function useRequireAuth(redirectTo = "/login") {
    const { user, loading, initialized } = useAuthStore();
    const router = useRouter();

    useEffect(() => {
        if (initialized && !loading && !user) {
            router.replace(redirectTo);
        }
    }, [user, loading, initialized, router, redirectTo]);

    return { user, loading, initialized };
}

export function useRequireRole(roles: UserRole[], redirectTo = "/") {
    const { user, profile, loading, initialized } = useAuthStore();
    const router = useRouter();

    useEffect(() => {
        if (initialized && !loading) {
            if (!user) {
                router.replace("/login");
            } else if (profile && !roles.includes(profile.role)) {
                router.replace(redirectTo);
            }
        }
    }, [user, profile, loading, initialized, router, roles, redirectTo]);

    return { user, profile, loading, initialized };
}
