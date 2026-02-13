import { create } from "zustand";
import { Store, Product } from "@/types/store";
import {
    getStoreByOwner,
    listStoreProducts,
    listStores,
    listAllProducts,
} from "./services";

interface MarketplaceState {
    // User's Store (Seller Mode)
    userStore: Store | null;
    userProducts: Product[];
    loadingUserStore: boolean;

    // Public Marketplace (Buyer Mode)
    marketStores: Store[];
    marketProducts: Product[];
    loadingMarket: boolean;

    // Actions
    fetchUserStore: (userId: string) => Promise<void>;
    fetchMarketData: () => Promise<void>;
    resetUserStore: () => void;
}

export const useMarketplaceStore = create<MarketplaceState>((set) => ({
    userStore: null,
    userProducts: [],
    loadingUserStore: false,

    marketStores: [],
    marketProducts: [],
    loadingMarket: false,

    fetchUserStore: async (userId: string) => {
        set({ loadingUserStore: true });
        try {
            const store = await getStoreByOwner(userId);
            let products: Product[] = [];
            if (store) {
                products = await listStoreProducts(store.id);
            }
            set({ userStore: store, userProducts: products });
        } catch (error) {
            console.error("Error fetching user store:", error);
        } finally {
            set({ loadingUserStore: false });
        }
    },

    fetchMarketData: async () => {
        set({ loadingMarket: true });
        try {
            const [stores, products] = await Promise.all([
                listStores(20),
                listAllProducts(20),
            ]);
            set({ marketStores: stores, marketProducts: products });
        } catch (error) {
            console.error("Error fetching market data:", error);
        } finally {
            set({ loadingMarket: false });
        }
    },

    resetUserStore: () => {
        set({ userStore: null, userProducts: [] });
    },
}));
