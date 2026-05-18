"use client";

import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useAuthStore } from "@/features/auth/store";
import { AppLocale, DEFAULT_LOCALE, getMessage, interpolateMessage, normalizeLocale } from "./messages";

const STORAGE_KEY = "app.locale";

interface LanguageContextValue {
    locale: AppLocale;
    setLocale: (locale: AppLocale) => void;
    t: (key: string, values?: Record<string, string | number>) => string;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
    const profile = useAuthStore((state) => state.profile);
    const [manualLocale, setManualLocale] = useState<AppLocale>(() => {
        if (typeof window === "undefined") return DEFAULT_LOCALE;
        return normalizeLocale(window.localStorage.getItem(STORAGE_KEY));
    });

    const locale = normalizeLocale(profile?.languagePreference || manualLocale);

    useEffect(() => {
        if (typeof window === "undefined") return;
        window.localStorage.setItem(STORAGE_KEY, locale);
        document.documentElement.lang = locale;
    }, [locale]);

    const value = useMemo<LanguageContextValue>(
        () => ({
            locale,
            setLocale: (nextLocale: AppLocale) => {
                setManualLocale(nextLocale);
            },
            t: (key: string, values?: Record<string, string | number>) =>
                interpolateMessage(getMessage(locale, key), values),
        }),
        [locale]
    );

    return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
    const context = useContext(LanguageContext);
    if (!context) {
        throw new Error("useLanguage must be used inside LanguageProvider");
    }
    return context;
}
