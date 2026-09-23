import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";
import {
    createReview,
    updateReview,
    deleteReview,
    getReviewStats,
} from "./services";
import { requireUser } from "@/lib/auth/server";
import { dispatchNotification } from "@/features/notifications/dispatch";
import type { OwnerRef } from "@/types/user";

const mongoState = vi.hoisted(() => {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const collections: Record<string, any> = {};
    const getCollection = (name: string) => {
        if (!collections[name]) {
            collections[name] = {
                findOne: vi.fn(),
                find: vi.fn(),
                insertOne: vi.fn(),
                updateOne: vi.fn(),
                deleteOne: vi.fn(),
                count: vi.fn(),
            };
        }
        return collections[name];
    };
    return { getCollection };
});

vi.mock("@/lib/mongodb", () => ({
    mongoDb: { collection: (name: string) => mongoState.getCollection(name) },
}));

vi.mock("@/lib/auth/server", () => ({
    requireUser: vi.fn(async () => ({ uid: "author-uid", role: "membro" })),
}));

vi.mock("@/features/notifications/dispatch", () => ({
    dispatchNotification: vi.fn(async () => {}),
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }),
}));

const reviews = mongoState.getCollection("reviews");
const stores = mongoState.getCollection("stores");
const users = mongoState.getCollection("users");

const AUTHOR: OwnerRef = {
    uid: "author-uid",
    displayName: "Maria",
    email: "maria@example.com",
};

function asCaller(uid: string, role: string = "membro") {
    (vi.mocked(requireUser) as unknown as Mock).mockResolvedValueOnce({ uid, role });
}

beforeEach(() => {
    vi.clearAllMocks();

    (vi.mocked(requireUser) as unknown as Mock).mockResolvedValue({ uid: "author-uid", role: "membro" });
    (vi.mocked(dispatchNotification) as unknown as Mock).mockResolvedValue(undefined);

    reviews.findOne.mockResolvedValue(null);
    reviews.find.mockResolvedValue([]);
    reviews.insertOne.mockResolvedValue("");
    reviews.updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    reviews.deleteOne.mockResolvedValue(1);

    stores.findOne.mockResolvedValue(null);
    stores.updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    users.updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
});

describe("createReview - authorization", () => {
    it("rejects with FORBIDDEN when the author is not the caller", async () => {
        asCaller("someone-else", "membro");

        await expect(
            createReview("store1", "store", "author-uid", AUTHOR, 5, "Ótimo")
        ).rejects.toThrow("FORBIDDEN");
        expect(reviews.insertOne).not.toHaveBeenCalled();
    });

    it("persists the review when the caller is the author", async () => {
        const id = await createReview("store1", "store", "author-uid", AUTHOR, 5, "Ótimo");

        expect(id).toBeTruthy();
        expect(reviews.insertOne).toHaveBeenCalledTimes(1);
        const inserted = (reviews.insertOne as Mock).mock.calls[0][0];
        expect(inserted._id).toBe(id);
        expect(inserted.authorId).toBe("author-uid");
        expect(inserted.targetId).toBe("store1");
        expect(typeof inserted.createdAt).toBe("string");
        expect(typeof inserted.updatedAt).toBe("string");
    });

    it("rejects when the author already reviewed the target", async () => {
        reviews.findOne.mockResolvedValueOnce({
            _id: "existing",
            authorId: "author-uid",
            targetId: "store1",
            targetType: "store",
        });

        await expect(
            createReview("store1", "store", "author-uid", AUTHOR, 5, "Again")
        ).rejects.toThrow("Você já avaliou este item.");
        expect(reviews.insertOne).not.toHaveBeenCalled();
    });
});

describe("rating denormalization", () => {
    it("recomputes avg+count and writes them to the store target in MongoDB", async () => {
        reviews.find.mockResolvedValue([{ rating: 4 }, { rating: 5 }]);
        stores.findOne.mockResolvedValue({ _id: "store1", owner: { uid: "store-owner" } });

        await createReview("store1", "store", "author-uid", AUTHOR, 5, "Ótimo");

        expect(stores.updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (stores.updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: "store1" });
        expect(update).toEqual({ $set: { rating_avg: 4.5, rating_count: 2 } });
        expect(users.updateOne).not.toHaveBeenCalled();
    });

    it("recomputes and writes to the instructor's users document", async () => {
        reviews.find.mockResolvedValue([{ rating: 3 }, { rating: 4 }, { rating: 5 }]);

        await createReview("instructor-uid", "instructor", "author-uid", AUTHOR, 4, "Bom");

        expect(users.updateOne).toHaveBeenCalledTimes(1);
        const [filter, update] = (users.updateOne as Mock).mock.calls[0];
        expect(filter).toEqual({ _id: "instructor-uid" });
        expect(update).toEqual({ $set: { rating_avg: 4, rating_count: 3 } });
        expect(stores.updateOne).not.toHaveBeenCalled();
    });

    it("getReviewStats aggregates avg, count and distribution from reviews", async () => {
        reviews.find.mockResolvedValue([{ rating: 5 }, { rating: 5 }, { rating: 2 }]);

        const stats = await getReviewStats("store1", "store");

        expect(stats.rating_count).toBe(3);
        expect(stats.rating_avg).toBe(4);
        expect(stats.rating_distribution).toEqual({ 1: 0, 2: 1, 3: 0, 4: 0, 5: 2 });
    });
});

