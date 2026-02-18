import { create } from "zustand";
import { Resource } from "@/types/resource";
import { listResources, downloadResource } from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("resources.store");

interface ResourcesState {
    // Data
    resources: Resource[];
    
    // Filters
    categoryFilter: string;
    searchFilter: string;
    
    // Loading States
    loadingResources: boolean;
    downloading: boolean;
    hasLoaded: boolean;
    
    // Actions
    fetchResources: (force?: boolean) => Promise<void>;
    setCategoryFilter: (category: string) => void;
    setSearchFilter: (search: string) => void;
    downloadResourceById: (resourceId: string, resourceName: string) => Promise<void>;
    
    // Computed
    getFilteredResources: () => Resource[];
}

export const useResourcesStore = create<ResourcesState>((set, get) => ({
    resources: [],
    categoryFilter: "",
    searchFilter: "",
    loadingResources: false,
    downloading: false,
    hasLoaded: false,
    
    fetchResources: async (force = false) => {
        if (get().hasLoaded && !force) return;
        
        set({ loadingResources: true });
        try {
            const resources = await listResources();
            set({ resources, hasLoaded: true });
        } catch (error) {
            log.error("Failed to fetch resources:", error);
        } finally {
            set({ loadingResources: false });
        }
    },
    
    setCategoryFilter: (category: string) => {
        set({ categoryFilter: category });
    },
    
    setSearchFilter: (search: string) => {
        set({ searchFilter: search });
    },
    
    downloadResourceById: async (resourceId: string, resourceName: string) => {
        set({ downloading: true });
        try {
            const url = await downloadResource(resourceId);
            log.info(`Download initiated for: ${resourceName}`);
            // In production, this would trigger actual download
        } catch (error) {
            log.error("Failed to download resource:", error);
            throw error;
        } finally {
            set({ downloading: false });
        }
    },
    
    getFilteredResources: () => {
        const { resources, categoryFilter, searchFilter } = get();
        
        return resources.filter((resource) => {
            const matchesCategory = categoryFilter ? resource.category === categoryFilter : true;
            const matchesSearch = searchFilter
                ? resource.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
                  resource.description.toLowerCase().includes(searchFilter.toLowerCase())
                : true;
            
            return matchesCategory && matchesSearch;
        });
    },
}));
