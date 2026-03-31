"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { usePurchasesStore, getPendingProductInfo, clearPendingProductInfo } from "../store";
import { PurchasePrompt } from "./PurchasePrompt";

function useHydrated() {
    return useSyncExternalStore(() => () => {}, () => true, () => false);
}

export function PurchaseTracker() {
    const hydrated = useHydrated();
    const { hasPromptedForCurrentProduct, markPrompted } = usePurchasesStore();
    const [showPrompt, setShowPrompt] = useState(false);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    useEffect(() => {
        if (!mounted || !hydrated) return;

        // Check if user just returned to the app (via visibility change)
        const handleVisibilityChange = () => {
            if (document.visibilityState === "visible") {
                const pendingInfo = getPendingProductInfo();
                if (pendingInfo && !hasPromptedForCurrentProduct) {
                    // Small delay to ensure the page has loaded
                    setTimeout(() => {
                        setShowPrompt(true);
                    }, 500);
                }
            }
        };

        document.addEventListener("visibilitychange", handleVisibilityChange);
        
        // Initial check on mount
        const pendingInfo = getPendingProductInfo();
        if (pendingInfo && !hasPromptedForCurrentProduct) {
            setTimeout(() => {
                setShowPrompt(true);
            }, 1000);
        }

        return () => document.removeEventListener("visibilitychange", handleVisibilityChange);
    }, [mounted, hydrated, hasPromptedForCurrentProduct]);

    const handleComplete = () => {
        setShowPrompt(false);
    };

    const handleAddAnother = () => {
        // Keep the prompt open for adding more items
    };

    if (!mounted || !showPrompt) return null;

    return (
        <PurchasePrompt
            onComplete={handleComplete}
            onAddAnother={handleAddAnother}
        />
    );
}
