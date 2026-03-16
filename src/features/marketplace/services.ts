import {
    collection,
    collectionGroup,
    doc,
    addDoc,
    updateDoc,
    deleteDoc,
    getDoc,
    getDocs,
    getCountFromServer,
    query,
    where,
    orderBy,
    limit,
    serverTimestamp,
    increment,
    QueryConstraint,
} from "firebase/firestore";
import {
    ref,
    uploadBytes,
    getDownloadURL,
} from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { Store, StoreStatus, Product } from "@/types/store";
import type { OwnerRef } from "@/types/user";
import { removeUndefined, toJSDate } from "@/lib/utils";

const STORES_COLLECTION = "stores";
const PRODUCTS_SUBCOLLECTION = "products";

// --- Storage Services ---

export const uploadImage = async (
    file: File,
    path: string
): Promise<string> => {
    const storageRef = ref(storage, path);
    await uploadBytes(storageRef, file);
    return getDownloadURL(storageRef);
};

// --- Store Services ---

/**
 * Stage 1: Register a store application (3 fields + owner snapshot).
 * Status starts as "pending_registration".
 */
export const registerStore = async (
    userId: string,
    data: {
        name: string;
        goal: string;
        categories: string[];
        owner: OwnerRef;
    }
): Promise<string> => {
    const storeData = {
        ownerId: userId,
        owner: data.owner,
        name: data.name,
        goal: data.goal,
        categories: data.categories,
        description: "",
        region: "",
        whatsappPhone: "",
        status: "pending_registration" as StoreStatus,
        rating_avg: 0,
        rating_count: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, STORES_COLLECTION), storeData);
    return docRef.id;
};

export const updateStore = async (
    storeId: string,
    data: Partial<Store>
): Promise<void> => {
    const docRef = doc(db, STORES_COLLECTION, storeId);
    await updateDoc(docRef, removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));
};

export const getStore = async (storeId: string): Promise<Store | null> => {
    const docRef = doc(db, STORES_COLLECTION, storeId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as Store;
    }
    return null;
};

export const getStoreByOwner = async (ownerId: string): Promise<Store | null> => {
    const q = query(
        collection(db, STORES_COLLECTION),
        where("ownerId", "==", ownerId),
        orderBy("createdAt", "desc"),
        limit(1)
    );
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const docSnap = querySnapshot.docs[0];
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as Store;
    }
    return null;
};

/** Return ALL stores owned by a given user, ordered newest-first. */
export const getStoresByOwner = async (ownerId: string): Promise<Store[]> => {
    const q = query(
        collection(db, STORES_COLLECTION),
        where("ownerId", "==", ownerId),
        orderBy("createdAt", "desc"),
        limit(100)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as Store;
    });
};

export const listStores = async (
    filters?: { region?: string; category?: string },
    limitCount: number = 20
): Promise<Store[]> => {
    const constraints: QueryConstraint[] = [
        where("status", "==", "approved"),
    ];

    if (filters?.region) {
        constraints.push(where("region", "==", filters.region));
    }

    if (filters?.category) {
        constraints.push(where("categories", "array-contains", filters.category));
    }

    constraints.push(orderBy("createdAt", "desc"));
    constraints.push(limit(limitCount));

    const q = query(collection(db, STORES_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as Store;
    });
};

export const listAllStores = async (limitCount: number = 50): Promise<Store[]> => {
    const q = query(
        collection(db, STORES_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as Store;
    });
};

/**
 * Submit a populated draft store for final admin review.
 * Transitions status from "draft" (or "revision") to "pending_review".
 */
export const submitStoreForReview = async (storeId: string): Promise<void> => {
    const docRef = doc(db, STORES_COLLECTION, storeId);
    await updateDoc(docRef, {
        status: "pending_review" as StoreStatus,
        adminComment: "",
        updatedAt: serverTimestamp(),
    });
};

// --- Product Services (subcollection: /stores/{storeId}/products/{productId}) ---

/** Helper to get the products subcollection ref for a given store. */
const productsCol = (storeId: string) =>
    collection(db, STORES_COLLECTION, storeId, PRODUCTS_SUBCOLLECTION);

/** Helper to get a specific product document ref. */
const productDoc = (storeId: string, productId: string) =>
    doc(db, STORES_COLLECTION, storeId, PRODUCTS_SUBCOLLECTION, productId);

