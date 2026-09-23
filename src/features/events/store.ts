import { create } from "zustand";
import { Event } from "@/types/event";
import { listEvents, registerForEvent, checkUserRegistration } from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("events.store");

interface EventsState {
    // Data
    events: Event[];
    registrationsByEvent: Record<string, boolean>;
    
    // Filters
    regionFilter: string;
    categoryFilter: string;
    searchFilter: string;
    
    // Loading States
    loadingEvents: boolean;
    registering: boolean;
    loadingRegistrations: boolean;
    hasLoaded: boolean;
    error: boolean;
    
    // Actions
    fetchEvents: (force?: boolean) => Promise<void>;
    setRegionFilter: (region: string) => void;
    setCategoryFilter: (category: string) => void;
    setSearchFilter: (search: string) => void;
    registerUserForEvent: (userId: string, eventId: string, eventName: string) => Promise<void>;
    fetchUserRegistrations: (userId: string) => Promise<void>;
    isUserRegisteredForEvent: (eventId: string) => boolean;
    
    // Computed
    getFilteredEvents: () => Event[];
}

export const useEventsStore = create<EventsState>((set, get) => ({
    events: [],
    registrationsByEvent: {},
    regionFilter: "",
    categoryFilter: "",
    searchFilter: "",
    loadingEvents: false,
    registering: false,
    loadingRegistrations: false,
    hasLoaded: false,
    error: false,

    fetchEvents: async (force = false) => {
        if (get().hasLoaded && !force) return;

        set({ loadingEvents: true, error: false });
        try {
            const events = await listEvents();
            set({ events, hasLoaded: true });
        } catch (error) {
            log.error("Failed to fetch events:", error);
            set({ error: true });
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
            set((state) => ({
                registrationsByEvent: {
                    ...state.registrationsByEvent,
                    [eventId]: true,
                },
            }));
            log.info(`User ${userId} registered for event: ${eventName}`);
        } catch (error) {
            log.error("Failed to register for event:", error);
            throw error;
        } finally {
            set({ registering: false });
        }
    },

    fetchUserRegistrations: async (userId: string) => {
        const { events } = get();
        if (!events.length) {
            set({ registrationsByEvent: {} });
            return;
        }

        set({ loadingRegistrations: true, error: false });
        try {
            const checks = await Promise.all(
                events.map(async (event) => {
                    const registered = await checkUserRegistration(userId, event.id);
                    return [event.id, registered] as const;
                })
            );

            const registrationsByEvent = Object.fromEntries(checks);
            set({ registrationsByEvent });
        } catch (error) {
            log.error("Failed to fetch event registrations:", error);
            set({ error: true });
        } finally {
            set({ loadingRegistrations: false });
        }
    },

    isUserRegisteredForEvent: (eventId: string) => {
        return Boolean(get().registrationsByEvent[eventId]);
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