describe("createReview - notification to target owner", () => {
    it("notifies the store owner with the mirrored payload", async () => {
        stores.findOne.mockResolvedValue({ _id: "store1", owner: { uid: "store-owner" } });

        await createReview("store1", "store", "author-uid", AUTHOR, 5, "Ótimo");

        expect(dispatchNotification).toHaveBeenCalledTimes(1);
        const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
        expect(payload.userId).toBe("store-owner");
        expect(payload.type).toBe("new_review");
        expect(payload.title).toBe("Nova avaliação recebida");
        expect(payload.message).toContain("Maria");
        expect(payload.message).toContain("★★★★★");
        expect(payload.link).toBe("/marketplace");
        expect(payload.metadata).toMatchObject({
            targetId: "store1",
            targetType: "store",
            rating: "5",
            authorName: "Maria",
        });
        expect(payload.dedupeKey).toMatch(/^review:/);
    });

    it("resolves the store owner from ownerId when owner.uid is absent", async () => {
        stores.findOne.mockResolvedValue({ _id: "store1", ownerId: "legacy-owner" });

        await createReview("store1", "store", "author-uid", AUTHOR, 4, "Bom");

        const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
        expect(payload.userId).toBe("legacy-owner");
    });

    it("notifies the instructor (target id is the instructor userId)", async () => {
        await createReview("instructor-uid", "instructor", "author-uid", AUTHOR, 5, "Excelente");

        expect(dispatchNotification).toHaveBeenCalledTimes(1);
        const payload = (vi.mocked(dispatchNotification) as unknown as Mock).mock.calls[0][0];
        expect(payload.userId).toBe("instructor-uid");
    });

    it("does not notify when the store owner cannot be resolved", async () => {
        stores.findOne.mockResolvedValue(null);

        await createReview("store1", "store", "author-uid", AUTHOR, 5, "Ótimo");

        expect(dispatchNotification).not.toHaveBeenCalled();
    });

    it("still succeeds when notification dispatch throws (best-effort)", async () => {
        stores.findOne.mockResolvedValue({ _id: "store1", owner: { uid: "store-owner" } });
        (vi.mocked(dispatchNotification) as unknown as Mock).mockRejectedValue(new Error("resend down"));

        await expect(
            createReview("store1", "store", "author-uid", AUTHOR, 5, "Ótimo")
        ).resolves.toBeTruthy();
        expect(reviews.insertOne).toHaveBeenCalledTimes(1);
    });
});

describe("updateReview / deleteReview - authorization", () => {
    it("updateReview rejects a non-author non-admin caller", async () => {
        reviews.findOne.mockResolvedValue({
            _id: "r1",
            authorId: "owner-uid",
            targetId: "store1",
            targetType: "store",
        });
        asCaller("intruder", "membro");

        await expect(updateReview("r1", 3, "changed")).rejects.toThrow("FORBIDDEN");
        expect(reviews.updateOne).not.toHaveBeenCalled();
    });

    it("updateReview recomputes the target rating for the author", async () => {
        reviews.findOne.mockResolvedValue({
            _id: "r1",
            authorId: "author-uid",
            targetId: "store1",
            targetType: "store",
        });
        reviews.find.mockResolvedValue([{ rating: 2 }]);

        await updateReview("r1", 2, "meh");

        expect(reviews.updateOne).toHaveBeenCalledTimes(1);
        expect(stores.updateOne).toHaveBeenCalledWith(
            { _id: "store1" },
            { $set: { rating_avg: 2, rating_count: 1 } }
        );
    });

    it("deleteReview rejects a non-author non-admin caller", async () => {
        reviews.findOne.mockResolvedValue({
            _id: "r1",
            authorId: "owner-uid",
            targetId: "store1",
            targetType: "store",
        });
        asCaller("intruder", "membro");

        await expect(deleteReview("r1")).rejects.toThrow("FORBIDDEN");
        expect(reviews.deleteOne).not.toHaveBeenCalled();
    });

    it("deleteReview allows an administrator and recomputes the rating", async () => {
        reviews.findOne.mockResolvedValue({
            _id: "r1",
            authorId: "owner-uid",
            targetId: "store1",
            targetType: "store",
        });
        reviews.find.mockResolvedValue([]);
        asCaller("admin-uid", "administrador");

        await deleteReview("r1");

        expect(reviews.deleteOne).toHaveBeenCalledTimes(1);
        expect(stores.updateOne).toHaveBeenCalledWith(
            { _id: "store1" },
            { $set: { rating_avg: 0, rating_count: 0 } }
        );
    });
});
