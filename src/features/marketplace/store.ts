import { create } from "zustand";
import { Store, Product } from "@/types/store";
import {
    getStoreByOwner,
    listStoreProducts,
    listStores,
    listAllProducts,
} from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("marketplace.store");

interface MarketplaceState {
    // User's Store (Seller Mode)
    userStore: Store | null;
    userProducts: Product[];
    loadingUserStore: boolean;

    // Public Marketplace (Buyer Mode)
    marketStores: Store[];
    marketProducts: Product[];
    loadingMarket: boolean;

    // Filters
    regionFilter: string;
    categoryFilter: string;
    searchFilter: string;

    // Actions
    fetchUserStore: (userId: string) => Promise<void>;
    fetchMarketData: (filters?: { region?: string; category?: string; search?: string }) => Promise<void>;
    setRegionFilter: (region: string) => void;
    setCategoryFilter: (category: string) => void;
    setSearchFilter: (search: string) => void;
    resetUserStore: () => void;
}

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
    userStore: null,
    userProducts: [],
    loadingUserStore: false,

    marketStores: [],
    marketProducts: [],
    loadingMarket: false,

    regionFilter: "",
    categoryFilter: "",
    searchFilter: "",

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
            log.error("Error fetching user store:", error);
        } finally {
            set({ loadingUserStore: false });
        }
    },

    fetchMarketData: async (filters) => {
        set({ loadingMarket: true });
        try {
            const storeFilters = {
                region: filters?.region || get().regionFilter || undefined,
                category: filters?.category || get().categoryFilter || undefined,
            };
            const productFilters = {
                region: filters?.region || get().regionFilter || undefined,
                search: filters?.search || get().searchFilter || undefined,
            };

            const [stores, products] = await Promise.all([
                listStores(storeFilters, 20),
                listAllProducts(productFilters, 40),
            ]);
            set({ marketStores: stores, marketProducts: products });
        } catch (error) {
            log.error("Error fetching market data:", error);
        } finally {
            set({ loadingMarket: false });
        }
    },

    setRegionFilter: (region: string) => set({ regionFilter: region }),
    setCategoryFilter: (category: string) => set({ categoryFilter: category }),
    setSearchFilter: (search: string) => set({ searchFilter: search }),

    resetUserStore: () => {
        set({ userStore: null, userProducts: [] });
    },
}));
