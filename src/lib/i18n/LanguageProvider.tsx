"use client";

import { createContext, useContext, useEffect, useMemo, useSyncExternalStore } from "react";
import { doc, serverTimestamp, updateDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { useAuthStore } from "@/features/auth/store";
import { AppLocale, DEFAULT_LOCALE, getMessage, interpolateMessage, normalizeLocale } from "./messages";

const STORAGE_KEY = "app.locale";

// ---------------------------------------------------------------------------
// Same-window and cross-window storage synchronization
// ---------------------------------------------------------------------------

const listeners = new Set<() => void>();

function subscribe(callback: () => void) {
    listeners.add(callback);
    // Listen for storage events from other windows/tabs
    window.addEventListener("storage", callback);
    return () => {
        listeners.delete(callback);
        window.removeEventListener("storage", callback);
    };
}

function notifySubscribers() {
    listeners.forEach((callback) => callback());
}

/** Returns the locale stored in localStorage, or DEFAULT_LOCALE if absent. */
function getLocalStorageLocale(): AppLocale {
    try {
        if (typeof window === "undefined") return DEFAULT_LOCALE;
        return normalizeLocale(window.localStorage.getItem(STORAGE_KEY));
    } catch {
        return DEFAULT_LOCALE;
    }
}

/**
 * Hydration-safe hook that reads the locale from localStorage.
 * - Server snapshot → DEFAULT_LOCALE (avoids mismatch with the SSR HTML).
 * - Client snapshot → real value from localStorage.
 */
function useStoredLocale(): AppLocale {
    return useSyncExternalStore(
        subscribe,
        getLocalStorageLocale,
        () => DEFAULT_LOCALE // server snapshot
    );
}

// ---------------------------------------------------------------------------
// Context
// ---------------------------------------------------------------------------

interface LanguageContextValue {
    locale: AppLocale;
    setLocale: (locale: AppLocale) => Promise<void>;
    t: (key: string, values?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

// ---------------------------------------------------------------------------
// Provider
// ---------------------------------------------------------------------------

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const profile = useAuthStore((state) => state.profile);
    const storedLocale = useStoredLocale();

    // Profile preference wins over localStorage; localStorage wins over default.
    const locale = normalizeLocale(profile?.languagePreference ?? storedLocale);

    // Sync html[lang] attribute whenever locale changes
    useEffect(() => {
        if (typeof document !== "undefined") {
            document.documentElement.lang = locale;
        }
    }, [locale]);

    const value = useMemo<LanguageContextValue>(
        () => ({
            locale,
            setLocale: async (nextLocale: AppLocale) => {
                // Persist to localStorage and trigger the useSyncExternalStore subscribers.
                try {
                    window.localStorage.setItem(STORAGE_KEY, nextLocale);
                    notifySubscribers();
                } catch {
                    // localStorage may be unavailable in some environments.
                }

                // Also update html[lang] immediately for accessibility.
                if (typeof document !== "undefined") {
                    document.documentElement.lang = nextLocale;
                }

                const user = useAuthStore.getState().user;
                if (!user) return;

                try {
                    await updateDoc(doc(db, "users", user.uid), {
                        languagePreference: nextLocale,
                        updatedAt: serverTimestamp(),
                    });

                    useAuthStore.setState((state) => ({
                        profile: state.profile
                            ? { ...state.profile, languagePreference: nextLocale }
                            : state.profile,
                    }));
                } catch (error) {
                    console.warn("[i18n] Failed to persist language preference", error);
                }
            },
            t: (key: string, values?: Record<string, string | number>) =>
                interpolateMessage(getMessage(locale, key), values),
        }),
        [locale]
    );

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

// ---------------------------------------------------------------------------
// Hook
// ---------------------------------------------------------------------------

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error("useLanguage must be used inside LanguageProvider");
    }
    return context;
}
