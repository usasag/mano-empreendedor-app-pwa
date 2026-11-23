import { create } from "zustand";
import { Store, Product } from "@/types/store";
import {
    getStoresByOwner,
    listStoreProducts,
    listStores,
    listAllProducts,
    listStoreLocations,
    countStores,
    countProducts,
} from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("marketplace.store");

const STORES_PAGE_SIZE = 20;
const PRODUCTS_PAGE_SIZE = 40;

type MarketQuery = {
    storeFilters: Parameters<typeof listStores>[0];
    productFilters: Parameters<typeof listAllProducts>[0];
};

// Bumped by every fresh search, so a "ver mais" still in flight when the
// buyer changes a filter cannot append results from the old search.
let marketGeneration = 0;

function appendNew<T extends { id: string }>(current: T[], page: T[]): T[] {
    // A listing published between two pages shifts the offset by one, which
    // would repeat the last item of the previous page.
    const seen = new Set(current.map((item) => item.id));
    return [...current, ...page.filter((item) => !seen.has(item.id))];
}

/**
 * Which store the seller was last working on.
 *
 * A seller may own several stores, so "the store" is a choice, not a fact. It
 * is kept in localStorage because the choice has to survive a reload: without
 * it, opening /my-store/products/new directly — or just refreshing while
 * editing a product — leaves the app with no idea which store the page is
 * about.
 *
 * Keyed per account: phones get shared, and one member signing in must not
 * erase or inherit another member’s choice.
 */
const selectionKey = (ownerId: string) => `pf.myStore.selectedId.${ownerId}`;

function readStoredSelection(ownerId: string | null): string | null {
    if (typeof window === "undefined" || !ownerId) return null;
    try {
        return window.localStorage.getItem(selectionKey(ownerId));
    } catch {
        return null;
    }
}

function writeStoredSelection(ownerId: string | null, storeId: string | null): void {
    if (typeof window === "undefined" || !ownerId) return;
    try {
        if (storeId) window.localStorage.setItem(selectionKey(ownerId), storeId);
        else window.localStorage.removeItem(selectionKey(ownerId));
    } catch {
        // Private browsing can refuse writes; the selection then simply does
        // not survive a reload, which is a nuisance and not a failure.
    }
}

interface MarketplaceState {
    // User's Stores (Seller Mode — multi-store)
    userStores: Store[];
    /**
     * Whose stores `userStores` holds. Zustand outlives a sign-out, so without
     * this a second member signing in on the same phone would be shown — and
     * could start adding products to — the first member’s shop.
     */
    storesOwnerId: string | null;
    selectedStoreId: string | null;
    userProducts: Product[]; // products for the selected store only
    loadingUserStores: boolean;

    // Public Marketplace (Buyer Mode)
    marketStores: Store[];
    marketProducts: Product[];
    /** Everything that matches the filters, not just the pages loaded so far. */
    marketStoresTotal: number;
    marketProductsTotal: number;
    /** The filters behind the current results, reused by "ver mais". */
    marketQuery: MarketQuery | null;
    loadingMarket: boolean;
    loadingMoreStores: boolean;
    loadingMoreProducts: boolean;
    error: boolean;

    // Filters
    regionFilter: string;
    categoryFilter: string;
    searchFilter: string;
    /** Two-letter UF, e.g. "AM". */
    stateFilter: string;
    cityFilter: string;
    /** City/state pairs that actually have an approved shop. */
    storeLocations: Array<{ state: string; city: string }>;

    // Actions
    fetchUserStores: (userId: string) => Promise<void>;
    selectStore: (storeId: string) => Promise<void>;
    clearSelectedStore: () => void;
    fetchMarketData: (filters?: { region?: string; category?: string; search?: string; state?: string; city?: string }) => Promise<void>;
    loadMoreStores: () => Promise<void>;
    loadMoreProducts: () => Promise<void>;
    setRegionFilter: (region: string) => void;
    setCategoryFilter: (category: string) => void;
    setSearchFilter: (search: string) => void;
    setStateFilter: (state: string) => void;
    setCityFilter: (city: string) => void;
    fetchStoreLocations: () => Promise<void>;
    resetUserStores: () => void;
}

