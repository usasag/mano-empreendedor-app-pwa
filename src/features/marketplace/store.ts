import { create } from "zustand";
import { Store, Product } from "@/types/store";
import {
    getStoresByOwner,
    listStoreProducts,
    listStores,
    listAllProducts,
} from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("marketplace.store");

interface MarketplaceState {
    // User's Stores (Seller Mode — multi-store)
    userStores: Store[];
    selectedStoreId: string | null;
    userProducts: Product[]; // products for the selected store only
    loadingUserStores: boolean;

    // Public Marketplace (Buyer Mode)
    marketStores: Store[];
    marketProducts: Product[];
    loadingMarket: boolean;

    // Filters
    regionFilter: string;
    categoryFilter: string;
    searchFilter: string;

    // Actions
    fetchUserStores: (userId: string) => Promise<void>;
    selectStore: (storeId: string) => Promise<void>;
    fetchMarketData: (filters?: { region?: string; category?: string; search?: string }) => Promise<void>;
    setRegionFilter: (region: string) => void;
    setCategoryFilter: (category: string) => void;
    setSearchFilter: (search: string) => void;
    resetUserStores: () => void;
}

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
    userStores: [],
    selectedStoreId: null,
    userProducts: [],
    loadingUserStores: false,

    marketStores: [],
    marketProducts: [],
    loadingMarket: false,

    regionFilter: "",
    categoryFilter: "",
    searchFilter: "",

    fetchUserStores: async (userId: string) => {
        set({ loadingUserStores: true });
        try {
            const stores = await getStoresByOwner(userId);
            const currentSelectedId = get().selectedStoreId;

            // Auto-select first store if nothing selected or selected store no longer exists
            const validSelection = currentSelectedId && stores.some((s) => s.id === currentSelectedId);
            const selectedId = validSelection ? currentSelectedId : (stores.length > 0 ? stores[0].id : null);

            let products: Product[] = [];
            if (selectedId) {
                products = await listStoreProducts(selectedId);
            }

            set({
                userStores: stores,
                selectedStoreId: selectedId,
                userProducts: products,
            });
        } catch (error) {
            log.error("Error fetching user stores:", error);
        } finally {
            set({ loadingUserStores: false });
        }
    },

    selectStore: async (storeId: string) => {
        const { userStores } = get();
        const store = userStores.find((s) => s.id === storeId);
        if (!store) return;

        set({ selectedStoreId: storeId, userProducts: [] });
        try {
            const products = await listStoreProducts(storeId);
            set({ userProducts: products });
        } catch (error) {
            log.error("Error loading products for store:", error);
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

    resetUserStores: () => {
        set({ userStores: [], selectedStoreId: null, userProducts: [] });
    },
}));
