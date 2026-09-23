import { describe, it, expect, vi, beforeEach, type Mock } from "vitest";

const {
    findOne,
    find,
    insertOne,
    updateOne,
    deleteOne,
    count,
    requireUser,
} = vi.hoisted(() => ({
    findOne: vi.fn(),
    find: vi.fn(),
    insertOne: vi.fn(),
    updateOne: vi.fn(),
    deleteOne: vi.fn(),
    count: vi.fn(),
    requireUser: vi.fn(),
}));

vi.mock("@/lib/mongodb", () => ({
    mongoDb: {
        collection: () => ({
            findOne,
            find,
            insertOne,
            updateOne,
            deleteOne,
            count,
        }),
    },
}));

vi.mock("@/lib/auth/server", () => ({
    requireUser,
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        debug: vi.fn(),
    }),
}));

import {
    createPurchase,
    getPurchase,
    getUserPurchases,
    getUserSales,
    updatePurchaseStatus,
    addItemsToPurchase,
} from "./services";

const BUYER = { uid: "buyer1", email: "buyer@example.com", role: "membro" as const };
const OTHER = { uid: "other", email: "other@example.com", role: "membro" as const };
const ADMIN = { uid: "admin", email: "admin@example.com", role: "administrador" as const };

function makeDoc(overrides: Record<string, unknown> = {}) {
    return {
        _id: "p1",
        buyerId: "buyer1",
        sellerId: "seller1",
        sellerName: "Seller One",
        storeId: "store1",
        storeName: "Store One",
        items: [{ productId: "prod1", productName: "Produto", quantity: 2, price: 10 }],
        totalValue: 20,
        status: "completed",
        paymentMethod: "pix",
        purchaseDate: "2024-01-03T00:00:00.000Z",
        expectedDeliveryDate: "2024-01-10T00:00:00.000Z",
        actualDeliveryDate: null,
        createdAt: "2024-01-01T00:00:00.000Z",
        updatedAt: "2024-01-02T00:00:00.000Z",
        ...overrides,
    };
}

function baseCreateInput(overrides: Record<string, unknown> = {}) {
    return {
        buyerId: "buyer1",
        sellerId: "seller1",
        sellerName: "Seller One",
        storeId: "store1",
        storeName: "Store One",
        items: [{ productId: "prod1", productName: "Produto", quantity: 1, price: 0 }],
        totalValue: 0,
        paymentMethod: "pix" as const,
        ...overrides,
    };
}

beforeEach(() => {
    vi.clearAllMocks();
    insertOne.mockResolvedValue("p1");
    updateOne.mockResolvedValue({ matchedCount: 1, modifiedCount: 1 });
    find.mockResolvedValue([]);
    findOne.mockResolvedValue(null);
});

describe("getPurchase (participant only)", () => {
    it("maps _id->id and ISO strings -> Date instances", async () => {
        requireUser.mockResolvedValue(BUYER);
        findOne.mockResolvedValue(makeDoc());

        const purchase = await getPurchase("p1");

        expect(purchase).not.toBeNull();
        expect(purchase!.id).toBe("p1");
        expect(purchase).not.toHaveProperty("_id");
        expect(purchase!.buyerId).toBe("buyer1");
        expect(purchase!.totalValue).toBe(20);
        expect(purchase!.purchaseDate).toBeInstanceOf(Date);
        expect(purchase!.purchaseDate.toISOString()).toBe("2024-01-03T00:00:00.000Z");
        expect(purchase!.expectedDeliveryDate).toBeInstanceOf(Date);
        expect(purchase!.actualDeliveryDate).toBeUndefined();
        expect(purchase!.createdAt).toBeInstanceOf(Date);
        expect(purchase!.updatedAt).toBeInstanceOf(Date);
        expect(requireUser).toHaveBeenCalled();
    });

    it("rejects a caller who is neither the buyer nor the seller", async () => {
        requireUser.mockResolvedValue(OTHER);
        findOne.mockResolvedValue(makeDoc());

        await expect(getPurchase("p1")).rejects.toThrow("FORBIDDEN");
    });

    it("lets an administrator read any purchase", async () => {
        requireUser.mockResolvedValue(ADMIN);
        findOne.mockResolvedValue(makeDoc());

        expect((await getPurchase("p1"))!.id).toBe("p1");
    });

    it("throws when the doc is missing", async () => {
        requireUser.mockResolvedValue(BUYER);
        findOne.mockResolvedValue(null);
        await expect(getPurchase("nope")).rejects.toThrow("Purchase not found");
    });
});

describe("updatePurchaseStatus / addItemsToPurchase (authz)", () => {
    it("refuses a status change from an unrelated user", async () => {
        requireUser.mockResolvedValue(OTHER);
        findOne.mockResolvedValue(makeDoc());

        await expect(updatePurchaseStatus("p1", "completed")).rejects.toThrow("FORBIDDEN");
        expect(updateOne).not.toHaveBeenCalled();
    });

    it("refuses added items from the buyer — items change the total, so it is the seller's call", async () => {
        requireUser.mockResolvedValue(BUYER);
        findOne.mockResolvedValue(makeDoc());

        await expect(
            addItemsToPurchase("p1", [
                { productId: "x", title: "x", price: 5, quantity: 1 } as never,
            ])
        ).rejects.toThrow("FORBIDDEN");
        expect(updateOne).not.toHaveBeenCalled();
    });
});

