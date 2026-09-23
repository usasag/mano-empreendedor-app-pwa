import { create } from "zustand";
import { createLogger } from "@/lib/logger";
import { SupportTicket, TicketMessage, TicketStatus, TicketCategory } from "@/types/ticket";
import {
    listTicketsByRequester,
    listTicketsForAdmin,
    listMessagesByTicket,
    getTicketById,
} from "./services";

const log = createLogger("tickets.store");

interface TicketsState {
    requesterTickets: SupportTicket[];
    adminTickets: SupportTicket[];
    selectedTicket: SupportTicket | null;
    selectedMessages: TicketMessage[];
    loadingTickets: boolean;
    loadingMessages: boolean;
    error: boolean;

    fetchRequesterTickets: (requesterId: string) => Promise<void>;
    fetchAdminTickets: (filters?: { status?: TicketStatus | ""; category?: TicketCategory | "" }) => Promise<void>;
    fetchTicketDetails: (ticketId: string) => Promise<void>;
    clearSelectedTicket: () => void;
}

export const useTicketsStore = create<TicketsState>((set) => ({
    requesterTickets: [],
    adminTickets: [],
    selectedTicket: null,
    selectedMessages: [],
    loadingTickets: false,
    loadingMessages: false,
    error: false,

    fetchRequesterTickets: async (requesterId) => {
        set({ loadingTickets: true, error: false });
        try {
            const tickets = await listTicketsByRequester(requesterId);
            set({ requesterTickets: tickets });
        } catch (error) {
            log.error("Error fetching requester tickets:", error);
            set({ error: true });
        } finally {
            set({ loadingTickets: false });
        }
    },

    fetchAdminTickets: async (filters) => {
        set({ loadingTickets: true, error: false });
        try {
            const tickets = await listTicketsForAdmin(filters);
            set({ adminTickets: tickets });
        } catch (error) {
            log.error("Error fetching admin tickets:", error);
            set({ error: true });
        } finally {
            set({ loadingTickets: false });
        }
    },

    fetchTicketDetails: async (ticketId) => {
        set({ loadingMessages: true });
        try {
            const [ticket, messages] = await Promise.all([
                getTicketById(ticketId),
                listMessagesByTicket(ticketId),
            ]);
            set({ selectedTicket: ticket, selectedMessages: messages });
        } catch (error) {
            log.error("Error fetching ticket details:", error);
        } finally {
            set({ loadingMessages: false });
        }
    },

    clearSelectedTicket: () => {
        set({ selectedTicket: null, selectedMessages: [] });
    },
}));
