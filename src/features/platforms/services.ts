import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    orderBy,
    limit,
    serverTimestamp,
    addDoc,
    updateDoc,
    deleteDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Platform } from "@/types/platform";
import { removeUndefined } from "@/lib/utils";

const PLATFORMS_COLLECTION = "platforms";

export const listPlatforms = async (): Promise<Platform[]> => {
    const q = query(
        collection(db, PLATFORMS_COLLECTION),
        orderBy("order", "asc"),
        limit(100)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Platform[];
};

export const getPlatform = async (platformId: string): Promise<Platform | null> => {
    const docRef = doc(db, PLATFORMS_COLLECTION, platformId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Platform;
    }
    return null;
};

export const createPlatform = async (
    data: Omit<Platform, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    const docRef = await addDoc(collection(db, PLATFORMS_COLLECTION), removeUndefined({
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }));
    return docRef.id;
};

export const updatePlatform = async (
    platformId: string,
    data: Partial<Platform>
): Promise<void> => {
    const docRef = doc(db, PLATFORMS_COLLECTION, platformId);
    await updateDoc(docRef, removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));
};

export const deletePlatform = async (platformId: string): Promise<void> => {
    const docRef = doc(db, PLATFORMS_COLLECTION, platformId);
    await deleteDoc(docRef);
};
