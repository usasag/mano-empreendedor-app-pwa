"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product, CartItem, CartByStore } from "@/types/store";

interface CartState {
    items: CartItem[];
    addItem: (product: Product, quantity?: number) => void;
    removeItem: (productId: string) => void;
    updateQuantity: (productId: string, quantity: number) => void;
    clearCart: () => void;
    clearStoreItems: (storeId: string) => void;
    getItemCount: () => number;
    getTotalPrice: () => number;
    getCartByStore: () => CartByStore[];
    getStoreTotal: (storeId: string) => number;
}

const MAX_ITEM_QUANTITY = 99;

export const useCartStore = create<CartState>()(
    persist(
        (set, get) => ({
            items: [],

            addItem: (product: Product, quantity = 1) => {
                set((state) => {
                    const existing = state.items.find(
                        (item) => item.product.id === product.id
                    );
                    if (existing) {
                        return {
                            items: state.items.map((item) =>
                                item.product.id === product.id
                                    ? { ...item, quantity: Math.min(item.quantity + quantity, MAX_ITEM_QUANTITY) }
                                    : item
                            ),
                        };
                    }
                    return { items: [...state.items, { product, quantity: Math.min(quantity, MAX_ITEM_QUANTITY) }] };
                });
            },

            removeItem: (productId: string) => {
                set((state) => ({
                    items: state.items.filter((item) => item.product.id !== productId),
                }));
            },

            updateQuantity: (productId: string, quantity: number) => {
                if (quantity <= 0) {
                    get().removeItem(productId);
                    return;
                }
                const clampedQuantity = Math.min(quantity, MAX_ITEM_QUANTITY);
                set((state) => ({
                    items: state.items.map((item) =>
                        item.product.id === productId
                            ? { ...item, quantity: clampedQuantity }
                            : item
                    ),
                }));
            },

            clearCart: () => set({ items: [] }),

            clearStoreItems: (storeId: string) => {
                set((state) => ({
                    items: state.items.filter((item) => item.product.storeId !== storeId),
                }));
            },

            getItemCount: () => {
                return get().items.reduce((total, item) => total + item.quantity, 0);
            },

            getTotalPrice: () => {
                return get().items.reduce(
                    (total, item) => total + item.product.price * item.quantity,
                    0
                );
            },

            getCartByStore: () => {
                const items = get().items;
                const storeMap = new Map<string, CartByStore>();

                for (const item of items) {
                    const storeId = item.product.storeId;
                    if (!storeMap.has(storeId)) {
                        storeMap.set(storeId, {
                            storeId,
                            storeName: item.product.storeName,
                            whatsappPhone: "",
                            items: [],
                        });
                    }
                    storeMap.get(storeId)!.items.push(item);
                }

                return Array.from(storeMap.values());
            },

            getStoreTotal: (storeId: string) => {
                return get()
                    .items.filter((item) => item.product.storeId === storeId)
                    .reduce((total, item) => total + item.product.price * item.quantity, 0);
            },
        }),
        {
            name: "casa-uniao-cart",
        }
    )
);

// --- WhatsApp Message Generator ---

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
    message += `\n--- Enviado via Casa da Uniao ---`;

    return message;
}

export function openWhatsApp(phone: string, message: string): void {
    const cleanPhone = phone.replace(/\D/g, "");
    const fullPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${fullPhone}?text=${encodedMessage}`;
    window.open(url, "_blank");
}
