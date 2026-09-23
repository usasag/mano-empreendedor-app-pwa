"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { usePurchasesStore, getPendingProductInfo } from "../store";
import { PurchasePrompt } from "./PurchasePrompt";

function useHydrated() {
    return useSyncExternalStore(() => () => {}, () => true, () => false);
}

export function PurchaseTracker() {
    // useHydrated already reports "we are on the client now" without a render
    // pass of its own; a separate `mounted` state set from an effect said the
    // same thing one cascading render later.
    const hydrated = useHydrated();
    const { hasPromptedForCurrentProduct } = usePurchasesStore();
    const [showPrompt, setShowPrompt] = useState(false);
    const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

    useEffect(() => {
        if (!hydrated) return;

        const promptAfter = (delayMs: number) => {
            timers.current.push(setTimeout(() => setShowPrompt(true), delayMs));
        };

        // Check if user just returned to the app (via visibility change)
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                const pendingInfo = getPendingProductInfo();
                if (pendingInfo && !hasPromptedForCurrentProduct) {
                    // Small delay to ensure the page has loaded
                    promptAfter(500);
                }
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);

        // Initial check on mount
        const pendingInfo = getPendingProductInfo();
        if (pendingInfo && !hasPromptedForCurrentProduct) {
            promptAfter(1000);
        }

        return () => {
            document.removeEventListener("visibilitychange", handleVisibilityChange);
            // Without this a pending timer fires after unmount and reopens the
            // prompt on whatever page the user navigated to.
            timers.current.forEach(clearTimeout);
            timers.current = [];
        };
    }, [hydrated, hasPromptedForCurrentProduct]);

    const handleComplete = () => {
        setShowPrompt(false);
    };

    const handleAddAnother = () => {
        // Keep the prompt open for adding more items
    };

    if (!hydrated || !showPrompt) return null;

    return (
        <PurchasePrompt
            onComplete={handleComplete}
            onAddAnother={handleAddAnother}
        />
    );
}
