import { describe, it, expect, vi, beforeEach } from "vitest";
import { useEventsStore } from "./store";
import { listEvents, checkUserRegistration } from "./services";

vi.mock("./services", () => ({
    listEvents: vi.fn(),
    registerForEvent: vi.fn(),
    checkUserRegistration: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        audit: vi.fn(),
    }),
}));

const mockListEvents = vi.mocked(listEvents);
const mockCheckUserRegistration = vi.mocked(checkUserRegistration);

describe("Events Store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useEventsStore.setState({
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
        });
    });

    describe("fetchEvents", () => {
        it("sets events, marks loaded, clears loading and error on success", async () => {
            const events = [{ id: "e1" }] as never;
            mockListEvents.mockResolvedValue(events);

            await useEventsStore.getState().fetchEvents();

            const state = useEventsStore.getState();
            expect(state.events).toBe(events);
            expect(state.hasLoaded).toBe(true);
            expect(state.loadingEvents).toBe(false);
            expect(state.error).toBe(false);
        });

        it("sets error true, loading false on failure", async () => {
            mockListEvents.mockRejectedValue(new Error("boom"));

            await expect(
                useEventsStore.getState().fetchEvents()
            ).resolves.toBeUndefined();

            const state = useEventsStore.getState();
            expect(state.error).toBe(true);
            expect(state.loadingEvents).toBe(false);
        });
    });

    describe("fetchUserRegistrations", () => {
        it("builds registrationsByEvent, clears loading and error on success", async () => {
            useEventsStore.setState({
                events: [{ id: "e1" }, { id: "e2" }] as never,
            });
            mockCheckUserRegistration.mockImplementation(
                async (_userId: string, eventId: string) => eventId === "e1"
            );

            await useEventsStore.getState().fetchUserRegistrations("u1");

            const state = useEventsStore.getState();
            expect(state.registrationsByEvent).toEqual({ e1: true, e2: false });
            expect(state.loadingRegistrations).toBe(false);
            expect(state.error).toBe(false);
        });

        it("sets error true, loading false on failure", async () => {
            useEventsStore.setState({
                events: [{ id: "e1" }] as never,
            });
            mockCheckUserRegistration.mockRejectedValue(new Error("boom"));

            await expect(
                useEventsStore.getState().fetchUserRegistrations("u1")
            ).resolves.toBeUndefined();

            const state = useEventsStore.getState();
            expect(state.error).toBe(true);
            expect(state.loadingRegistrations).toBe(false);
        });

        it("short-circuits with empty registrations when there are no events", async () => {
            await useEventsStore.getState().fetchUserRegistrations("u1");

            const state = useEventsStore.getState();
            expect(state.registrationsByEvent).toEqual({});
            expect(mockCheckUserRegistration).not.toHaveBeenCalled();
            expect(state.error).toBe(false);
        });
    });
});
