import {
    collection,
    addDoc,
    doc,
    getDoc,
    getDocs,
    orderBy,
    query,
    limit,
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
import { removeUndefined } from "@/lib/utils";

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
        orderBy("lastMessageAt", "desc"),
        limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as SupportTicket[];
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
    constraints.push(limit(200));

    const q = query(collection(db, TICKETS_COLLECTION), ...constraints);
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as SupportTicket[];
};

export const getTicketById = async (ticketId: string): Promise<SupportTicket | null> => {
    const docRef = doc(db, TICKETS_COLLECTION, ticketId);
    const snap = await getDoc(docRef);
    if (!snap.exists()) {
        return null;
    }
    return { id: snap.id, ...snap.data() } as SupportTicket;
};

export const listMessagesByTicket = async (ticketId: string): Promise<TicketMessage[]> => {
    const q = query(
        collection(db, TICKET_MESSAGES_COLLECTION),
        where("ticketId", "==", ticketId),
        orderBy("createdAt", "asc"),
        limit(500)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => ({ id: d.id, ...d.data() })) as TicketMessage[];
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

    const currentSnap = await getDoc(ticketRef);
    const currentStatus = currentSnap.exists()
        ? (currentSnap.data().status as TicketStatus | undefined)
        : undefined;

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

    // Friendly automatic acknowledgement when admin picks up the ticket.
    if (status === "em_analise" && currentStatus !== "em_analise") {
        await addDoc(collection(db, TICKET_MESSAGES_COLLECTION), {
            ticketId,
            authorId: admin?.uid || "admin-system",
            authorName: admin?.displayName || "Equipe de Suporte",
            authorType: "administracao" as TicketMessageAuthorType,
            message: "Recebemos seu chamado e ele já está em análise. Nossa equipe retornará o mais breve possível com orientações.",
            createdAt: serverTimestamp(),
        });
    }
};
