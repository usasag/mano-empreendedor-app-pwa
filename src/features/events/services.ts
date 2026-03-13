import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    orderBy,
    where,
    serverTimestamp,
    setDoc,
    addDoc,
    updateDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Event } from "@/types/event";
import { removeUndefined, toJSDate } from "@/lib/utils";

const EVENTS_COLLECTION = "events";
const REGISTRATIONS_SUBCOLLECTION = "registrations";

export const listEvents = async (filters?: {
    region?: string;
    category?: string;
}): Promise<Event[]> => {
    const constraints: any[] = [];

    if (filters?.region) {
        constraints.push(where("region", "==", filters.region));
    }

    if (filters?.category) {
        constraints.push(where("category", "==", filters.category));
    }

    constraints.push(orderBy("date", "asc"));

    const q = query(collection(db, EVENTS_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as Event;
    });
};

export const getEvent = async (eventId: string): Promise<Event | null> => {
    const docRef = doc(db, EVENTS_COLLECTION, eventId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as Event;
    }
    return null;
};

export const createEvent = async (
    data: Omit<Event, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    const docRef = await addDoc(collection(db, EVENTS_COLLECTION), removeUndefined({
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }));
    return docRef.id;
};

export const updateEvent = async (
    eventId: string,
    data: Partial<Event>
): Promise<void> => {
    const docRef = doc(db, EVENTS_COLLECTION, eventId);
    await updateDoc(docRef, removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));
};

export const registerForEvent = async (
    userId: string,
    eventId: string
): Promise<void> => {
    const eventRef = doc(db, EVENTS_COLLECTION, eventId);
    const registrationRef = doc(
        collection(eventRef, REGISTRATIONS_SUBCOLLECTION),
        userId
    );

    await setDoc(registrationRef, {
        userId,
        eventId,
        registeredAt: serverTimestamp(),
        status: "registered",
    });
};

export const checkUserRegistration = async (
    userId: string,
    eventId: string
): Promise<boolean> => {
    const eventRef = doc(db, EVENTS_COLLECTION, eventId);
    const registrationRef = doc(
        eventRef,
        REGISTRATIONS_SUBCOLLECTION,
        userId
    );
    const docSnap = await getDoc(registrationRef);
    return docSnap.exists();
};

export const getEventRegistrations = async (
    eventId: string
): Promise<string[]> => {
    const eventRef = doc(db, EVENTS_COLLECTION, eventId);
    const q = query(collection(eventRef, REGISTRATIONS_SUBCOLLECTION));
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => doc.data().userId as string);
};
