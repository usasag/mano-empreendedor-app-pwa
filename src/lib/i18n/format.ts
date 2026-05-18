import type { AppLocale } from "./messages";

export function formatCurrencyBRL(value: number, locale: AppLocale): string {
    return new Intl.NumberFormat(locale, {
        style: "currency",
        currency: "BRL",
    }).format(value);
}

export function formatDateShort(date: Date | string | number, locale: AppLocale): string {
    return new Date(date).toLocaleDateString(locale);
}
