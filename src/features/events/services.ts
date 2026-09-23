"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireEventManager, requireUser } from "@/lib/auth/server";
import { Event } from "@/types/event";
import { removeUndefined } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { notifyUsersInApp } from "@/features/notifications/notify";
import { hasEventPassed } from "./utils";

const log = createLogger("events");

// Local constants — a "use server" module may only export async functions.
const EVENTS_COLLECTION = "events";
const REGISTRATIONS_SUBCOLLECTION = "event_registrations";

type EventDoc = Omit<Event, "id" | "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

interface RegistrationDoc {
    _id: string;
    userId: string;
    eventId: string;
    registeredAt: string;
    status: string;
}

function mapEvent(doc: EventDoc): Event {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id };
}

function registrationId(eventId: string, userId: string): string {
    return `${eventId}_${userId}`;
}

/** Mirror of the Firestore trigger's getUserIdsByRegion: exact region match, all users if region is falsy. */
async function getUserIdsByRegion(region?: string): Promise<string[]> {
    const filter = region ? { region } : {};
    const docs = await mongoDb
        .collection<{ _id: string }>("users")
        .find(filter, { limit: 100000 });
    return docs.map((d) => d._id);
}

export const listEvents = async (filters?: {
    region?: string;
    category?: string;
}): Promise<Event[]> => {
    const query: Record<string, unknown> = {};

    if (filters?.region) {
        if (filters.region === "Global") {
            query.region = { $in: ["Global", ""] };
        } else {
            query.region = { $in: [filters.region, "Global"] };
        }
    }

    if (filters?.category) {
        query.category = filters.category;
    }

    const docs = await mongoDb.collection<EventDoc>(EVENTS_COLLECTION).find(query, {
        sort: { date: 1 },
        limit: 500,
    });
    return docs.map(mapEvent);
};

export const getEvent = async (eventId: string): Promise<Event | null> => {
    const doc = await mongoDb.collection<EventDoc>(EVENTS_COLLECTION).findOne({ _id: eventId });
    return doc ? mapEvent(doc) : null;
};

export const createEvent = async (
    data: Omit<Event, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    await requireEventManager();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(EVENTS_COLLECTION).insertOne(
        removeUndefined({ _id: id, ...data, createdAt: now, updatedAt: now })
    );

    // Write-path notification (replaces the Firestore onEventCreated trigger).
    // In-app broadcast only — no push/email. Best-effort: never fail event
    // creation because of a notification error.
    try {
        const eventTitle = data.title || "Novo evento";
        const eventRegion = data.region as string | undefined;
        const dateStr = data.date ? new Date(data.date).toLocaleDateString("pt-BR") : "";
        const userIds = await getUserIdsByRegion(eventRegion);
        await notifyUsersInApp(userIds, {
            type: "event_created",
            title: "Novo evento disponível",
            message: `${eventTitle}${dateStr ? ` em ${dateStr}` : ""}${eventRegion ? ` (${eventRegion})` : ""}. Confira os detalhes!`,
            titleEn: "New event available",
            messageEn: `${eventTitle}${dateStr ? ` on ${dateStr}` : ""}${eventRegion ? ` (${eventRegion})` : ""}. Check details!`,
            link: "/events",
            metadata: { eventId: id, eventTitle },
            dedupeKey: `event:${id}:created`,
        });
    } catch (err) {
        log.error("Failed to dispatch event-created notification:", err);
    }

    return id;
};

export const updateEvent = async (
    eventId: string,
    data: Partial<Event>
): Promise<void> => {
    await requireEventManager();
    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        updatedAt: new Date().toISOString(),
    });
    delete updateData.id;
    delete updateData._id;
    delete updateData.createdAt;
    await mongoDb.collection(EVENTS_COLLECTION).updateOne({ _id: eventId }, { $set: updateData });
};

export const deleteEvent = async (eventId: string): Promise<void> => {
    await requireEventManager();
    await mongoDb.collection(EVENTS_COLLECTION).deleteOne({ _id: eventId });
};

export const registerForEvent = async (
    userId: string,
    eventId: string
): Promise<void> => {
    const caller = await requireUser();
    if (caller.uid !== userId && caller.role !== "administrador") {
        log.warn(`Rejected registration: caller=${caller.uid} tried to register userId=${userId}`);
        throw new Error("FORBIDDEN");
    }

    // Registering for something that already happened is meaningless, and the
    // client hiding the button is not enough — this is a "use server" export,
    // so it is callable directly.
    const event = await getEvent(eventId);
    if (!event) throw new Error("Event not found");
    if (hasEventPassed(event)) {
        log.warn(`Rejected registration for past event ${eventId}`);
        throw new Error("EVENT_CLOSED");
    }

    const now = new Date().toISOString();
    await mongoDb.collection(REGISTRATIONS_SUBCOLLECTION).updateOne(
        { _id: registrationId(eventId, userId) },
        {
            $set: { userId, eventId, registeredAt: now, status: "registered" },
        },
        true
    );
};

export const checkUserRegistration = async (
    userId: string,
    eventId: string
): Promise<boolean> => {
    const doc = await mongoDb
        .collection<RegistrationDoc>(REGISTRATIONS_SUBCOLLECTION)
        .findOne({ _id: registrationId(eventId, userId) });
    return Boolean(doc);
};

export const getEventRegistrations = async (
    eventId: string
): Promise<string[]> => {
    const docs = await mongoDb
        .collection<RegistrationDoc>(REGISTRATIONS_SUBCOLLECTION)
        .find({ eventId }, { limit: 100000 });
    return docs.map((d) => d.userId);
};

/**
 * Registration counts for many events in one round trip.
 *
 * The admin list used to show "ver" and fetch a count per event only when
 * clicked, so the number every admin actually wants was always one click away.
 */
export const getEventRegistrationCounts = async (
    eventIds: string[]
): Promise<Record<string, number>> => {
    await requireEventManager();
    if (eventIds.length === 0) return {};

    const docs = await mongoDb
        .collection<RegistrationDoc>(REGISTRATIONS_SUBCOLLECTION)
        .find({ eventId: { $in: eventIds } }, { limit: 100000 });

    const counts: Record<string, number> = {};
    for (const id of eventIds) counts[id] = 0;
    for (const doc of docs) {
        counts[doc.eventId] = (counts[doc.eventId] || 0) + 1;
    }
    return counts;
};

export interface EventAttendee {
    uid: string;
    displayName: string;
    email: string;
}

/** Who signed up for an event, resolved to names. Admin-only. */
export const getEventAttendees = async (eventId: string): Promise<EventAttendee[]> => {
    await requireEventManager();

    const regs = await mongoDb
        .collection<RegistrationDoc>(REGISTRATIONS_SUBCOLLECTION)
        .find({ eventId }, { limit: 100000 });
    const userIds = regs.map((r) => r.userId).filter(Boolean);
    if (userIds.length === 0) return [];

    const users = await mongoDb
        .collection<{ _id: string; displayName?: string; email?: string }>("users")
        .find({ _id: { $in: userIds } }, { limit: 100000 });

    const byId = new Map(users.map((u) => [u._id, u]));
    return userIds.map((uid) => {
        const user = byId.get(uid);
        return {
            uid,
            // A registration can outlive its user record; show the id rather
            // than an empty row so the admin still sees the entry exists.
            displayName: user?.displayName || user?.email || uid,
            email: user?.email || "",
        };
    });
};