describe("getUserPurchases (self-or-admin)", () => {
    it("allows the buyer to read their own purchases and maps them", async () => {
        requireUser.mockResolvedValue(BUYER);
        find.mockResolvedValue([makeDoc(), makeDoc({ _id: "p2" })]);

        const result = await getUserPurchases("buyer1");

        expect(find).toHaveBeenCalledTimes(1);
        const [filter] = (find as Mock).mock.calls[0];
        expect(filter).toEqual({ buyerId: "buyer1" });
        expect(result).toHaveLength(2);
        expect(result[0].id).toBe("p1");
        expect(result[1].id).toBe("p2");
        expect(result[0].purchaseDate).toBeInstanceOf(Date);
    });

    it("allows an administrator to read another user's purchases", async () => {
        requireUser.mockResolvedValue(ADMIN);
        find.mockResolvedValue([makeDoc()]);

        const result = await getUserPurchases("buyer1");

        expect(result).toHaveLength(1);
        expect(find).toHaveBeenCalledTimes(1);
    });

    it("rejects a different non-admin caller (FORBIDDEN) and does NOT read", async () => {
        requireUser.mockResolvedValue(OTHER);

        await expect(getUserPurchases("buyer1")).rejects.toThrow("FORBIDDEN");
        expect(find).not.toHaveBeenCalled();
    });
});

describe("getUserSales (self-or-admin)", () => {
    it("allows the seller to read their own sales", async () => {
        requireUser.mockResolvedValue({ uid: "seller1", role: "membro" });
        find.mockResolvedValue([makeDoc()]);

        const result = await getUserSales("seller1");

        const [filter] = (find as Mock).mock.calls[0];
        expect(filter).toEqual({ sellerId: "seller1" });
        expect(result).toHaveLength(1);
    });

    it("rejects a different non-admin caller (FORBIDDEN) and does NOT read", async () => {
        requireUser.mockResolvedValue(OTHER);

        await expect(getUserSales("seller1")).rejects.toThrow("FORBIDDEN");
        expect(find).not.toHaveBeenCalled();
    });
});

describe("createPurchase (caller must be buyer)", () => {
    it("creates the purchase when the caller is the buyer", async () => {
        requireUser.mockResolvedValue(BUYER);

        const id = await createPurchase(baseCreateInput());

        expect(typeof id).toBe("string");
        expect(id.length).toBeGreaterThan(0);
        expect(insertOne).toHaveBeenCalledTimes(1);
        const [doc] = (insertOne as Mock).mock.calls[0];
        expect(doc._id).toBe(id);
        expect(typeof doc._id).toBe("string");
        expect(doc.buyerId).toBe("buyer1");
        expect(doc.status).toBe("completed");
        // ISO timestamps
        expect(typeof doc.createdAt).toBe("string");
        expect(typeof doc.updatedAt).toBe("string");
        expect(typeof doc.purchaseDate).toBe("string");
        expect(new Date(doc.createdAt).toISOString()).toBe(doc.createdAt);
    });

    it("stores expectedDeliveryDate as an ISO string when provided", async () => {
        requireUser.mockResolvedValue(BUYER);
        const expected = new Date("2024-05-01T00:00:00.000Z");

        await createPurchase(baseCreateInput({ expectedDeliveryDate: expected }));

        const [doc] = (insertOne as Mock).mock.calls[0];
        expect(doc.expectedDeliveryDate).toBe("2024-05-01T00:00:00.000Z");
    });

    it("rejects (FORBIDDEN) when the caller is not the buyer and does NOT insert", async () => {
        requireUser.mockResolvedValue(OTHER);

        await expect(createPurchase(baseCreateInput({ buyerId: "buyer1" }))).rejects.toThrow(
            "FORBIDDEN"
        );
        expect(insertOne).not.toHaveBeenCalled();
    });

    it("rejects when buyer equals seller (own store) and does NOT insert", async () => {
        requireUser.mockResolvedValue({ uid: "buyer1", role: "membro" });

        await expect(
            createPurchase(baseCreateInput({ buyerId: "buyer1", sellerId: "buyer1" }))
        ).rejects.toThrow("própria loja");
        expect(insertOne).not.toHaveBeenCalled();
    });

    it("rejects when unauthenticated (requireUser throws) and does NOT insert", async () => {
        requireUser.mockRejectedValue(new Error("UNAUTHENTICATED"));

        await expect(createPurchase(baseCreateInput())).rejects.toThrow("UNAUTHENTICATED");
        expect(insertOne).not.toHaveBeenCalled();
    });
});