export const createProduct = async (
    storeId: string,
    data: Omit<Product, "id" | "createdAt" | "updatedAt" | "status" | "rating_avg" | "rating_count">
): Promise<string> => {
    const productData = {
        ...data,
        storeId,
        titleLower: data.title.toLowerCase(),
        status: "approved" as Product["status"],
        rating_avg: 0,
        rating_count: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(productsCol(storeId), productData);
    return docRef.id;
};

export const updateProduct = async (
    storeId: string,
    productId: string,
    data: Partial<Product>
): Promise<void> => {
    const docRef = productDoc(storeId, productId);
    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    });
    if (data.title) {
        updateData.titleLower = data.title.toLowerCase();
    }
    await updateDoc(docRef, updateData);
};

export const deleteProduct = async (storeId: string, productId: string): Promise<void> => {
    const docRef = productDoc(storeId, productId);
    await deleteDoc(docRef);
};

/**
 * Get a single product by store ID and product ID.
 * Uses a direct document read (1 read) instead of a collectionGroup query.
 */
export const getProduct = async (storeId: string, productId: string): Promise<Product | null> => {
    const docRef = productDoc(storeId, productId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
            featuredUntil: toJSDate(data.featuredUntil),
        } as Product;
    }
    return null;
};

export const incrementProductView = async (storeId: string, productId: string): Promise<void> => {
    const docRef = productDoc(storeId, productId);
    await updateDoc(docRef, {
        viewCount: increment(1)
    });
};

/** List products for a specific store (direct subcollection query). */
export const listStoreProducts = async (storeId: string): Promise<Product[]> => {
    const q = query(
        productsCol(storeId),
        orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
            featuredUntil: toJSDate(data.featuredUntil),
        } as Product;
    });
};

/** List products across all stores (collectionGroup query). */
export const listAllProducts = async (
    filters?: { region?: string; search?: string },
    limitCount: number = 40
): Promise<Product[]> => {
    const constraints: QueryConstraint[] = [
        where("status", "==", "approved"),
    ];

    if (filters?.region) {
        constraints.push(where("region", "==", filters.region));
    }

    // Server-side prefix search on titleLower field
    if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        const searchEnd = searchLower.slice(0, -1) + String.fromCharCode(searchLower.charCodeAt(searchLower.length - 1) + 1);
        constraints.push(where("titleLower", ">=", searchLower));
        constraints.push(where("titleLower", "<", searchEnd));
    }

    constraints.push(orderBy(filters?.search ? "titleLower" : "createdAt", filters?.search ? "asc" : "desc"));
    constraints.push(limit(limitCount));

    const q = query(collectionGroup(db, PRODUCTS_SUBCOLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);
    const products = querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
            featuredUntil: toJSDate(data.featuredUntil),
        } as Product;
    });

    return products;
};

/** List ALL products across all stores for admin (no status filter). */
export const listAllProductsAdmin = async (
    limitCount: number = 100
): Promise<Product[]> => {
    const q = query(
        collectionGroup(db, PRODUCTS_SUBCOLLECTION),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
            featuredUntil: toJSDate(data.featuredUntil),
        } as Product;
    });
};

// --- Admin Services ---

export const updateStoreStatus = async (
    storeId: string,
    status: StoreStatus,
    adminComment?: string
): Promise<void> => {
    const docRef = doc(db, STORES_COLLECTION, storeId);
    const updateData: Record<string, unknown> = {
        status,
        updatedAt: serverTimestamp(),
    };
    if (adminComment !== undefined) {
        updateData.adminComment = adminComment;
    }
    await updateDoc(docRef, updateData);
};

export const updateProductStatus = async (
    storeId: string,
    productId: string,
    status: Product["status"]
): Promise<void> => {
    const docRef = productDoc(storeId, productId);
    await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp(),
    });
};

// --- Count Services ---

export const getApprovedStoreCount = async (): Promise<number> => {
    const q = query(
        collection(db, STORES_COLLECTION),
        where("status", "==", "approved")
    );
    const snapshot = await getCountFromServer(q);
    return snapshot.data().count;
};

export const getApprovedProductCount = async (): Promise<number> => {
    const q = query(
        collectionGroup(db, PRODUCTS_SUBCOLLECTION),
        where("status", "==", "approved")
    );
    const snapshot = await getCountFromServer(q);
    return snapshot.data().count;
};
