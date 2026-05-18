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
            const { url, fallbackFileName } = await downloadResource(resourceId);

            const response = await fetch(url, {
                method: "GET",
                cache: "no-store",
            });

            if (!response.ok) {
                throw new Error(`Download failed with status ${response.status}`);
            }

            const blob = await response.blob();
            const objectUrl = window.URL.createObjectURL(blob);
            const anchor = document.createElement("a");
            anchor.href = objectUrl;
            anchor.download = fallbackFileName;
            document.body.appendChild(anchor);
            anchor.click();
            document.body.removeChild(anchor);
            window.URL.revokeObjectURL(objectUrl);
            log.info(`Download initiated for: ${resourceName}`);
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
