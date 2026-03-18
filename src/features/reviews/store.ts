import { create } from "zustand";
import { Review, ReviewStats, ReviewTargetType } from "@/types/review";
import type { OwnerRef } from "@/types/user";
import * as services from "./services";

interface ReviewsState {
    reviews: Review[];
    userReview: Review | null;
    stats: ReviewStats | null;
    loading: boolean;
    loadingUserReview: boolean;
    submitting: boolean;
    error: string | null;

    fetchReviews: (targetId: string, targetType: ReviewTargetType) => Promise<void>;
    fetchUserReview: (userId: string, targetId: string, targetType: ReviewTargetType) => Promise<void>;
    fetchStats: (targetId: string, targetType: ReviewTargetType) => Promise<void>;
    createReview: (
        targetId: string,
        targetType: ReviewTargetType,
        authorId: string,
        author: OwnerRef,
        rating: number,
        comment: string,
        parentDocId?: string
    ) => Promise<void>;
    updateReview: (reviewId: string, rating: number, comment: string, parentDocId?: string) => Promise<void>;
    deleteReview: (reviewId: string, parentDocId?: string) => Promise<void>;
    reset: () => void;
}

export const useReviewsStore = create<ReviewsState>((set, get) => ({
    reviews: [],
    userReview: null,
    stats: null,
    loading: false,
    loadingUserReview: false,
    submitting: false,
    error: null,

    fetchReviews: async (targetId, targetType) => {
        set({ loading: true, error: null });
        try {
            const reviews = await services.getReviewsForTarget(targetId, targetType);
            set({ reviews, loading: false });
        } catch (error) {
            set({ error: (error as Error).message, loading: false });
        }
    },

    fetchUserReview: async (userId, targetId, targetType) => {
        set({ loadingUserReview: true });
        try {
            const userReview = await services.getUserReviewForTarget(userId, targetId, targetType);
            set({ userReview, loadingUserReview: false });
        } catch {
            set({ userReview: null, loadingUserReview: false });
        }
    },

    fetchStats: async (targetId, targetType) => {
        try {
            const stats = await services.getReviewStats(targetId, targetType);
            set({ stats });
        } catch {
            set({ stats: null });
        }
    },

    createReview: async (targetId, targetType, authorId, author, rating, comment, parentDocId) => {
        set({ submitting: true, error: null });
        try {
            await services.createReview(targetId, targetType, authorId, author, rating, comment, parentDocId);
            await Promise.all([
                get().fetchReviews(targetId, targetType),
                get().fetchStats(targetId, targetType),
                get().fetchUserReview(authorId, targetId, targetType)
            ]);
            set({ submitting: false });
        } catch (error) {
            set({ error: (error as Error).message, submitting: false });
            throw error;
        }
    },

    updateReview: async (reviewId, rating, comment, parentDocId) => {
        set({ submitting: true, error: null });
        try {
            const userReview = get().userReview;
            await services.updateReview(reviewId, rating, comment, parentDocId);
            if (userReview) {
                await Promise.all([
                    get().fetchReviews(userReview.targetId, userReview.targetType),
                    get().fetchStats(userReview.targetId, userReview.targetType)
                ]);
            }
            set({ submitting: false });
        } catch (error) {
            set({ error: (error as Error).message, submitting: false });
            throw error;
        }
    },

    deleteReview: async (reviewId, parentDocId) => {
        set({ submitting: true, error: null });
        try {
            const userReview = get().userReview;
            await services.deleteReview(reviewId, parentDocId);
            if (userReview) {
                await Promise.all([
                    get().fetchReviews(userReview.targetId, userReview.targetType),
                    get().fetchStats(userReview.targetId, userReview.targetType)
                ]);
            }
            set({ userReview: null, submitting: false });
        } catch (error) {
            set({ error: (error as Error).message, submitting: false });
            throw error;
        }
    },

    reset: () => {
        set({
            reviews: [],
            userReview: null,
            stats: null,
            loading: false,
            loadingUserReview: false,
            submitting: false,
            error: null,
        });
    },
}));
