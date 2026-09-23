import { AppLocale, MessageCatalog } from "../types";
import { commonMessages } from "./common";
import { eventsMessages } from "./events";
import { completeProfileMessages } from "./complete-profile";
import { homeMessages } from "./home";
import { landingMessages } from "./landing";
import { legalPagesMessages } from "./legal-pages";
import { loginMessages } from "./login";
import { navigationMessages } from "./navigation";
import { productMessages } from "./product";
import { profileMessages } from "./profile";
import { profilePageMessages } from "./profile-page";
import { registerMessages } from "./register";
import { learnMessages } from "./learn";
import { resourcesMessages } from "./resources";
import { mentorshipMessages } from "./mentorship";
import { ticketsMessages } from "./tickets";
import { cartMessages } from "./cart";
import { notificationsMessages } from "./notifications";
import { marketplaceMessages } from "./marketplace";
import { desapegaMessages } from "./desapega";
import { adminMessages } from "./admin";
import { metricsMessages } from "./metrics";
import { imagesMessages } from "./images";

export type { AppLocale } from "../types";

export const DEFAULT_LOCALE: AppLocale = "pt-BR";

export const SUPPORTED_LOCALES: AppLocale[] = ["pt-BR", "en-US"];

export const messages: Record<AppLocale, MessageCatalog> = {
    "pt-BR": {
        common: commonMessages["pt-BR"],
        register: registerMessages["pt-BR"],
        completeProfile: completeProfileMessages["pt-BR"],
        login: loginMessages["pt-BR"],
        profile: profileMessages["pt-BR"],
        profilePage: profilePageMessages["pt-BR"],
        navigation: navigationMessages["pt-BR"],
        home: homeMessages["pt-BR"],
        landing: landingMessages["pt-BR"],
        events: eventsMessages["pt-BR"],
        product: productMessages["pt-BR"],
        legalPages: legalPagesMessages["pt-BR"],
        learn: learnMessages["pt-BR"],
        resources: resourcesMessages["pt-BR"],
        mentorship: mentorshipMessages["pt-BR"],
        tickets: ticketsMessages["pt-BR"],
        cart: cartMessages["pt-BR"],
        notifications: notificationsMessages["pt-BR"],
        marketplace: marketplaceMessages["pt-BR"],
        desapega: desapegaMessages["pt-BR"],
        admin: adminMessages["pt-BR"],
        metrics: metricsMessages["pt-BR"],
        images: imagesMessages["pt-BR"],
    },
    "en-US": {
        common: commonMessages["en-US"],
        register: registerMessages["en-US"],
        completeProfile: completeProfileMessages["en-US"],
        login: loginMessages["en-US"],
        profile: profileMessages["en-US"],
        profilePage: profilePageMessages["en-US"],
        navigation: navigationMessages["en-US"],
        home: homeMessages["en-US"],
        landing: landingMessages["en-US"],
        events: eventsMessages["en-US"],
        product: productMessages["en-US"],
        legalPages: legalPagesMessages["en-US"],
        learn: learnMessages["en-US"],
        resources: resourcesMessages["en-US"],
        mentorship: mentorshipMessages["en-US"],
        tickets: ticketsMessages["en-US"],
        cart: cartMessages["en-US"],
        notifications: notificationsMessages["en-US"],
        marketplace: marketplaceMessages["en-US"],
        desapega: desapegaMessages["en-US"],
        admin: adminMessages["en-US"],
        metrics: metricsMessages["en-US"],
        images: imagesMessages["en-US"],
    },
};

export function normalizeLocale(value?: string | null): AppLocale {
    if (value === "en-US") return "en-US";
    return DEFAULT_LOCALE;
}

function reportMissingKey(locale: AppLocale, key: string): string {
    if (process.env.NODE_ENV !== "production") {
        // Surface missing translations in dev instead of silently rendering the
        // raw key path in the UI.
        console.warn(`[i18n] Missing message for "${key}" (${locale})`);
    }
    return key;
}

export function getMessage(locale: AppLocale, key: string): string {
    const keys = key.split(".");
    let current: string | MessageCatalog | undefined = messages[locale];

    for (const part of keys) {
        if (!current || typeof current === "string") return reportMissingKey(locale, key);
        current = current[part];
    }

    return typeof current === "string" ? current : reportMissingKey(locale, key);
}

export function interpolateMessage(template: string, values?: Record<string, string | number>): string {
    if (!values) return template;
    return Object.entries(values).reduce((result, [key, value]) => {
        return result.replaceAll(`{${key}}`, String(value));
    }, template);
}
