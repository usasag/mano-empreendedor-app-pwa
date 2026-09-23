/**
 * How a bazar listing's price is shown and validated, in one place.
 *
 * A seller may leave the value open ("a negociar") and settle it with the
 * buyer over WhatsApp. Such a listing is stored with `price: 0`, so every
 * surface must go through here rather than printing R$ 0,00, which reads as
 * "free".
 */
import type { DesapegaItem } from "@/types";
import { formatCurrencyBRL } from "@/lib/i18n/format";
import { getMessage, DEFAULT_LOCALE, type AppLocale } from "@/lib/i18n/messages";

type PricedListing = Pick<DesapegaItem, "price" | "priceNegotiable">;

export function isPriceNegotiable(item: PricedListing): boolean {
    return item.priceNegotiable === true;
}

export function formatDesapegaPrice(item: PricedListing, locale: AppLocale = DEFAULT_LOCALE): string {
    if (isPriceNegotiable(item)) return getMessage(locale, "desapega.priceNegotiable");
    return formatCurrencyBRL(Number(item.price) || 0, locale);
}

/** A listing needs either a positive price or to be marked negotiable. */
export function hasValidPrice(item: PricedListing): boolean {
    if (isPriceNegotiable(item)) return item.price === 0;
    return Number.isFinite(item.price) && item.price > 0;
}

/** The "was R$ X new" discount, only when there is a real price to compare. */
export function discountPercent(item: Pick<DesapegaItem, "price" | "priceNegotiable" | "originalPrice">): number | null {
    if (isPriceNegotiable(item) || !item.originalPrice || item.originalPrice <= item.price) return null;
    return Math.round(((item.originalPrice - item.price) / item.originalPrice) * 100);
}
