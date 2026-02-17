import { create } from "zustand";
import { MentorProfile, MentorshipRequest } from "@/types/mentorship";
import { UDVRegion } from "@/types/user";
import {
    listMentors,
    getMentorProfile,
    getMentorshipRequestsForMentor,
    getMentorshipRequestsForMentee,
} from "./services";
import { createLogger } from "@/lib/logger";

const log = createLogger("mentorship.store");

interface MentorshipState {
    // Public Data
    mentors: MentorProfile[];
    loadingMentors: boolean;
    fetchMentors: (region?: UDVRegion, expertise?: string) => Promise<void>;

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
            log.error("Error fetching mentors:", error);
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
            log.error("Error fetching user mentor profile:", error);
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
            log.error("Error fetching mentorship requests:", error);
        } finally {
            set({ loadingRequests: false });
        }
    },
}));