export const useMarketplaceStore = create<MarketplaceState>((set, get) => ({
    userStores: [],
    storesOwnerId: null,
    selectedStoreId: null,
    userProducts: [],
    loadingUserStores: false,

    marketStores: [],
    marketProducts: [],
    marketStoresTotal: 0,
    marketProductsTotal: 0,
    marketQuery: null,
    loadingMarket: false,
    loadingMoreStores: false,
    loadingMoreProducts: false,
    error: false,

    regionFilter: "",
    categoryFilter: "",
    searchFilter: "",
    stateFilter: "",
    cityFilter: "",
    storeLocations: [],

    fetchUserStores: async (userId: string) => {
        // Never let another account’s stores stay on screen while we load.
        const stale = get().storesOwnerId !== userId;
        set({
            loadingUserStores: true,
            error: false,
            ...(stale ? { userStores: [], selectedStoreId: null, userProducts: [] } : {}),
        });
        try {
            const stores = await getStoresByOwner(userId);
            const owns = (id: string | null) => Boolean(id && stores.some((s) => s.id === id));

            // Where the seller lands: the store they were already on, then the
            // one they last worked on, then — only when there is exactly one —
            // that store. With several stores and no prior choice the answer is
            // "none", so /my-store opens on the Minhas Lojas list instead of
            // guessing one of them.
            const current = stale ? null : get().selectedStoreId;
            const remembered = readStoredSelection(userId);
            const selectedId = owns(current)
                ? current
                : owns(remembered)
                    ? remembered
                    : stores.length === 1
                        ? stores[0].id
                        : null;
            writeStoredSelection(userId, selectedId);

            let products: Product[] = [];
            if (selectedId) {
                products = await listStoreProducts(selectedId);
            }

            set({
                userStores: stores,
                storesOwnerId: userId,
                selectedStoreId: selectedId,
                userProducts: products,
            });
        } catch (error) {
            log.error("Error fetching user stores:", error);
            set({ error: true });
        } finally {
            set({ loadingUserStores: false });
        }
    },

    selectStore: async (storeId: string) => {
        const { userStores } = get();
        const store = userStores.find((s) => s.id === storeId);
        if (!store) return;

        writeStoredSelection(get().storesOwnerId, storeId);
        set({ selectedStoreId: storeId, userProducts: [], error: false });
        try {
            const products = await listStoreProducts(storeId);
            set({ userProducts: products });
        } catch (error) {
            log.error("Error loading products for store:", error);
            set({ error: true });
        }
    },

    fetchMarketData: async (filters) => {
        const generation = ++marketGeneration;
        set({ loadingMarket: true, loadingMoreStores: false, loadingMoreProducts: false, error: false });
        try {
            // `??` rather than `||`: an empty string here means "the buyer
            // cleared this filter", which must not fall back to the old value.
            const location = {
                state: (filters?.state ?? get().stateFilter) || undefined,
                city: (filters?.city ?? get().cityFilter) || undefined,
            };
            const storeFilters = {
                region: filters?.region || get().regionFilter || undefined,
                category: filters?.category || get().categoryFilter || undefined,
                ...location,
            };
            const productFilters = {
                region: filters?.region || get().regionFilter || undefined,
                search: filters?.search || get().searchFilter || undefined,
                ...location,
            };

            const [stores, products, storesTotal, productsTotal] = await Promise.all([
                listStores(storeFilters, STORES_PAGE_SIZE),
                listAllProducts(productFilters, PRODUCTS_PAGE_SIZE),
                countStores(storeFilters),
                countProducts(productFilters),
            ]);
            if (generation !== marketGeneration) return;
            set({
                marketStores: stores,
                marketProducts: products,
                marketStoresTotal: storesTotal,
                marketProductsTotal: productsTotal,
                marketQuery: { storeFilters, productFilters },
            });
        } catch (error) {
            if (generation !== marketGeneration) return;
            log.error("Error fetching market data:", error);
            set({ error: true });
        } finally {
            if (generation === marketGeneration) set({ loadingMarket: false });
        }
    },

    loadMoreStores: async () => {
        const { marketQuery, marketStores, loadingMoreStores } = get();
        if (!marketQuery || loadingMoreStores) return;
        const generation = marketGeneration;
        set({ loadingMoreStores: true });
        try {
            const page = await listStores(marketQuery.storeFilters, STORES_PAGE_SIZE, marketStores.length);
            if (generation !== marketGeneration) return;
            set({ marketStores: appendNew(get().marketStores, page) });
        } catch (error) {
            log.error("Error loading more stores:", error);
        } finally {
            if (generation === marketGeneration) set({ loadingMoreStores: false });
        }
    },

    loadMoreProducts: async () => {
        const { marketQuery, marketProducts, loadingMoreProducts } = get();
        if (!marketQuery || loadingMoreProducts) return;
        const generation = marketGeneration;
        set({ loadingMoreProducts: true });
        try {
            const page = await listAllProducts(marketQuery.productFilters, PRODUCTS_PAGE_SIZE, marketProducts.length);
            if (generation !== marketGeneration) return;
            set({ marketProducts: appendNew(get().marketProducts, page) });
        } catch (error) {
            log.error("Error loading more products:", error);
        } finally {
            if (generation === marketGeneration) set({ loadingMoreProducts: false });
        }
    },

    setRegionFilter: (region: string) => set({ regionFilter: region }),
    setStateFilter: (state: string) =>
        // Cities belong to one state, so a leftover city would silently
        // contradict the new state and return nothing.
        set({ stateFilter: state, cityFilter: "" }),
    setCityFilter: (city: string) => {
        // Picking "Manaus" with no state chosen used to look fine and then lose
        // the choice the moment a state was picked, because that clears the
        // city. Setting the state along with the city removes the surprise.
        const { stateFilter, storeLocations } = get();
        if (!city || stateFilter) {
            set({ cityFilter: city });
            return;
        }
        const states = [...new Set(storeLocations.filter((l) => l.city === city).map((l) => l.state))];
        // Two states can share a city name; then there is nothing to infer.
        set({ cityFilter: city, ...(states.length === 1 ? { stateFilter: states[0] } : {}) });
    },

    fetchStoreLocations: async () => {
        try {
            set({ storeLocations: await listStoreLocations() });
        } catch (error) {
            // Without these the two selects stay on "todos", which still works.
            log.error("Error fetching store locations:", error);
        }
    },

    setCategoryFilter: (category: string) => set({ categoryFilter: category }),
    setSearchFilter: (search: string) => set({ searchFilter: search }),

    clearSelectedStore: () => {
        writeStoredSelection(get().storesOwnerId, null);
        set({ selectedStoreId: null, userProducts: [] });
    },

    resetUserStores: () => {
        writeStoredSelection(get().storesOwnerId, null);
        set({ userStores: [], storesOwnerId: null, selectedStoreId: null, userProducts: [] });
    },
}));
