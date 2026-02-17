import { create } from "zustand";
import { Resource } from "@/types/resource";
import { listResources, filterResources } from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("resources.store");

interface ResourcesState {
    // Data
    resources: Resource[];
    filteredResources: Resource[];

    // Loading States
    loadingResources: boolean;

    // Filters
    selectedCategory: string;
    searchTerm: string;

    // Actions
    fetchResources: () => Promise<void>;
    setCategory: (category: string) => Promise<void>;
    setSearchTerm: (searchTerm: string) => Promise<void>;
    applyFilters: () => Promise<void>;
}

export const useResourcesStore = create<ResourcesState>((set, get) => ({
    resources: [],
    filteredResources: [],
    loadingResources: false,
    selectedCategory: "",
    searchTerm: "",

    fetchResources: async () => {
        set({ loadingResources: true });
        try {
            const resources = await listResources();
            set({ resources, filteredResources: resources });
        } catch (error) {
            log.error("Failed to fetch resources:", error);
        } finally {
            set({ loadingResources: false });
        }
    },

    setCategory: async (category: string) => {
        set({ selectedCategory: category });
        await get().applyFilters();
    },

    setSearchTerm: async (searchTerm: string) => {
        set({ searchTerm });
        await get().applyFilters();
    },

    applyFilters: async () => {
        const { selectedCategory, searchTerm } = get();
        try {
            const filtered = await filterResources(
                selectedCategory || undefined,
                searchTerm || undefined
            );
            set({ filteredResources: filtered });
        } catch (error) {
            log.error("Failed to filter resources:", error);
        }
    },
}));
