import { CartItem } from "@/types/store";
import { isPriceOnRequest, lineTotal } from "@/features/marketplace/price";
import { getMessage, DEFAULT_LOCALE } from "@/lib/i18n/messages";

const PRICE_ON_REQUEST = getMessage(DEFAULT_LOCALE, "marketplace.priceOnRequest");

export function generateWhatsAppMessage(
    storeName: string,
    items: CartItem[],
    buyerName: string,
): string {
    const formatCurrency = (value: number) =>
        new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(value);

    let message = `Olá! Sou *${buyerName}* e gostaria de fazer um pedido na *${storeName}*:\n\n`;
    message += `--- PEDIDO ---\n`;

    let total = 0;
    let anyOnRequest = false;
    for (const item of items) {
        // An item whose value is still to be agreed is listed as such and left
        // out of the sum — counting it as zero would send the seller a total
        // that is simply wrong.
        if (isPriceOnRequest(item.product)) {
            anyOnRequest = true;
            message += `${item.quantity}x ${item.product.title} - ${PRICE_ON_REQUEST}\n`;
            continue;
        }
        const subtotal = lineTotal(item.product, item.quantity);
        total += subtotal;
        message += `${item.quantity}x ${item.product.title} - ${formatCurrency(item.product.price)}`;
        if (item.quantity > 1) {
            message += ` (subtotal: ${formatCurrency(subtotal)})`;
        }
        message += `\n`;
    }

    message += `\n*TOTAL: ${formatCurrency(total)}*\n`;
    if (anyOnRequest) {
        message += `(sem os itens "${PRICE_ON_REQUEST}", cujo valor combinamos por aqui)\n`;
    }
    message += `\n--- Enviado via Rede Pró-Família ---`;

    return message;
}
