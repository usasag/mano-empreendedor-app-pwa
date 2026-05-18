import {
    collection,
    doc,
    addDoc,
    updateDoc,
    deleteDoc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    limit,
    serverTimestamp,
    runTransaction,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Review, ReviewTargetType, ReviewStats } from "@/types/review";
import type { OwnerRef } from "@/types/user";

const REVIEWS_COLLECTION = "reviews";

const TARGET_COLLECTIONS: Record<ReviewTargetType, string> = {
    store: "stores",
    product: "stores",
    mentor: "mentors",
    instructor: "users",
    course: "courses",
    lesson: "courses",
};

function isPermissionDeniedError(error: unknown): boolean {
    if (!(error instanceof Error)) return false;
    const message = error.message.toLowerCase();
    return message.includes("missing or insufficient permissions")
        || message.includes("permission-denied")
        || message.includes("insufficient permissions");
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
    const existingReview = await getUserReviewForTarget(authorId, targetId, targetType);
    if (existingReview) {
        throw new Error("Você já avaliou este item.");
    }

    const reviewData = {
        targetId,
        targetType,
        authorId,
        author,
        rating,
        comment,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, REVIEWS_COLLECTION), reviewData);

    try {
        await updateTargetRatingStats(targetId, targetType, parentDocId);
    } catch (error) {
        if (!isPermissionDeniedError(error)) {
            throw error;
        }
    }

    return docRef.id;
};

export const updateReview = async (
    reviewId: string,
    rating: number,
    comment: string,
    parentDocId?: string
): Promise<void> => {
    const reviewRef = doc(db, REVIEWS_COLLECTION, reviewId);
    const reviewSnap = await getDoc(reviewRef);
    
    if (!reviewSnap.exists()) {
        throw new Error("Avaliacao nao encontrada.");
    }

    const reviewData = reviewSnap.data() as Review;

    await updateDoc(reviewRef, {
        rating,
        comment,
        updatedAt: serverTimestamp(),
    });

    try {
        await updateTargetRatingStats(reviewData.targetId, reviewData.targetType, parentDocId);
    } catch (error) {
        if (!isPermissionDeniedError(error)) {
            throw error;
        }
    }
};

export const deleteReview = async (reviewId: string, parentDocId?: string): Promise<void> => {
    const reviewRef = doc(db, REVIEWS_COLLECTION, reviewId);
    const reviewSnap = await getDoc(reviewRef);
    
    if (!reviewSnap.exists()) {
        throw new Error("Avaliacao nao encontrada.");
    }

    const reviewData = reviewSnap.data() as Review;

    await deleteDoc(reviewRef);

    try {
        await updateTargetRatingStats(reviewData.targetId, reviewData.targetType, parentDocId);
    } catch (error) {
        if (!isPermissionDeniedError(error)) {
            throw error;
        }
    }
};

export const getReview = async (reviewId: string): Promise<Review | null> => {
    const docRef = doc(db, REVIEWS_COLLECTION, reviewId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Review;
    }
    return null;
};

export const getReviewsForTarget = async (
    targetId: string,
    targetType: ReviewTargetType,
    limitCount: number = 20
): Promise<Review[]> => {
    const q = query(
        collection(db, REVIEWS_COLLECTION),
        where("targetId", "==", targetId),
        where("targetType", "==", targetType),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Review[];
};

export const getUserReviewForTarget = async (
    userId: string,
    targetId: string,
    targetType: ReviewTargetType
): Promise<Review | null> => {
    const q = query(
        collection(db, REVIEWS_COLLECTION),
        where("authorId", "==", userId),
        where("targetId", "==", targetId),
        where("targetType", "==", targetType),
        limit(1)
    );
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const docSnap = querySnapshot.docs[0];
        return { id: docSnap.id, ...docSnap.data() } as Review;
    }
    return null;
};

export const getReviewStats = async (
    targetId: string,
    targetType: ReviewTargetType
): Promise<ReviewStats> => {
    const q = query(
        collection(db, REVIEWS_COLLECTION),
        where("targetId", "==", targetId),
        where("targetType", "==", targetType)
    );
    const querySnapshot = await getDocs(q);
    
    const reviews = querySnapshot.docs.map((doc) => doc.data() as Review);
    const count = reviews.length;
    
    if (count === 0) {
        return {
            rating_avg: 0,
            rating_count: 0,
            rating_distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
        };
    }

    const sum = reviews.reduce((acc, r) => acc + r.rating, 0);
    const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
    reviews.forEach((r) => {
        if (r.rating >= 1 && r.rating <= 5) {
            distribution[r.rating as 1 | 2 | 3 | 4 | 5]++;
        }
    });

    return {
        rating_avg: Math.round((sum / count) * 10) / 10,
        rating_count: count,
        rating_distribution: distribution,
    };
};

const updateTargetRatingStats = async (
    targetId: string,
    targetType: ReviewTargetType,
    parentDocId?: string
): Promise<void> => {
    const stats = await getReviewStats(targetId, targetType);

    await runTransaction(db, async (transaction) => {
        let targetRef;

        if (targetType === "product" && parentDocId) {
            targetRef = doc(db, "stores", parentDocId, "products", targetId);
        } else if (targetType === "lesson" && parentDocId) {
            targetRef = doc(db, "courses", parentDocId, "modules", targetId);
        } else {
            const collectionName = TARGET_COLLECTIONS[targetType];
            targetRef = doc(db, collectionName, targetId);
        }

        const targetSnap = await transaction.get(targetRef);
        if (targetSnap.exists()) {
            transaction.update(targetRef, {
                rating_avg: stats.rating_avg,
                rating_count: stats.rating_count,
            });
        }
    });
};

export const getReviewsByUser = async (userId: string): Promise<Review[]> => {
    const q = query(
        collection(db, REVIEWS_COLLECTION),
        where("authorId", "==", userId),
        orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Review[];
};
