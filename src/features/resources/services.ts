import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    orderBy,
    serverTimestamp,
    addDoc,
    updateDoc,
    deleteDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Resource } from "@/types/resource";
import { removeUndefined } from "@/lib/utils";

const RESOURCES_COLLECTION = "resources";

export const listResources = async (): Promise<Resource[]> => {
    const q = query(
        collection(db, RESOURCES_COLLECTION),
        orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Resource[];
};

export const getResource = async (resourceId: string): Promise<Resource | null> => {
    const docRef = doc(db, RESOURCES_COLLECTION, resourceId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Resource;
    }
    return null;
};

export const createResource = async (
    data: Omit<Resource, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    const docRef = await addDoc(collection(db, RESOURCES_COLLECTION), removeUndefined({
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }));
    return docRef.id;
};

export const updateResource = async (
    resourceId: string,
    data: Partial<Resource>
): Promise<void> => {
    const docRef = doc(db, RESOURCES_COLLECTION, resourceId);
    await updateDoc(docRef, removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));
};

export const deleteResource = async (resourceId: string): Promise<void> => {
    const docRef = doc(db, RESOURCES_COLLECTION, resourceId);
    await deleteDoc(docRef);
};

export const downloadResource = async (resourceId: string): Promise<string> => {
    const resource = await getResource(resourceId);
    if (!resource) {
        throw new Error("Resource not found");
    }
    return resource.url || `#resource-${resourceId}`;
};
