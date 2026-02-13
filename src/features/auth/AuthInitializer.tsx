"use client";

import { useEffect, useRef } from "react";
import { useAuthStore } from "@/features/auth/store";

export function AuthInitializer({ children }: { children: React.ReactNode }) {
    const initialize = useAuthStore((s) => s.initialize);
    const initialized = useRef(false);

    useEffect(() => {
        if (!initialized.current) {
            initialized.current = true;
            const unsubscribe = initialize();
            return unsubscribe;
        }
    }, [initialize]);

    return <>{children}</>;
}
