import { describe, it, expect, vi, beforeEach } from "vitest";
import { useMentorshipStore } from "./store";
import {
    listMentors,
    getMentorProfile,
    getMentorshipRequestsForMentor,
    getMentorshipRequestsForMentee,
} from "./services";

vi.mock("./services", () => ({
    listMentors: vi.fn(),
    getMentorProfile: vi.fn(),
    getMentorshipRequestsForMentor: vi.fn(),
    getMentorshipRequestsForMentee: vi.fn(),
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

const mockListMentors = vi.mocked(listMentors);
const mockGetMentorProfile = vi.mocked(getMentorProfile);
const mockGetForMentor = vi.mocked(getMentorshipRequestsForMentor);
const mockGetForMentee = vi.mocked(getMentorshipRequestsForMentee);

describe("Mentorship Store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        useMentorshipStore.setState({
            mentors: [],
            loadingMentors: false,
            errorMentors: false,
            userMentorProfile: null,
            loadingUserMentorProfile: false,
            errorUserMentorProfile: false,
            receivedRequests: [],
            sentRequests: [],
            loadingRequests: false,
            errorRequests: false,
        });
    });

    describe("fetchMentors", () => {
        it("sets mentors, clears loading, and keeps errorMentors false on success", async () => {
            const mentors = [{ id: "m1" }] as never;
            mockListMentors.mockResolvedValue(mentors);

            await useMentorshipStore.getState().fetchMentors();

            const state = useMentorshipStore.getState();
            expect(state.mentors).toBe(mentors);
            expect(state.loadingMentors).toBe(false);
            expect(state.errorMentors).toBe(false);
        });

        it("sets errorMentors true, loading false, and does not crash on failure", async () => {
            mockListMentors.mockRejectedValue(new Error("boom"));

            await expect(
                useMentorshipStore.getState().fetchMentors()
            ).resolves.toBeUndefined();

            const state = useMentorshipStore.getState();
            expect(state.errorMentors).toBe(true);
            expect(state.loadingMentors).toBe(false);
        });
    });

    describe("fetchUserMentorProfile", () => {
        it("sets profile, clears loading, and keeps error false on success", async () => {
            const profile = { id: "p1" } as never;
            mockGetMentorProfile.mockResolvedValue(profile);

            await useMentorshipStore.getState().fetchUserMentorProfile("u1");

            const state = useMentorshipStore.getState();
            expect(state.userMentorProfile).toBe(profile);
            expect(state.loadingUserMentorProfile).toBe(false);
            expect(state.errorUserMentorProfile).toBe(false);
        });

        it("sets errorUserMentorProfile true, loading false on failure", async () => {
            mockGetMentorProfile.mockRejectedValue(new Error("boom"));

            await expect(
                useMentorshipStore.getState().fetchUserMentorProfile("u1")
            ).resolves.toBeUndefined();

            const state = useMentorshipStore.getState();
            expect(state.errorUserMentorProfile).toBe(true);
            expect(state.loadingUserMentorProfile).toBe(false);
        });
    });

    describe("fetchRequests", () => {
        it("sets sent and received requests for a mentor on success", async () => {
            const sent = [{ id: "s1" }] as never;
            const received = [{ id: "r1" }] as never;
            mockGetForMentee.mockResolvedValue(sent);
            mockGetForMentor.mockResolvedValue(received);

            await useMentorshipStore.getState().fetchRequests("u1", true);

            const state = useMentorshipStore.getState();
            expect(state.sentRequests).toBe(sent);
            expect(state.receivedRequests).toBe(received);
            expect(state.loadingRequests).toBe(false);
            expect(state.errorRequests).toBe(false);
        });

        it("leaves receivedRequests empty when not a mentor", async () => {
            const sent = [{ id: "s1" }] as never;
            mockGetForMentee.mockResolvedValue(sent);

            await useMentorshipStore.getState().fetchRequests("u1", false);

            const state = useMentorshipStore.getState();
            expect(state.sentRequests).toBe(sent);
            expect(state.receivedRequests).toEqual([]);
            expect(mockGetForMentor).not.toHaveBeenCalled();
            expect(state.errorRequests).toBe(false);
        });

        it("sets errorRequests true, loading false on failure", async () => {
            mockGetForMentee.mockRejectedValue(new Error("boom"));

            await expect(
                useMentorshipStore.getState().fetchRequests("u1", true)
            ).resolves.toBeUndefined();

            const state = useMentorshipStore.getState();
            expect(state.errorRequests).toBe(true);
            expect(state.loadingRequests).toBe(false);
        });
    });
});
