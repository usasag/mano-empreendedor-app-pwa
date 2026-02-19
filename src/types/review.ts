import type { OwnerRef } from "./user";

export type ReviewTargetType = "store" | "product" | "mentor" | "instructor" | "course" | "lesson";

export interface Review {
    id: string;
    targetId: string;
    targetType: ReviewTargetType;
    authorId: string;
    author: OwnerRef;
    rating: number;
    comment: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface ReviewStats {
    rating_avg: number;
    rating_count: number;
    rating_distribution: {
        1: number;
        2: number;
        3: number;
        4: number;
        5: number;
    };
}
