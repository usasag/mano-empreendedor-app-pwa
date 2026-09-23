"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireAdmin, requireUser } from "@/lib/auth/server";
import { MentorProfile, MentorshipRequest, MentorshipStatus } from "@/types/mentorship";
import { UDVRegion } from "@/types/user";
import { removeUndefined } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { dispatchNotification } from "@/features/notifications/dispatch";

const log = createLogger("mentorship");

const MENTORS_COLLECTION = "mentors";
const REQUESTS_COLLECTION = "mentorship_requests";

type MentorDoc = Omit<MentorProfile, "id"> & { _id: string };
type RequestDoc = Omit<MentorshipRequest, "id"> & { _id: string };

function mapMentor(doc: MentorDoc): MentorProfile {
    const { _id, ...rest } = doc;
    return {
        ...rest,
        id: (rest as Partial<MentorProfile>).id || _id,
        userId: (rest as Partial<MentorProfile>).userId || _id,
    } as MentorProfile;
}

function mapRequest(doc: RequestDoc): MentorshipRequest {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id } as MentorshipRequest;
}

// --- Mentor Services ---

export const createMentorProfile = async (
    userId: string,
    data: Omit<MentorProfile, "id" | "userId" | "createdAt" | "updatedAt" | "isActive" | "rating_avg" | "rating_count">
): Promise<void> => {
    const caller = await requireUser();
    if (caller.uid !== userId && caller.role !== "administrador") {
        log.warn(`Rejected createMentorProfile: caller=${caller.uid} tried userId=${userId}`);
        throw new Error("FORBIDDEN");
    }

    const now = new Date().toISOString();
    await mongoDb.collection(MENTORS_COLLECTION).updateOne(
        { _id: userId },
        {
            $set: removeUndefined({
                ...data,
                _id: userId,
                id: userId,
                userId,
                isActive: true,
                rating_avg: 0,
                rating_count: 0,
                createdAt: now,
                updatedAt: now,
            }),
        },
        true
    );
};

export const updateMentorProfile = async (
    userId: string,
    data: Partial<MentorProfile>
): Promise<void> => {
    const caller = await requireUser();
    if (caller.uid !== userId && caller.role !== "administrador") {
        log.warn(`Rejected updateMentorProfile: caller=${caller.uid} tried userId=${userId}`);
        throw new Error("FORBIDDEN");
    }

    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        updatedAt: new Date().toISOString(),
    });
    delete updateData.id;
    delete updateData._id;
    delete updateData.userId;
    delete updateData.createdAt;
    await mongoDb.collection(MENTORS_COLLECTION).updateOne({ _id: userId }, { $set: updateData });
};

export const getMentorProfile = async (userId: string): Promise<MentorProfile | null> => {
    const doc = await mongoDb.collection<MentorDoc>(MENTORS_COLLECTION).findOne({ _id: userId });
    return doc ? mapMentor(doc) : null;
};

export const listMentors = async (
    region?: UDVRegion,
    expertise?: string
): Promise<MentorProfile[]> => {
    const query: Record<string, unknown> = { isActive: true };

    if (region) {
        if (region === "Global") {
            query.region = { $in: ["Global", ""] };
        } else {
            query.region = { $in: [region, "Global"] };
        }
    }

    if (expertise) {
        query.expertise = expertise;
    }

    const docs = await mongoDb.collection<MentorDoc>(MENTORS_COLLECTION).find(query, {
        sort: { createdAt: -1 },
    });
    return docs.map(mapMentor);
};

export const listAllMentors = async (limitCount: number = 200): Promise<MentorProfile[]> => {
    await requireAdmin();
    const docs = await mongoDb.collection<MentorDoc>(MENTORS_COLLECTION).find(
        {},
        { sort: { createdAt: -1 }, limit: limitCount }
    );
    return docs.map(mapMentor);
};

export const toggleMentorActive = async (userId: string, isActive: boolean): Promise<void> => {
    const caller = await requireUser();
    if (caller.uid !== userId && caller.role !== "administrador") {
        log.warn(`Rejected toggleMentorActive: caller=${caller.uid} tried userId=${userId}`);
        throw new Error("FORBIDDEN");
    }
    await mongoDb.collection(MENTORS_COLLECTION).updateOne(
        { _id: userId },
        { $set: { isActive, updatedAt: new Date().toISOString() } }
    );
};

// --- Request Services ---

/**
 * Check if a mentee already has a pending or accepted request with a specific mentor.
 */
export const hasExistingRequest = async (
    menteeId: string,
    mentorId: string
): Promise<boolean> => {
    const docs = await mongoDb.collection<RequestDoc>(REQUESTS_COLLECTION).find(
        { menteeId, mentorId, status: { $in: ["pending", "accepted"] } },
        { limit: 1 }
    );
    return docs.length > 0;
};

