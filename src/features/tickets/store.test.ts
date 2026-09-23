import { describe, it, expect, vi, beforeEach } from "vitest";
import { useTicketsStore } from "./store";
import { listTicketsByRequester, listTicketsForAdmin } from "./services";

vi.mock("./services", () => ({
    listTicketsByRequester: vi.fn(),
    listTicketsForAdmin: vi.fn(),
    listMessagesByTicket: vi.fn(),
    getTicketById: vi.fn(),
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

const mockListByRequester = vi.mocked(listTicketsByRequester);
const mockListForAdmin = vi.mocked(listTicketsForAdmin);

describe("Tickets Store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useTicketsStore.setState({
            requesterTickets: [],
            adminTickets: [],
            selectedTicket: null,
            selectedMessages: [],
            loadingTickets: false,
            loadingMessages: false,
            error: false,
        });
    });

    describe("fetchRequesterTickets", () => {
        it("sets requesterTickets, clears loading and error on success", async () => {
            const tickets = [{ id: "t1" }] as never;
            mockListByRequester.mockResolvedValue(tickets);

            await useTicketsStore.getState().fetchRequesterTickets("u1");

            const state = useTicketsStore.getState();
            expect(state.requesterTickets).toBe(tickets);
            expect(state.loadingTickets).toBe(false);
            expect(state.error).toBe(false);
        });

        it("sets error true, loading false on failure", async () => {
            mockListByRequester.mockRejectedValue(new Error("boom"));

            await expect(
                useTicketsStore.getState().fetchRequesterTickets("u1")
            ).resolves.toBeUndefined();

            const state = useTicketsStore.getState();
            expect(state.error).toBe(true);
            expect(state.loadingTickets).toBe(false);
        });
    });

    describe("fetchAdminTickets", () => {
        it("sets adminTickets, clears loading and error on success", async () => {
            const tickets = [{ id: "t2" }] as never;
            mockListForAdmin.mockResolvedValue(tickets);

            await useTicketsStore.getState().fetchAdminTickets();

            const state = useTicketsStore.getState();
            expect(state.adminTickets).toBe(tickets);
            expect(state.loadingTickets).toBe(false);
            expect(state.error).toBe(false);
        });

        it("sets error true, loading false on failure", async () => {
            mockListForAdmin.mockRejectedValue(new Error("boom"));

            await expect(
                useTicketsStore.getState().fetchAdminTickets()
            ).resolves.toBeUndefined();

            const state = useTicketsStore.getState();
            expect(state.error).toBe(true);
            expect(state.loadingTickets).toBe(false);
        });
    });
});
