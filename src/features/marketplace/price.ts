/**
 * How a product's or service's price is shown, in one place.
 *
 * Not every listing has a number. Architecture, reforms, consultancy and
 * similar services are quoted per job, so the seller marks the item as
 * "a combinar" and agrees the value with the buyer over WhatsApp. Such an item
 * still belongs in the catalogue and in the cart — it just must never be
 * printed as R$ 0,00, and must never be silently added into a total as if it
 * were free.
 *
 * Every surface that shows a price goes through here so they cannot disagree,
 * the same way the lesson video parser is shared by its player and its editor.
 */
import type { Product } from "@/types/store";
import { formatCurrencyBRL } from "@/lib/i18n/format";
import { getMessage, DEFAULT_LOCALE, type AppLocale } from "@/lib/i18n/messages";

/** The shape any priced listing has, so cart lines fit too. */
export type PricedItem = { price?: number; priceOnRequest?: boolean };

export function isPriceOnRequest(item: PricedItem | Product): boolean {
    return (item as PricedItem).priceOnRequest === true;
}

/** What to print wherever this item's price appears. */
export function formatProductPrice(
    item: PricedItem | Product,
    locale: AppLocale = DEFAULT_LOCALE
): string {
    if (isPriceOnRequest(item)) return getMessage(locale, "marketplace.priceOnRequest");
    return formatCurrencyBRL(Number(item.price) || 0, locale);
}

/**
 * What this line adds to a cart total: nothing, when the value is still to be
 * agreed. Adding zero would understate the order without saying so, which is
 * why `hasPriceOnRequest` exists to make the screen admit it.
 */
export function lineTotal(item: PricedItem | Product, quantity: number): number {
    return isPriceOnRequest(item) ? 0 : (Number(item.price) || 0) * quantity;
}

/** Whether any of these lines still needs a price agreed with the seller. */
export function hasPriceOnRequest(items: Array<{ product: PricedItem | Product }>): boolean {
    return items.some((item) => isPriceOnRequest(item.product));
}
