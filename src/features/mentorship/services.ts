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
    limit,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { MentorProfile, MentorshipRequest, MentorshipStatus } from "@/types/mentorship";
import { UDVRegion } from "@/types/user";
import { removeUndefined } from "@/lib/utils";

const MENTORS_COLLECTION = "mentors";
const REQUESTS_COLLECTION = "mentorship_requests";

// --- Mentor Services ---

export const createMentorProfile = async (
    userId: string,
    data: Omit<MentorProfile, "id" | "userId" | "createdAt" | "updatedAt" | "isActive" | "rating_avg" | "rating_count">
): Promise<void> => {
    const mentorData = {
        ...removeUndefined({
            ...data,
            id: userId,
            isActive: true,
            rating_avg: 0,
            rating_count: 0,
        }),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, MENTORS_COLLECTION, userId), mentorData);
};

export const updateMentorProfile = async (
    userId: string,
    data: Partial<MentorProfile>
): Promise<void> => {
    const docRef = doc(db, MENTORS_COLLECTION, userId);
    await updateDoc(docRef, {
        ...removeUndefined(data),
        updatedAt: serverTimestamp(),
    });
};

export const getMentorProfile = async (userId: string): Promise<MentorProfile | null> => {
    const docRef = doc(db, MENTORS_COLLECTION, userId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return docSnap.data() as MentorProfile;
    }
    return null;
};

export const listMentors = async (
    region?: UDVRegion,
    expertise?: string
): Promise<MentorProfile[]> => {
    const constraints: QueryConstraint[] = [where("isActive", "==", true)];

    if (region) {
        if (region === "Global") {
            constraints.push(where("region", "in", ["Global", ""]));
        } else {
            constraints.push(where("region", "in", [region, "Global"]));
        }
    }

    if (expertise) {
        constraints.push(where("expertise", "array-contains", expertise));
    }

    constraints.push(orderBy("createdAt", "desc"));

    const q = query(collection(db, MENTORS_COLLECTION), ...constraints);
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => doc.data() as MentorProfile);
};

export const listAllMentors = async (limitCount: number = 200): Promise<MentorProfile[]> => {
    const q = query(
        collection(db, MENTORS_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((docSnap) => ({
        ...(docSnap.data() as MentorProfile),
        id: (docSnap.data() as MentorProfile).id || docSnap.id,
        userId: (docSnap.data() as MentorProfile).userId || docSnap.id,
    }));
};

export const toggleMentorActive = async (userId: string, isActive: boolean): Promise<void> => {
    const docRef = doc(db, MENTORS_COLLECTION, userId);
    await updateDoc(docRef, {
        isActive,
        updatedAt: serverTimestamp(),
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
    if (data.menteeId === data.mentorId) {
        throw new Error("Você não pode solicitar mentoria para si mesmo.");
    }

    // Prevent duplicate pending/accepted requests
    const duplicate = await hasExistingRequest(data.menteeId, data.mentorId);
    if (duplicate) {
        throw new Error("Você já possui uma solicitação pendente ou aceita com este mentor.");
    }

    const requestData = removeUndefined({
        ...data,
        status: "pending" as MentorshipStatus,
    });
    const payload = {
        ...requestData,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };
    const docRef = await addDoc(collection(db, REQUESTS_COLLECTION), payload);
    return docRef.id;
};

export const updateMentorshipRequestStatus = async (
    requestId: string,
    status: MentorshipStatus,
    options?: {
        mentorResponseMessage?: string;
        mentorContactInfo?: string;
    }
): Promise<void> => {
    const docRef = doc(db, REQUESTS_COLLECTION, requestId);
    await updateDoc(docRef, removeUndefined({
        status,
        mentorResponseMessage: options?.mentorResponseMessage,
        mentorContactInfo: options?.mentorContactInfo,
        updatedAt: serverTimestamp(),
    }));
};

export const getMentorshipRequestsForMentor = async (mentorId: string): Promise<MentorshipRequest[]> => {
    const q = query(
        collection(db, REQUESTS_COLLECTION),
        where("mentorId", "==", mentorId),
        orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as MentorshipRequest[];
};

export const getMentorshipRequestsForMentee = async (menteeId: string): Promise<MentorshipRequest[]> => {
    const q = query(
        collection(db, REQUESTS_COLLECTION),
        where("menteeId", "==", menteeId),
        orderBy("createdAt", "desc")
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as MentorshipRequest[];
};

export const listAllMentorshipRequests = async (limitCount: number = 300): Promise<MentorshipRequest[]> => {
    const q = query(
        collection(db, REQUESTS_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(limitCount)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((docSnap) => ({
        id: docSnap.id,
        ...docSnap.data(),
    })) as MentorshipRequest[];
};
