import { create } from "zustand";
import { Event } from "@/types/event";
import { listEvents, registerForEvent } from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("events.store");

interface EventsState {
    // Data
    events: Event[];
    
    // Filters
    regionFilter: string;
    categoryFilter: string;
    searchFilter: string;
    
    // Loading States
    loadingEvents: boolean;
    registering: boolean;
    hasLoaded: boolean;
    
    // Actions
    fetchEvents: (force?: boolean) => Promise<void>;
    setRegionFilter: (region: string) => void;
    setCategoryFilter: (category: string) => void;
    setSearchFilter: (search: string) => void;
    registerUserForEvent: (userId: string, eventId: string, eventName: string) => Promise<void>;
    
    // Computed
    getFilteredEvents: () => Event[];
}

export const useEventsStore = create<EventsState>((set, get) => ({
    events: [],
    regionFilter: "",
    categoryFilter: "",
    searchFilter: "",
    loadingEvents: false,
    registering: false,
    hasLoaded: false,
    
    fetchEvents: async (force = false) => {
        if (get().hasLoaded && !force) return;
        
        set({ loadingEvents: true });
        try {
            const events = await listEvents();
            set({ events, hasLoaded: true });
        } catch (error) {
            log.error("Failed to fetch events:", error);
        } finally {
            set({ loadingEvents: false });
        }
    },
    
    setRegionFilter: (region: string) => {
        set({ regionFilter: region });
    },
    
    setCategoryFilter: (category: string) => {
        set({ categoryFilter: category });
    },
    
    setSearchFilter: (search: string) => {
        set({ searchFilter: search });
    },
    
    registerUserForEvent: async (userId: string, eventId: string, eventName: string) => {
        set({ registering: true });
        try {
            await registerForEvent(userId, eventId);
            log.info(`User ${userId} registered for event: ${eventName}`);
        } catch (error) {
            log.error("Failed to register for event:", error);
            throw error;
        } finally {
            set({ registering: false });
        }
    },
    
    getFilteredEvents: () => {
        const { events, regionFilter, categoryFilter, searchFilter } = get();
        
        return events.filter((event) => {
            const matchesRegion = regionFilter ? event.region === regionFilter : true;
            const matchesCategory = categoryFilter ? event.category === categoryFilter : true;
            const matchesSearch = searchFilter
                ? event.title.toLowerCase().includes(searchFilter.toLowerCase()) ||
                  event.description.toLowerCase().includes(searchFilter.toLowerCase())
                : true;
            
            return matchesRegion && matchesCategory && matchesSearch;
        });
    },
}));