export const createMentorshipRequest = async (
    data: Omit<MentorshipRequest, "id" | "status" | "createdAt" | "updatedAt">
): Promise<string> => {
    const caller = await requireUser();
    if (caller.uid !== data.menteeId && caller.role !== "administrador") {
        log.warn(`Rejected createMentorshipRequest: caller=${caller.uid} tried menteeId=${data.menteeId}`);
        throw new Error("FORBIDDEN");
    }

    if (data.menteeId === data.mentorId) {
        throw new Error("Você não pode solicitar mentoria para si mesmo.");
    }

    // Prevent duplicate pending/accepted requests
    const duplicate = await hasExistingRequest(data.menteeId, data.mentorId);
    if (duplicate) {
        throw new Error("Você já possui uma solicitação pendente ou aceita com este mentor.");
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(REQUESTS_COLLECTION).insertOne(
        removeUndefined({
            ...data,
            _id: id,
            status: "pending" as MentorshipStatus,
            createdAt: now,
            updatedAt: now,
        })
    );

    // Write-path notification (replaces the onMentorshipRequestCreated Firestore
    // trigger). Notify the MENTOR. Best-effort: never fail the request over a
    // notification error.
    try {
        const menteeName = data.menteeName || "Um membro";
        await dispatchNotification({
            userId: data.mentorId,
            type: "mentorship_request_received",
            title: "Novo pedido de mentoria",
            message: `${menteeName} solicitou sua mentoria. Confira os detalhes e responda.`,
            titleEn: "New mentorship request",
            messageEn: `${menteeName} requested your mentorship. Check details and respond.`,
            link: `/mentorship/my-requests`,
            metadata: { requestId: id, menteeName },
            dedupeKey: `mentorship:${id}:created`,
        });
    } catch (err) {
        log.error("Failed to dispatch mentorship-request-received notification:", err);
    }

    return id;
};

export const updateMentorshipRequestStatus = async (
    requestId: string,
    status: MentorshipStatus,
    options?: {
        mentorResponseMessage?: string;
        mentorContactInfo?: string;
    }
): Promise<void> => {
    const caller = await requireUser();

    const existing = await mongoDb
        .collection<RequestDoc>(REQUESTS_COLLECTION)
        .findOne({ _id: requestId });
    if (!existing) {
        throw new Error("NOT_FOUND");
    }

    if (caller.uid !== existing.mentorId && caller.role !== "administrador") {
        log.warn(`Rejected updateMentorshipRequestStatus: caller=${caller.uid} is not mentor of ${requestId}`);
        throw new Error("FORBIDDEN");
    }

    const statusChanged = existing.status !== status;

    await mongoDb.collection(REQUESTS_COLLECTION).updateOne(
        { _id: requestId },
        {
            $set: removeUndefined({
                status,
                mentorResponseMessage: options?.mentorResponseMessage,
                mentorContactInfo: options?.mentorContactInfo,
                updatedAt: new Date().toISOString(),
            }),
        }
    );

    // Write-path notification (replaces the onMentorshipRequestUpdated Firestore
    // trigger). Only on a status transition, and only accepted/rejected notify
    // the MENTEE. Best-effort.
    if (statusChanged) {
        const menteeId = existing.menteeId;
        const mentorName = existing.mentorName || "Seu mentor";
        if (menteeId && status === "accepted") {
            try {
                await dispatchNotification({
                    userId: menteeId,
                    type: "mentorship_request_accepted",
                    title: "Mentoria aceita!",
                    message: `${mentorName} aceitou seu pedido de mentoria. Entre em contato para alinhar os próximos passos.`,
                    titleEn: "Mentorship accepted!",
                    messageEn: `${mentorName} accepted your mentorship request. Contact them for next steps.`,
                    link: `/mentorship/my-requests`,
                    metadata: { requestId, mentorName },
                    dedupeKey: `mentorship:${requestId}:accepted`,
                });
            } catch (err) {
                log.error("Failed to dispatch mentorship-request-accepted notification:", err);
            }
        } else if (menteeId && status === "rejected") {
            try {
                await dispatchNotification({
                    userId: menteeId,
                    type: "mentorship_request_rejected",
                    title: "Mentoria rejeitada",
                    message: `${mentorName} não pôde aceitar seu pedido de mentoria no momento.`,
                    titleEn: "Mentorship rejected",
                    messageEn: `${mentorName} could not accept your mentorship request at this time.`,
                    link: `/mentorship`,
                    metadata: { requestId, mentorName },
                    dedupeKey: `mentorship:${requestId}:rejected`,
                });
            } catch (err) {
                log.error("Failed to dispatch mentorship-request-rejected notification:", err);
            }
        }
    }
};

export const getMentorshipRequestsForMentor = async (mentorId: string): Promise<MentorshipRequest[]> => {
    const caller = await requireUser();
    if (caller.uid !== mentorId && caller.role !== "administrador") {
        log.warn(`Rejected getMentorshipRequestsForMentor: caller=${caller.uid} tried mentorId=${mentorId}`);
        throw new Error("FORBIDDEN");
    }
    const docs = await mongoDb.collection<RequestDoc>(REQUESTS_COLLECTION).find(
        { mentorId },
        { sort: { createdAt: -1 } }
    );
    return docs.map(mapRequest);
};

export const getMentorshipRequestsForMentee = async (menteeId: string): Promise<MentorshipRequest[]> => {
    const caller = await requireUser();
    if (caller.uid !== menteeId && caller.role !== "administrador") {
        log.warn(`Rejected getMentorshipRequestsForMentee: caller=${caller.uid} tried menteeId=${menteeId}`);
        throw new Error("FORBIDDEN");
    }
    const docs = await mongoDb.collection<RequestDoc>(REQUESTS_COLLECTION).find(
        { menteeId },
        { sort: { createdAt: -1 } }
    );
    return docs.map(mapRequest);
};

export const listAllMentorshipRequests = async (limitCount: number = 300): Promise<MentorshipRequest[]> => {
    await requireAdmin();
    const docs = await mongoDb.collection<RequestDoc>(REQUESTS_COLLECTION).find(
        {},
        { sort: { createdAt: -1 }, limit: limitCount }
    );
    return docs.map(mapRequest);
};
