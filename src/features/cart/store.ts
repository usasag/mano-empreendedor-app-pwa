"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import { Product, CartItem, CartByStore } from "@/types/store";
import { Course } from "@/types/course";
import { lineTotal } from "@/features/marketplace/price";

export interface CartCourseItem {
    courseId: string;
    title: string;
    price: number;
    providerName: string;
    providerWhatsApp?: string;
}

interface CartState {
    items: CartItem[];
    courseItems: CartCourseItem[];
    addItem: (product: Product, quantity?: number) => void;
    addCourseItem: (course: Course) => void;
    removeItem: (productId: string) => void;
    removeCourseItem: (courseId: string) => void;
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
            courseItems: [],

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

            addCourseItem: (course: Course) => {
                if (course.isFree) return;
                set((state) => {
                    const exists = state.courseItems.some((item) => item.courseId === course.id);
                    if (exists) return state;
                    return {
                        courseItems: [
                            ...state.courseItems,
                            {
                                courseId: course.id,
                                title: course.title,
                                price: Number(course.price || 0),
                                providerName: course.owner.displayName,
                                providerWhatsApp: course.providerWhatsApp,
                            },
                        ],
                    };
                });
            },

            removeItem: (productId: string) => {
                set((state) => ({
                    items: state.items.filter((item) => item.product.id !== productId),
                }));
            },

            removeCourseItem: (courseId: string) => {
                set((state) => ({
                    courseItems: state.courseItems.filter((item) => item.courseId !== courseId),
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

            clearCart: () => set({ items: [], courseItems: [] }),

            clearStoreItems: (storeId: string) => {
                set((state) => ({
                    items: state.items.filter((item) => item.product.storeId !== storeId),
                }));
            },

            getItemCount: () => {
                return get().items.reduce((total, item) => total + item.quantity, 0) + get().courseItems.length;
            },

            getTotalPrice: () => {
                const productsTotal = get().items.reduce(
                    (total, item) => total + lineTotal(item.product, item.quantity),
                    0
                );
                const coursesTotal = get().courseItems.reduce((total, item) => total + item.price, 0);
                return productsTotal + coursesTotal;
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
                    .reduce((total, item) => total + lineTotal(item.product, item.quantity), 0);
            },
        }),
        {
            name: "casa-uniao-cart",
        }
    )
);

// --- WhatsApp Message Generator ---

export { generateWhatsAppMessage } from "./utils";

export function useCartCount(): number {
    const items = useCartStore((s) => s.items);
    const courseItems = useCartStore((s) => s.courseItems);
    return items.reduce((total, item) => total + item.quantity, 0) + courseItems.length;
}

export function openWhatsApp(phone: string, message: string): void {
    const cleanPhone = phone.replace(/\D/g, "");
    const fullPhone = cleanPhone.startsWith("55") ? cleanPhone : `55${cleanPhone}`;
    const encodedMessage = encodeURIComponent(message);
    const url = `https://wa.me/${fullPhone}?text=${encodedMessage}`;
    window.open(url, "_blank");
}
