import { describe, it, vi, beforeEach } from 'vitest';
import { useReviewsStore } from './store';
import { OwnerRef } from '@/types/user';

vi.mock('./services', () => ({
    getReviewsForTarget: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return [];
    }),
    getUserReviewForTarget: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return { id: 'userReview1', targetId: 't1', targetType: 'course' };
    }),
    getReviewStats: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
        return { averageRating: 5, totalReviews: 1, countByRating: {} };
    }),
    createReview: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
    }),
    updateReview: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
    }),
    deleteReview: vi.fn(async () => {
        await new Promise(resolve => setTimeout(resolve, 50));
    }),
}));

describe('Performance Benchmark for useReviewsStore', () => {
    beforeEach(() => {
        useReviewsStore.getState().reset();
    });

    it('benchmarks createReview', async () => {
        const start = performance.now();
        await useReviewsStore.getState().createReview('t1', 'course', 'u1', {} as OwnerRef, 5, 'Great');
        const end = performance.now();
        console.log(`createReview took ${end - start} ms`);
    });

    it('benchmarks updateReview', async () => {
        useReviewsStore.setState({ userReview: { id: 'r1', targetId: 't1', targetType: 'course' } as unknown as import('@/types/review').Review });
        const start = performance.now();
        await useReviewsStore.getState().updateReview('r1', 4, 'Good');
        const end = performance.now();
        console.log(`updateReview took ${end - start} ms`);
    });

    it('benchmarks deleteReview', async () => {
        useReviewsStore.setState({ userReview: { id: 'r1', targetId: 't1', targetType: 'course' } as unknown as import('@/types/review').Review });
        const start = performance.now();
        await useReviewsStore.getState().deleteReview('r1');
        const end = performance.now();
        console.log(`deleteReview took ${end - start} ms`);
    });
});
