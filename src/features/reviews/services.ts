"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth/server";
import { removeUndefined } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { dispatchNotification } from "@/features/notifications/dispatch";
import { Review, ReviewTargetType, ReviewStats } from "@/types/review";
import type { OwnerRef } from "@/types/user";

const log = createLogger("reviews");

const REVIEWS_COLLECTION = "reviews";

/**
 * Mongo-backed target collections that carry denormalized rating stats.
 * Only these are recomputed on the write path — the previous Firestore
 * transaction silently no-oped for these targets, which this fixes.
 */
const RATING_TARGET_COLLECTIONS: Partial<Record<ReviewTargetType, string>> = {
    store: "stores",
    instructor: "users",
};

/** Labels used in review notifications (originally from the Firestore trigger). */
const TARGET_LABELS: Record<ReviewTargetType, string> = {
    store: "loja",
    product: "produto",
    mentor: "perfil de mentor",
    instructor: "perfil de instrutor",
    course: "curso",
    lesson: "aula",
};

type ReviewDoc = Omit<Review, "id" | "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

interface StoreOwnerDoc {
    _id: string;
    owner?: { uid?: string };
    ownerId?: string;
}

function mapReview(doc: ReviewDoc): Review {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id } as unknown as Review;
}

export const createReview = async (
    targetId: string,
    targetType: ReviewTargetType,
    authorId: string,
    author: OwnerRef,
    rating: number,
    comment: string,
    parentDocId?: string
): Promise<string> => {
    const caller = await requireUser();
    if (caller.uid !== authorId) {
        log.warn(`Rejected review: caller=${caller.uid} tried to author as ${authorId}`);
        throw new Error("FORBIDDEN");
    }

    const existingReview = await getUserReviewForTarget(authorId, targetId, targetType);
    if (existingReview) {
        throw new Error("Você já avaliou este item.");
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(REVIEWS_COLLECTION).insertOne(
        removeUndefined({
            _id: id,
            targetId,
            targetType,
            authorId,
            author,
            rating,
            comment,
            createdAt: now,
            updatedAt: now,
        })
    );

    await recomputeTargetRating(targetId, targetType);
    await notifyTargetOwner({ targetId, targetType, author, rating, reviewId: id });

    return id;
};

export const updateReview = async (
    reviewId: string,
    rating: number,
    comment: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    parentDocId?: string
): Promise<void> => {
    const caller = await requireUser();
    const doc = await mongoDb.collection<ReviewDoc>(REVIEWS_COLLECTION).findOne({ _id: reviewId });
    if (!doc) {
        throw new Error("Avaliação não encontrada.");
    }
    if (caller.uid !== doc.authorId && caller.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }

    await mongoDb.collection(REVIEWS_COLLECTION).updateOne(
        { _id: reviewId },
        { $set: { rating, comment, updatedAt: new Date().toISOString() } }
    );

    await recomputeTargetRating(doc.targetId, doc.targetType);
};

export const deleteReview = async (
    reviewId: string,
    // eslint-disable-next-line @typescript-eslint/no-unused-vars
    parentDocId?: string
): Promise<void> => {
    const caller = await requireUser();
    const doc = await mongoDb.collection<ReviewDoc>(REVIEWS_COLLECTION).findOne({ _id: reviewId });
    if (!doc) {
        throw new Error("Avaliação não encontrada.");
    }
    if (caller.uid !== doc.authorId && caller.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }

    await mongoDb.collection(REVIEWS_COLLECTION).deleteOne({ _id: reviewId });

    await recomputeTargetRating(doc.targetId, doc.targetType);
};

export const getReview = async (reviewId: string): Promise<Review | null> => {
    const doc = await mongoDb.collection<ReviewDoc>(REVIEWS_COLLECTION).findOne({ _id: reviewId });
    return doc ? mapReview(doc) : null;
};

export const getReviewsForTarget = async (
    targetId: string,
    targetType: ReviewTargetType,
    limitCount: number = 20
): Promise<Review[]> => {
    const docs = await mongoDb.collection<ReviewDoc>(REVIEWS_COLLECTION).find(
        { targetId, targetType },
        { sort: { createdAt: -1 }, limit: limitCount }
    );
    return docs.map(mapReview);
};

export const getUserReviewForTarget = async (
    userId: string,
    targetId: string,
    targetType: ReviewTargetType
): Promise<Review | null> => {
    const doc = await mongoDb
        .collection<ReviewDoc>(REVIEWS_COLLECTION)
        .findOne({ authorId: userId, targetId, targetType });
    return doc ? mapReview(doc) : null;
};

export const getReviewStats = async (
    targetId: string,
    targetType: ReviewTargetType
): Promise<ReviewStats> => {
    return computeStats(targetId, targetType);
};

export const getReviewsByUser = async (userId: string): Promise<Review[]> => {
    const docs = await mongoDb
        .collection<ReviewDoc>(REVIEWS_COLLECTION)
        .find({ authorId: userId }, { sort: { createdAt: -1 }, limit: 100000 });
    return docs.map(mapReview);
};

/** Aggregate rating stats for a target straight from the reviews collection. */
async function computeStats(targetId: string, targetType: ReviewTargetType): Promise<ReviewStats> {
    const reviews = await mongoDb
        .collection<ReviewDoc>(REVIEWS_COLLECTION)
        .find({ targetId, targetType }, { limit: 100000 });

    const count = reviews.length;
    const distribution: Record<1 | 2 | 3 | 4 | 5, number> = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };

    if (count === 0) {
        return { rating_avg: 0, rating_count: 0, rating_distribution: distribution };
    }

    let sum = 0;
    for (const r of reviews) {
        sum += r.rating || 0;
        if (r.rating >= 1 && r.rating <= 5) {
            distribution[r.rating as 1 | 2 | 3 | 4 | 5]++;
        }
    }

    return {
        rating_avg: Math.round((sum / count) * 10) / 10,
        rating_count: count,
        rating_distribution: distribution,
    };
}

