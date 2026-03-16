import {
    collection,
    doc,
    setDoc,
    updateDoc,
    getDoc,
    getDocs,
    query,
    where,
    orderBy,
    serverTimestamp,
    addDoc,
    QueryConstraint,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MentorProfile, MentorshipRequest, MentorshipStatus } from "@/types/mentorship";
import { UDVRegion } from "@/types/user";
import { removeUndefined, toJSDate } from "@/lib/utils";

const MENTORS_COLLECTION = "mentors";
const REQUESTS_COLLECTION = "mentorship_requests";

// --- Mentor Services ---

export const createMentorProfile = async (
    userId: string,
    data: Omit<MentorProfile, "id" | "userId" | "createdAt" | "updatedAt" | "isActive" | "rating_avg" | "rating_count">
): Promise<void> => {
    const mentorData = removeUndefined({
        ...data,
        id: userId,
        isActive: true,
        rating_avg: 0,
        rating_count: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    await setDoc(doc(db, MENTORS_COLLECTION, userId), mentorData);
};

export const updateMentorProfile = async (
    userId: string,
    data: Partial<MentorProfile>
): Promise<void> => {
    const docRef = doc(db, MENTORS_COLLECTION, userId);
    await updateDoc(docRef, removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));
};

export const getMentorProfile = async (userId: string): Promise<MentorProfile | null> => {
    const docRef = doc(db, MENTORS_COLLECTION, userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        return {
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as MentorProfile;
    }
    return null;
};

export const listMentors = async (
    region?: UDVRegion,
    expertise?: string
): Promise<MentorProfile[]> => {
    const constraints: QueryConstraint[] = [where("isActive", "==", true)];

    if (region) {
        constraints.push(where("region", "==", region));
    }

    if (expertise) {
        constraints.push(where("expertise", "array-contains", expertise));
    }

    constraints.push(orderBy("createdAt", "desc"));

    const q = query(collection(db, MENTORS_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
        } as MentorProfile;
    });
};

// --- Request Services ---

/**
 * Check if a mentee already has a pending or accepted request with a specific mentor.
 */
export const hasExistingRequest = async (
    menteeId: string,
    mentorId: string
): Promise<boolean> => {
    const q = query(
        collection(db, REQUESTS_COLLECTION),
        where("menteeId", "==", menteeId),
        where("mentorId", "==", mentorId),
        where("status", "in", ["pending", "accepted"])
    );
    const snapshot = await getDocs(q);
    return !snapshot.empty;
};

export const createMentorshipRequest = async (
    data: Omit<MentorshipRequest, "id" | "status" | "createdAt" | "updatedAt">
): Promise<string> => {
    // Prevent duplicate pending/accepted requests
    const duplicate = await hasExistingRequest(data.menteeId, data.mentorId);
    if (duplicate) {
        throw new Error("Você já possui uma solicitação pendente ou aceita com este mentor.");
    }

    const requestData = removeUndefined({
        ...data,
        status: "pending" as MentorshipStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });
    const docRef = await addDoc(collection(db, REQUESTS_COLLECTION), requestData);
    return docRef.id;
};

export const updateMentorshipRequestStatus = async (
    requestId: string,
    status: MentorshipStatus
): Promise<void> => {
    const docRef = doc(db, REQUESTS_COLLECTION, requestId);
    await updateDoc(docRef, {
        status,
        updatedAt: serverTimestamp(),
    });
};

export const getMentorshipRequestsForMentor = async (mentorId: string): Promise<MentorshipRequest[]> => {
    const q = query(
        collection(db, REQUESTS_COLLECTION),
        where("mentorId", "==", mentorId),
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
        } as MentorshipRequest;
    });
};

export const getMentorshipRequestsForMentee = async (menteeId: string): Promise<MentorshipRequest[]> => {
    const q = query(
        collection(db, REQUESTS_COLLECTION),
        where("menteeId", "==", menteeId),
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
        } as MentorshipRequest;
    });
};
