import { describe, it, expect, vi, beforeEach } from "vitest";
import { getAdminCollectionCounts } from "./counts";

/** Every (collection, filter) pair the service asked the database for. */
let asked: Array<[string, object]> = [];
/** What each pair answers, keyed "collection|filter". */
let answers: Record<string, number> = {};

vi.mock("@/lib/mongodb", () => ({
    mongoDb: {
        collection: (name: string) => ({
            count: async (filter: object = {}) => {
                asked.push([name, filter]);
                return answers[`${name}|${JSON.stringify(filter)}`] ?? 0;
            },
        }),
    },
}));

const requireAdmin = vi.fn();
vi.mock("@/lib/auth/server", () => ({
    requireAdmin: () => requireAdmin(),
}));

const ALL = JSON.stringify({});

beforeEach(() => {
    vi.clearAllMocks();
    asked = [];
    answers = {};
    requireAdmin.mockResolvedValue({ uid: "admin1", role: "administrador" });
});

describe("getAdminCollectionCounts", () => {
    it("refuses a caller who is not an administrator", async () => {
        requireAdmin.mockRejectedValue(new Error("FORBIDDEN"));

        await expect(getAdminCollectionCounts()).rejects.toThrow("FORBIDDEN");
        expect(asked).toEqual([]);
    });

    it("asks each collection exactly what it should, and nothing else", async () => {
        await getAdminCollectionCounts();

        // Pinned as pairs: asserting a filter merely "appears somewhere" would
        // still pass if the pending-mentorship filter were applied to products.
        expect(new Set(asked.map(([name, filter]) => `${name}|${JSON.stringify(filter)}`))).toEqual(
            new Set([
                `stores|${ALL}`,
                `stores|${JSON.stringify({ status: "pending_registration" })}`,
                `stores|${JSON.stringify({ status: "pending_review" })}`,
                `courses|${ALL}`,
                `courses|${JSON.stringify({ status: "pending_registration" })}`,
                `courses|${JSON.stringify({ status: "pending_review" })}`,
                `products|${ALL}`,
                `support_tickets|${ALL}`,
                `support_tickets|${JSON.stringify({ status: { $in: ["aberto", "em_analise"] } })}`,
                `events|${ALL}`,
                `resources|${ALL}`,
                `tutorials|${ALL}`,
                `platforms|${ALL}`,
                `mentorship_requests|${ALL}`,
                `mentorship_requests|${JSON.stringify({ status: "pending" })}`,
                `users|${ALL}`,
            ])
        );
    });

    it("counts whole collections, not a page of them", async () => {
        // The bug: the badge read 20, then 40, then 60 as the administrator
        // pressed "ver mais". A count carries no limit and no cursor.
        await getAdminCollectionCounts();

        for (const [, filter] of asked) {
            expect(filter).not.toHaveProperty("limit");
            expect(filter).not.toHaveProperty("beforeCreatedAt");
            expect(filter).not.toHaveProperty("createdAt");
        }
    });

    it("reports every field from its own query, with none crossed over", async () => {
        // Distinct values everywhere, so swapping any two positions in the
        // destructuring fails this test.
        answers = {
            [`stores|${ALL}`]: 11,
            [`stores|${JSON.stringify({ status: "pending_registration" })}`]: 12,
            [`stores|${JSON.stringify({ status: "pending_review" })}`]: 13,
            [`courses|${ALL}`]: 21,
            [`courses|${JSON.stringify({ status: "pending_registration" })}`]: 22,
            [`courses|${JSON.stringify({ status: "pending_review" })}`]: 23,
            [`products|${ALL}`]: 31,
            [`support_tickets|${ALL}`]: 41,
            [`support_tickets|${JSON.stringify({ status: { $in: ["aberto", "em_analise"] } })}`]: 42,
            [`events|${ALL}`]: 51,
            [`resources|${ALL}`]: 61,
            [`tutorials|${ALL}`]: 71,
            [`platforms|${ALL}`]: 81,
            [`mentorship_requests|${ALL}`]: 91,
            [`mentorship_requests|${JSON.stringify({ status: "pending" })}`]: 92,
            [`users|${ALL}`]: 131,
        };

        expect(await getAdminCollectionCounts()).toEqual({
            stores: 11,
            storesPendingRegistration: 12,
            storesPendingReview: 13,
            courses: 21,
            coursesPendingRegistration: 22,
            coursesPendingReview: 23,
            products: 31,
            tickets: 41,
            ticketsOpen: 42,
            events: 51,
            resources: 61,
            tutorials: 71,
            platforms: 81,
            mentorshipRequests: 91,
            mentorshipRequestsPending: 92,
            users: 131,
        });
    });

    it("never scans the audit log, which grows without bound", async () => {
        await getAdminCollectionCounts();

        expect(asked.map(([name]) => name)).not.toContain("audit_logs");
    });
});
