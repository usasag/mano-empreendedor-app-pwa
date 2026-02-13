import { create } from "zustand";
import { MentorProfile, MentorshipRequest } from "@/types/mentorship";
import { BrazilRegion } from "@/types/user";
import {
    listMentors,
    getMentorProfile,
    getMentorshipRequestsForMentor,
    getMentorshipRequestsForMentee,
} from "./services";

interface MentorshipState {
    // Public Data
    mentors: MentorProfile[];
    loadingMentors: boolean;
    fetchMentors: (region?: BrazilRegion, expertise?: string) => Promise<void>;

    // User Data
    userMentorProfile: MentorProfile | null;
    loadingUserMentorProfile: boolean;
    fetchUserMentorProfile: (userId: string) => Promise<void>;

    // Requests
    receivedRequests: MentorshipRequest[];
    sentRequests: MentorshipRequest[];
    loadingRequests: boolean;
    fetchRequests: (userId: string, isMentor: boolean) => Promise<void>;
}

export const useMentorshipStore = create<MentorshipState>((set) => ({
    mentors: [],
    loadingMentors: false,
    fetchMentors: async (region, expertise) => {
        set({ loadingMentors: true });
        try {
            const mentors = await listMentors(region, expertise);
            set({ mentors });
        } catch (error) {
            console.error("Error fetching mentors:", error);
        } finally {
            set({ loadingMentors: false });
        }
    },

    userMentorProfile: null,
    loadingUserMentorProfile: false,
    fetchUserMentorProfile: async (userId) => {
        set({ loadingUserMentorProfile: true });
        try {
            const profile = await getMentorProfile(userId);
            set({ userMentorProfile: profile });
        } catch (error) {
            console.error("Error fetching user mentor profile:", error);
        } finally {
            set({ loadingUserMentorProfile: false });
        }
    },

    receivedRequests: [],
    sentRequests: [],
    loadingRequests: false,
    fetchRequests: async (userId, isMentor) => {
        set({ loadingRequests: true });
        try {
            const sent = await getMentorshipRequestsForMentee(userId);
            set({ sentRequests: sent });

            if (isMentor) {
                const received = await getMentorshipRequestsForMentor(userId);
                set({ receivedRequests: received });
            } else {
                set({ receivedRequests: [] });
            }
        } catch (error) {
            console.error("Error fetching mentorship requests:", error);
        } finally {
            set({ loadingRequests: false });
        }
    },
}));
