import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import {
    createMentorProfile,
    updateMentorProfile,
    getMentorProfile,
    listMentors,
    listAllMentors,
    toggleMentorActive,
    hasExistingRequest,
    createMentorshipRequest,
    updateMentorshipRequestStatus,
    getMentorshipRequestsForMentor,
    getMentorshipRequestsForMentee,
    listAllMentorshipRequests,
} from "./services";
import { requireAdmin, requireUser } from "@/lib/auth/server";
import { dispatchNotification } from "@/features/notifications/dispatch";
import type { MentorProfile, MentorshipRequest } from "@/types/mentorship";

const find = vi.fn();
const findOne = vi.fn();
const insertOne = vi.fn();
const updateOne = vi.fn();
const deleteOne = vi.fn();

vi.mock("@/lib/mongodb", () => ({
    mongoDb: {
        collection: () => ({ find, findOne, insertOne, updateOne, deleteOne, count: vi.fn(), updateMany: vi.fn() }),
    },
}));

vi.mock("@/lib/auth/server", () => ({
    requireAdmin: vi.fn(async () => ({ uid: "admin", role: "administrador" })),
    requireUser: vi.fn(async () => ({ uid: "user-123", role: "membro" })),
}));

vi.mock("@/features/notifications/dispatch", () => ({
    dispatchNotification: vi.fn(async () => {}),
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

const mockRequireUser = () => vi.mocked(requireUser) as unknown as Mock;
const mockRequireAdmin = () => vi.mocked(requireAdmin) as unknown as Mock;
const mockDispatch = () => vi.mocked(dispatchNotification) as unknown as Mock;

const mentorInput: Omit<MentorProfile, "id" | "userId" | "createdAt" | "updatedAt" | "isActive" | "rating_avg" | "rating_count"> = {
    displayName: "Ana Mentora",
    bio: "Experiente empreendedora",
    expertise: ["Marketing", "Vendas"],
    yearsOfExperience: 10,
    availability: "Noites",
    region: "Sudeste" as MentorProfile["region"],
};

const requestInput: Omit<MentorshipRequest, "id" | "status" | "createdAt" | "updatedAt"> = {
    mentorId: "mentor-1",
    menteeId: "user-123",
    mentorName: "Ana Mentora",
    menteeName: "Bruno Mentorado",
    message: "Gostaria de orientação com meu negócio.",
    contactInfo: "bruno@example.com",
};

describe("Mentorship Services", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        mockRequireAdmin().mockResolvedValue({ uid: "admin", role: "administrador" });
        mockRequireUser().mockResolvedValue({ uid: "user-123", role: "membro" });
    });

    describe("createMentorProfile (self-only)", () => {
        it("rejects when caller is not the user and not admin", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "someone-else", role: "membro" });
            await expect(createMentorProfile("user-123", mentorInput)).rejects.toThrow("FORBIDDEN");
            expect(updateOne).not.toHaveBeenCalled();
        });

        it("upserts the profile for the caller with defaults and timestamps", async () => {
            await createMentorProfile("user-123", mentorInput);
            const [filter, update, upsert] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: "user-123" });
            expect(update.$set._id).toBe("user-123");
            expect(update.$set.userId).toBe("user-123");
            expect(update.$set.isActive).toBe(true);
            expect(update.$set.rating_avg).toBe(0);
            expect(typeof update.$set.createdAt).toBe("string");
            expect(upsert).toBe(true);
        });
    });

    describe("updateMentorProfile (self-only)", () => {
        it("rejects when caller is not the user and not admin", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "someone-else", role: "membro" });
            await expect(updateMentorProfile("user-123", { bio: "x" })).rejects.toThrow("FORBIDDEN");
            expect(updateOne).not.toHaveBeenCalled();
        });

        it("sets fields but strips id/_id/userId/createdAt", async () => {
            await updateMentorProfile("user-123", { bio: "Nova bio", id: "hack", userId: "hack", createdAt: "x" } as Partial<MentorProfile>);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: "user-123" });
            expect(update.$set.bio).toBe("Nova bio");
            expect(update.$set.id).toBeUndefined();
            expect(update.$set._id).toBeUndefined();
            expect(update.$set.userId).toBeUndefined();
            expect(update.$set.createdAt).toBeUndefined();
        });
    });

    describe("getMentorProfile", () => {
        it("maps _id to id / returns null", async () => {
            findOne.mockResolvedValueOnce({ _id: "user-123", ...mentorInput, isActive: true, rating_avg: 0, rating_count: 0, createdAt: "a", updatedAt: "b" });
            const result = await getMentorProfile("user-123");
            expect(result?.id).toBe("user-123");
            expect(result?.userId).toBe("user-123");
            expect((result as unknown as Record<string, unknown>)._id).toBeUndefined();
            findOne.mockResolvedValueOnce(null);
            expect(await getMentorProfile("nope")).toBeNull();
        });
    });

    describe("listMentors", () => {
        it("filters active + region + expertise", async () => {
            find.mockResolvedValueOnce([]);
            await listMentors("Sudeste" as MentorProfile["region"], "Marketing");
            const [query] = (find as Mock).mock.calls[0];
            expect(query.isActive).toBe(true);
            expect(query.region).toEqual({ $in: ["Sudeste", "Global"] });
            expect(query.expertise).toBe("Marketing");
        });

        it("builds a Global region filter", async () => {
            find.mockResolvedValueOnce([]);
            await listMentors("Global" as MentorProfile["region"]);
            const [query] = (find as Mock).mock.calls[0];
            expect(query.region).toEqual({ $in: ["Global", ""] });
        });
    });

    describe("listAllMentors (admin-only)", () => {
        it("rejects when requireAdmin throws", async () => {
            mockRequireAdmin().mockRejectedValueOnce(new Error("FORBIDDEN"));
            await expect(listAllMentors()).rejects.toThrow("FORBIDDEN");
            expect(find).not.toHaveBeenCalled();
        });
        it("returns mapped mentors when admin", async () => {
            find.mockResolvedValueOnce([{ _id: "m1", ...mentorInput }]);
            const result = await listAllMentors(50);
            expect(result[0].id).toBe("m1");
        });
    });

    describe("toggleMentorActive (self-or-admin)", () => {
        it("rejects when caller is not the user and not admin", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "someone-else", role: "membro" });
            await expect(toggleMentorActive("user-123", false)).rejects.toThrow("FORBIDDEN");
            expect(updateOne).not.toHaveBeenCalled();
        });
        it("allows an admin to toggle another user's mentor status", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "admin", role: "administrador" });
            await toggleMentorActive("user-123", false);
            const [filter, update] = (updateOne as Mock).mock.calls[0];
            expect(filter).toEqual({ _id: "user-123" });
            expect(update.$set.isActive).toBe(false);
        });
    });

    describe("hasExistingRequest", () => {
        it("returns true when a pending/accepted request exists", async () => {
            find.mockResolvedValueOnce([{ _id: "r1" }]);
            expect(await hasExistingRequest("user-123", "mentor-1")).toBe(true);
            find.mockResolvedValueOnce([]);
            expect(await hasExistingRequest("user-123", "mentor-1")).toBe(false);
        });
    });

    describe("createMentorshipRequest (mentee-only + notify MENTOR)", () => {
        it("rejects when caller is not the mentee and not admin", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "someone-else", role: "membro" });
            await expect(createMentorshipRequest(requestInput)).rejects.toThrow("FORBIDDEN");
            expect(insertOne).not.toHaveBeenCalled();
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it("rejects requesting mentorship from yourself", async () => {
            await expect(
                createMentorshipRequest({ ...requestInput, mentorId: "user-123" })
            ).rejects.toThrow();
            expect(insertOne).not.toHaveBeenCalled();
        });

        it("rejects a duplicate pending/accepted request", async () => {
            find.mockResolvedValueOnce([{ _id: "existing" }]);
            await expect(createMentorshipRequest(requestInput)).rejects.toThrow();
            expect(insertOne).not.toHaveBeenCalled();
        });

        it("inserts and dispatches a mentorship_request_received notification to the MENTOR", async () => {
            find.mockResolvedValueOnce([]); // hasExistingRequest -> none
            const id = await createMentorshipRequest(requestInput);

            expect(insertOne).toHaveBeenCalledTimes(1);
            const doc = (insertOne as Mock).mock.calls[0][0];
            expect(doc._id).toBe(id);
            expect(doc.status).toBe("pending");
            expect(typeof doc.createdAt).toBe("string");

            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = mockDispatch().mock.calls[0][0];
            expect(payload.userId).toBe("mentor-1");
            expect(payload.type).toBe("mentorship_request_received");
            expect(payload.title).toBe("Novo pedido de mentoria");
            expect(payload.link).toBe("/mentorship/my-requests");
            expect(payload.dedupeKey).toBe(`mentorship:${id}:created`);
            expect(payload.metadata).toEqual({ requestId: id, menteeName: "Bruno Mentorado" });
            expect(payload.titleEn).toBeTruthy();
            expect(payload.messageEn).toBeTruthy();
        });

        it("still creates the request if notification dispatch fails", async () => {
            find.mockResolvedValueOnce([]);
            mockDispatch().mockRejectedValueOnce(new Error("dispatch down"));
            const id = await createMentorshipRequest(requestInput);
            expect(id).toBeTruthy();
            expect(insertOne).toHaveBeenCalledTimes(1);
        });
    });

    describe("updateMentorshipRequestStatus (mentor-only + notify MENTEE)", () => {
        const existing = {
            _id: "req-1",
            mentorId: "mentor-1",
            menteeId: "mentee-9",
            mentorName: "Ana Mentora",
            status: "pending",
        };

        it("rejects when caller is not the mentor and not admin", async () => {
            findOne.mockResolvedValueOnce(existing);
            mockRequireUser().mockResolvedValueOnce({ uid: "not-mentor", role: "membro" });
            await expect(updateMentorshipRequestStatus("req-1", "accepted")).rejects.toThrow("FORBIDDEN");
            expect(updateOne).not.toHaveBeenCalled();
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it("throws NOT_FOUND when the request does not exist", async () => {
            findOne.mockResolvedValueOnce(null);
            mockRequireUser().mockResolvedValueOnce({ uid: "mentor-1", role: "membro" });
            await expect(updateMentorshipRequestStatus("req-x", "accepted")).rejects.toThrow("NOT_FOUND");
        });

        it("accepts and dispatches mentorship_request_accepted to the MENTEE", async () => {
            findOne.mockResolvedValueOnce(existing);
            mockRequireUser().mockResolvedValueOnce({ uid: "mentor-1", role: "membro" });
            await updateMentorshipRequestStatus("req-1", "accepted", { mentorContactInfo: "ana@x.com" });

            expect(updateOne).toHaveBeenCalledTimes(1);
            expect(dispatchNotification).toHaveBeenCalledTimes(1);
            const payload = mockDispatch().mock.calls[0][0];
            expect(payload.userId).toBe("mentee-9");
            expect(payload.type).toBe("mentorship_request_accepted");
            expect(payload.link).toBe("/mentorship/my-requests");
            expect(payload.dedupeKey).toBe("mentorship:req-1:accepted");
            expect(payload.metadata).toEqual({ requestId: "req-1", mentorName: "Ana Mentora" });
        });

        it("rejects and dispatches mentorship_request_rejected to the MENTEE", async () => {
            findOne.mockResolvedValueOnce(existing);
            mockRequireUser().mockResolvedValueOnce({ uid: "mentor-1", role: "membro" });
            await updateMentorshipRequestStatus("req-1", "rejected");

            const payload = mockDispatch().mock.calls[0][0];
            expect(payload.userId).toBe("mentee-9");
            expect(payload.type).toBe("mentorship_request_rejected");
            expect(payload.link).toBe("/mentorship");
            expect(payload.dedupeKey).toBe("mentorship:req-1:rejected");
        });

        it("does not notify when the status is unchanged", async () => {
            findOne.mockResolvedValueOnce({ ...existing, status: "accepted" });
            mockRequireUser().mockResolvedValueOnce({ uid: "mentor-1", role: "membro" });
            await updateMentorshipRequestStatus("req-1", "accepted");
            expect(updateOne).toHaveBeenCalledTimes(1);
            expect(dispatchNotification).not.toHaveBeenCalled();
        });

        it("allows an admin to update and notify", async () => {
            findOne.mockResolvedValueOnce(existing);
            mockRequireUser().mockResolvedValueOnce({ uid: "admin", role: "administrador" });
            await updateMentorshipRequestStatus("req-1", "accepted");
            expect(dispatchNotification).toHaveBeenCalledTimes(1);
        });
    });

    describe("getMentorshipRequestsForMentor (self-or-admin)", () => {
        it("rejects when caller is not the mentor and not admin", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "other", role: "membro" });
            await expect(getMentorshipRequestsForMentor("mentor-1")).rejects.toThrow("FORBIDDEN");
        });
        it("returns mapped requests for the caller", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "mentor-1", role: "membro" });
            find.mockResolvedValueOnce([{ _id: "r1", mentorId: "mentor-1" }]);
            const result = await getMentorshipRequestsForMentor("mentor-1");
            expect(result[0].id).toBe("r1");
        });
    });

    describe("getMentorshipRequestsForMentee (self-or-admin)", () => {
        it("rejects when caller is not the mentee and not admin", async () => {
            mockRequireUser().mockResolvedValueOnce({ uid: "other", role: "membro" });
            await expect(getMentorshipRequestsForMentee("mentee-9")).rejects.toThrow("FORBIDDEN");
        });
        it("returns mapped requests for the caller", async () => {
            find.mockResolvedValueOnce([{ _id: "r1", menteeId: "user-123" }]);
            const result = await getMentorshipRequestsForMentee("user-123");
            expect(result[0].id).toBe("r1");
        });
    });

    describe("listAllMentorshipRequests (admin-only)", () => {
        it("rejects when requireAdmin throws", async () => {
            mockRequireAdmin().mockRejectedValueOnce(new Error("FORBIDDEN"));
            await expect(listAllMentorshipRequests()).rejects.toThrow("FORBIDDEN");
            expect(find).not.toHaveBeenCalled();
        });
        it("returns mapped requests when admin", async () => {
            find.mockResolvedValueOnce([{ _id: "r1" }]);
            const result = await listAllMentorshipRequests(10);
            expect(result[0].id).toBe("r1");
        });
    });
});
