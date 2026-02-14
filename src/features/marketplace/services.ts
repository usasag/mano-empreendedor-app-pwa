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
} from "firebase/firestore";
import {
    ref,
    uploadBytes,
    getDownloadURL,
} from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { Store, Product, StoreStatus } from "@/types/store";

const STORES_COLLECTION = "stores";
const PRODUCTS_COLLECTION = "products";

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

export const createStore = async (
    userId: string,
    data: Omit<Store, "id" | "ownerId" | "createdAt" | "updatedAt" | "rating_avg" | "rating_count" | "status">
): Promise<string> => {
    const storeData = {
        ...data,
        ownerId: userId,
        status: "pending" as StoreStatus,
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
    await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
    });
};

export const getStore = async (storeId: string): Promise<Store | null> => {
    const docRef = doc(db, STORES_COLLECTION, storeId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Store;
    }
    return null;
};

export const getStoreByOwner = async (ownerId: string): Promise<Store | null> => {
    const q = query(collection(db, STORES_COLLECTION), where("ownerId", "==", ownerId), limit(1));
    const querySnapshot = await getDocs(q);
    if (!querySnapshot.empty) {
        const docSnap = querySnapshot.docs[0];
        return { id: docSnap.id, ...docSnap.data() } as Store;
    }
    return null;
};

export const listStores = async (
    filters?: { region?: string; category?: string },
    limitCount: number = 20
): Promise<Store[]> => {
    const constraints: any[] = [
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
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Store[];
};

export const listAllStores = async (limitCount: number = 50): Promise<Store[]> => {
    const q = query(
        collection(db, STORES_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Store[];
};

// --- Product Services (all using top-level products collection) ---

export const createProduct = async (
    storeId: string,
    data: Omit<Product, "id" | "createdAt" | "updatedAt" | "status">
): Promise<string> => {
    const productData = {
        ...data,
        storeId,
        status: "approved" as StoreStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, PRODUCTS_COLLECTION), productData);
    return docRef.id;
};

export const updateProduct = async (
    productId: string,
    data: Partial<Product>
): Promise<void> => {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    await updateDoc(docRef, {
        ...data,
        updatedAt: serverTimestamp(),
    });
};

export const deleteProduct = async (productId: string): Promise<void> => {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    await deleteDoc(docRef);
};

export const getProduct = async (productId: string): Promise<Product | null> => {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Product;
    }
    return null;
};

export const listStoreProducts = async (storeId: string): Promise<Product[]> => {
    const q = query(
        collection(db, PRODUCTS_COLLECTION),
        where("storeId", "==", storeId),
        orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Product[];
};

export const listAllProducts = async (
    filters?: { region?: string; search?: string },
    limitCount: number = 40
): Promise<Product[]> => {
    const constraints: any[] = [
        where("status", "==", "approved"),
    ];

    if (filters?.region) {
        constraints.push(where("region", "==", filters.region));
    }

    constraints.push(orderBy("createdAt", "desc"));
    constraints.push(limit(limitCount));

    const q = query(collection(db, PRODUCTS_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);
    let products = querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Product[];

    // Client-side search filter (Firestore doesn't support full-text search)
    if (filters?.search) {
        const searchLower = filters.search.toLowerCase();
        products = products.filter(
            (p) =>
                p.title.toLowerCase().includes(searchLower) ||
                p.description.toLowerCase().includes(searchLower) ||
                p.storeName.toLowerCase().includes(searchLower)
        );
    }

    return products;
};

// --- Admin Services ---

export const updateStoreStatus = async (
    storeId: string,
    status: StoreStatus
): Promise<void> => {
    const docRef = doc(db, STORES_COLLECTION, storeId);
    await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp(),
    });
};

export const updateProductStatus = async (
    productId: string,
    status: StoreStatus
): Promise<void> => {
    const docRef = doc(db, PRODUCTS_COLLECTION, productId);
    await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp(),
    });
};