/**
 * Recompute the target's rating_avg/rating_count from the reviews collection
 * and write it back onto the target document in MongoDB. Only Mongo-backed
 * targets (stores, instructor users) are written; other target types are
 * skipped until their collections migrate.
 */
async function recomputeTargetRating(targetId: string, targetType: ReviewTargetType): Promise<void> {
    const collectionName = RATING_TARGET_COLLECTIONS[targetType];
    if (!collectionName) return;

    const stats = await computeStats(targetId, targetType);
    await mongoDb.collection(collectionName).updateOne(
        { _id: targetId },
        { $set: { rating_avg: stats.rating_avg, rating_count: stats.rating_count } }
    );
}

/** Resolve the user who owns the reviewed target (store owner or instructor). */
async function resolveTargetOwnerId(
    targetId: string,
    targetType: ReviewTargetType
): Promise<string | undefined> {
    switch (targetType) {
        case "store": {
            const store = await mongoDb.collection<StoreOwnerDoc>("stores").findOne({ _id: targetId });
            return store?.owner?.uid || store?.ownerId;
        }
        case "instructor":
            return targetId;
        default:
            return undefined;
    }
}

/**
 * Write-path notification for new reviews (replaced the Firestore trigger): notify
 * the reviewed target's owner. Best-effort — a notification failure must never
 * fail the review write.
 */
async function notifyTargetOwner(params: {
    targetId: string;
    targetType: ReviewTargetType;
    author: OwnerRef;
    rating: number;
    reviewId: string;
}): Promise<void> {
    try {
        const ownerId = await resolveTargetOwnerId(params.targetId, params.targetType);
        if (!ownerId) return;

        const authorName = params.author?.displayName || "Alguém";
        const targetLabel = TARGET_LABELS[params.targetType] || params.targetType;
        const safeRating = Math.max(0, Math.min(5, Number(params.rating) || 0));
        const stars = "★".repeat(safeRating) + "☆".repeat(5 - safeRating);

        await dispatchNotification({
            userId: ownerId,
            type: "new_review",
            title: "Nova avaliação recebida",
            message: `${authorName} avaliou sua ${targetLabel} com ${stars} (${safeRating}/5).`,
            titleEn: "New review received",
            messageEn: `${authorName} reviewed your ${targetLabel} with ${stars} (${safeRating}/5).`,
            link: params.targetType === "course" ? `/learn/${params.targetId}` : `/marketplace`,
            metadata: {
                targetId: params.targetId,
                targetType: params.targetType,
                rating: String(safeRating),
                authorName,
            },
            dedupeKey: `review:${params.reviewId}`,
        });
    } catch (err) {
        log.error("Failed to dispatch review-created notification:", err);
    }
}
