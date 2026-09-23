import { create } from "zustand";
import type { Purchase } from "@/types/purchase";
import { createLogger } from "@/lib/logger";
import { getUserPurchases, getUserSales } from "./services";

const log = createLogger("purchases");

interface PurchasesState {
    purchases: Purchase[];
    sales: Purchase[];
    loading: boolean;
    error: boolean;
    hasPromptedForCurrentProduct: boolean;

    loadPurchases: (userId: string) => Promise<void>;
    loadSales: (userId: string) => Promise<void>;
    setPendingProduct: (productId: string, storeId: string, storeName: string, sellerId: string) => void;
    clearPendingProduct: () => void;
    markPrompted: () => void;
    resetPrompt: () => void;
}

export const usePurchasesStore = create<PurchasesState>((set) => ({
    purchases: [],
    sales: [],
    loading: false,
    error: false,
    hasPromptedForCurrentProduct: false,

    loadPurchases: async (userId: string) => {
        set({ loading: true, error: false });
        try {
            const purchases = await getUserPurchases(userId);
            set({ purchases, loading: false });
        } catch (error) {
            log.error("Failed to load purchases:", error);
            set({ loading: false, error: true });
        }
    },

    loadSales: async (userId: string) => {
        set({ loading: true, error: false });
        try {
            const sales = await getUserSales(userId);
            set({ sales, loading: false });
        } catch (error) {
            log.error("Failed to load sales:", error);
            set({ loading: false, error: true });
        }
    },

    setPendingProduct: (productId: string, storeId: string, storeName: string, sellerId: string) => {
        if (typeof window !== "undefined") {
            sessionStorage.setItem("pendingProductId", productId);
            sessionStorage.setItem("pendingStoreId", storeId);
            sessionStorage.setItem("pendingStoreName", storeName);
            sessionStorage.setItem("pendingSellerId", sellerId);
            sessionStorage.setItem("lastWhatsAppRedirect", Date.now().toString());
        }
    },

    clearPendingProduct: () => {
        if (typeof window !== "undefined") {
            sessionStorage.removeItem("pendingProductId");
            sessionStorage.removeItem("pendingStoreId");
            sessionStorage.removeItem("pendingStoreName");
            sessionStorage.removeItem("pendingSellerId");
        }
    },

    markPrompted: () => {
        set({ hasPromptedForCurrentProduct: true });
    },

    resetPrompt: () => {
        set({ hasPromptedForCurrentProduct: false });
    },
}));

export function getPendingProductInfo() {
    if (typeof window === "undefined") return null;

    const productId = sessionStorage.getItem("pendingProductId");
    const storeId = sessionStorage.getItem("pendingStoreId");
    const storeName = sessionStorage.getItem("pendingStoreName");
    const sellerId = sessionStorage.getItem("pendingSellerId");
    const lastRedirect = sessionStorage.getItem("lastWhatsAppRedirect");

    if (!productId || !storeId) return null;

    // Check if this was a recent redirect (within last 30 minutes)
    const thirtyMinutes = 30 * 60 * 1000;
    if (lastRedirect && Date.now() - parseInt(lastRedirect) > thirtyMinutes) {
        // Clear expired pending product
        sessionStorage.removeItem("pendingProductId");
        sessionStorage.removeItem("pendingStoreId");
        sessionStorage.removeItem("pendingStoreName");
        sessionStorage.removeItem("pendingSellerId");
        sessionStorage.removeItem("lastWhatsAppRedirect");
        return null;
    }

    return { productId, storeId, storeName: storeName || "", sellerId: sellerId || "" };
}

export function clearPendingProductInfo() {
    if (typeof window === "undefined") return;
    sessionStorage.removeItem("pendingProductId");
    sessionStorage.removeItem("pendingStoreId");
    sessionStorage.removeItem("pendingStoreName");
    sessionStorage.removeItem("pendingSellerId");
    sessionStorage.removeItem("lastWhatsAppRedirect");
}
