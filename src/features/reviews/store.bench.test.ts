import { describe, it, expect, vi } from "vitest";
import { useReviewsStore } from "./store";
import * as services from "./services";

vi.mock("./services", () => ({
    createReview: vi.fn().mockResolvedValue(undefined),
    getReviewsForTarget: vi.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return [];
    }),
    getReviewStats: vi.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return {
            rating_avg: 5,
            rating_count: 1,
            rating_distribution: {
                1: 0,
                2: 0,
                3: 0,
                4: 0,
                5: 1,
            },
        };
    }),
    getUserReviewForTarget: vi.fn().mockImplementation(async () => {
        await new Promise(resolve => setTimeout(resolve, 100));
        return { id: '1' };
    }),
}));

describe("store benchmark", () => {
    it("should measure createReview time", async () => {
        const store = useReviewsStore.getState();
        const start = Date.now();
        await store.createReview('targetId', 'course', 'authorId', {} as any, 5, 'comment');
        const end = Date.now();
        console.log(`createReview time: ${end - start}ms`);
        expect(true).toBe(true);
    });
});
