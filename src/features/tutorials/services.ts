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
import { Tutorial } from "@/types/tutorial";
import { removeUndefined } from "@/lib/utils";

const TUTORIALS_COLLECTION = "tutorials";

export const listTutorials = async (): Promise<Tutorial[]> => {
    const q = query(
        collection(db, TUTORIALS_COLLECTION),
        orderBy("order", "asc"),
        limit(100)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Tutorial[];
};

export const getTutorial = async (tutorialId: string): Promise<Tutorial | null> => {
    const docRef = doc(db, TUTORIALS_COLLECTION, tutorialId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Tutorial;
    }
    return null;
};

export const createTutorial = async (
    data: Omit<Tutorial, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    const docRef = await addDoc(collection(db, TUTORIALS_COLLECTION), removeUndefined({
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }));
    return docRef.id;
};

export const updateTutorial = async (
    tutorialId: string,
    data: Partial<Tutorial>
): Promise<void> => {
    const docRef = doc(db, TUTORIALS_COLLECTION, tutorialId);
    await updateDoc(docRef, removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));
};

export const deleteTutorial = async (tutorialId: string): Promise<void> => {
    const docRef = doc(db, TUTORIALS_COLLECTION, tutorialId);
    await deleteDoc(docRef);
};
