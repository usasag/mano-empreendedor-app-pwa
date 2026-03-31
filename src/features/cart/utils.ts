import { CartItem } from "@/types/store";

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
    for (const item of items) {
        const subtotal = item.product.price * item.quantity;
        total += subtotal;
        message += `${item.quantity}x ${item.product.title} - ${formatCurrency(item.product.price)}`;
        if (item.quantity > 1) {
            message += ` (subtotal: ${formatCurrency(subtotal)})`;
        }
        message += `\n`;
    }

    message += `\n*TOTAL: ${formatCurrency(total)}*\n`;
    message += `\n--- Enviado via Mercado Pro-família ---`;

    return message;
}
