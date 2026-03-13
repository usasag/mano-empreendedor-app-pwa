import {
    collection,
    addDoc,
    doc,
    getDoc,
    getDocs,
    orderBy,
    query,
    serverTimestamp,
    updateDoc,
    where,
    QueryConstraint,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import {
    SupportTicket,
    TicketMessage,
    TicketStatus,
    TicketCategory,
    TicketPriority,
    TicketContext,
    TicketMessageAuthorType,
} from "@/types/ticket";
import { removeUndefined, toJSDate } from "@/lib/utils";

const TICKETS_COLLECTION = "support_tickets";
const TICKET_MESSAGES_COLLECTION = "ticket_messages";

export interface CreateTicketInput {
    title: string;
    description: string;
    category: TicketCategory;
    priority: TicketPriority;
    context: TicketContext;
    requesterId: string;
    requesterName: string;
    requesterEmail: string;
    requesterRole?: string;
}

export interface CreateTicketMessageInput {
    ticketId: string;
    authorId: string;
    authorName: string;
    authorType: TicketMessageAuthorType;
    message: string;
}

export const createSupportTicket = async (input: CreateTicketInput): Promise<string> => {
    const data = removeUndefined({
        ...input,
        status: "aberto" as TicketStatus,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        lastMessageAt: serverTimestamp(),
    });

    const ticketRef = await addDoc(collection(db, TICKETS_COLLECTION), data);

    await addDoc(collection(db, TICKET_MESSAGES_COLLECTION), {
        ticketId: ticketRef.id,
        authorId: input.requesterId,
        authorName: input.requesterName,
        authorType: "solicitante" as TicketMessageAuthorType,
        message: input.description,
        createdAt: serverTimestamp(),
    });

    return ticketRef.id;
};

export const listTicketsByRequester = async (requesterId: string): Promise<SupportTicket[]> => {
    const q = query(
        collection(db, TICKETS_COLLECTION),
        where("requesterId", "==", requesterId),
        orderBy("lastMessageAt", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
            lastMessageAt: toJSDate(data.lastMessageAt),
            resolvedAt: toJSDate(data.resolvedAt),
        } as SupportTicket;
    });
};

export const listTicketsForAdmin = async (options?: {
    status?: TicketStatus | "";
    category?: TicketCategory | "";
}): Promise<SupportTicket[]> => {
    const constraints: QueryConstraint[] = [];

    if (options?.status) {
        constraints.push(where("status", "==", options.status));
    }

    if (options?.category) {
        constraints.push(where("category", "==", options.category));
    }

    constraints.push(orderBy("lastMessageAt", "desc"));

    const q = query(collection(db, TICKETS_COLLECTION), ...constraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
            updatedAt: toJSDate(data.updatedAt),
            lastMessageAt: toJSDate(data.lastMessageAt),
            resolvedAt: toJSDate(data.resolvedAt),
        } as SupportTicket;
    });
};

export const getTicketById = async (ticketId: string): Promise<SupportTicket | null> => {
    const docRef = doc(db, TICKETS_COLLECTION, ticketId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
        return null;
    }
    const data = snap.data();
    return {
        id: snap.id,
        ...data,
        createdAt: toJSDate(data.createdAt),
        updatedAt: toJSDate(data.updatedAt),
        lastMessageAt: toJSDate(data.lastMessageAt),
        resolvedAt: toJSDate(data.resolvedAt),
    } as SupportTicket;
};

export const listMessagesByTicket = async (ticketId: string): Promise<TicketMessage[]> => {
    const q = query(
        collection(db, TICKET_MESSAGES_COLLECTION),
        where("ticketId", "==", ticketId),
        orderBy("createdAt", "asc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: toJSDate(data.createdAt),
        } as TicketMessage;
    });
};

export const addTicketMessage = async (input: CreateTicketMessageInput): Promise<string> => {
    const messageRef = await addDoc(collection(db, TICKET_MESSAGES_COLLECTION), {
        ...input,
        createdAt: serverTimestamp(),
    });

    const ticketRef = doc(db, TICKETS_COLLECTION, input.ticketId);
    await updateDoc(ticketRef, {
        updatedAt: serverTimestamp(),
        lastMessageAt: serverTimestamp(),
    });

    return messageRef.id;
};

export const updateTicketStatus = async (
    ticketId: string,
    status: TicketStatus,
    admin?: { uid: string; displayName?: string }
): Promise<void> => {
    const ticketRef = doc(db, TICKETS_COLLECTION, ticketId);

    await updateDoc(
        ticketRef,
        removeUndefined({
            status,
            assignedAdminId: admin?.uid,
            assignedAdminName: admin?.displayName || "Administração",
            resolvedAt: status === "resolvido" || status === "fechado" ? serverTimestamp() : null,
            updatedAt: serverTimestamp(),
            lastMessageAt: serverTimestamp(),
        })
    );
};
