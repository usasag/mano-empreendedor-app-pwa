"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth/server";
import { createLogger } from "@/lib/logger";
import type { AppNotification } from "@/types/notification";

const log = createLogger("notifications.services");

const NOTIFICATIONS_COLLECTION = "notifications";

interface NotificationDoc {
    _id: string;
    userId: string;
    type: string;
    title: string;
    message: string;
    read: boolean;
    link?: string;
    metadata?: Record<string, unknown>;
    createdAt: string;
    readAt?: string;
}

function mapNotification(doc: NotificationDoc): AppNotification {
    return {
        id: doc._id,
        userId: doc.userId,
        type: doc.type,
        title: doc.title,
        message: doc.message,
        read: doc.read,
        link: doc.link,
        metadata: doc.metadata,
        createdAt: new Date(doc.createdAt),
        readAt: doc.readAt ? new Date(doc.readAt) : undefined,
    } as AppNotification;
}

/** A user may only ever read/modify their own notifications. */
async function requireSelf(userId: string): Promise<void> {
    const caller = await requireUser();
    if (caller.uid !== userId && caller.role !== "administrador") {
        log.warn(`Rejected notification access: caller=${caller.uid} target=${userId}`);
        throw new Error("FORBIDDEN");
    }
}

export async function listNotifications(
    userId: string,
    limitCount = 20
): Promise<AppNotification[]> {
    await requireSelf(userId);
    const docs = await mongoDb
        .collection<NotificationDoc>(NOTIFICATIONS_COLLECTION)
        .find({ userId }, { sort: { createdAt: -1 }, limit: limitCount });
    return docs.map(mapNotification);
}

export async function getUnreadCount(userId: string): Promise<number> {
    await requireSelf(userId);
    return mongoDb.collection(NOTIFICATIONS_COLLECTION).count({ userId, read: false });
}

export async function markNotificationRead(notificationId: string): Promise<void> {
    const caller = await requireUser();
    // Scope the update by userId so one user can't flip another's notification.
    await mongoDb.collection(NOTIFICATIONS_COLLECTION).updateOne(
        { _id: notificationId, userId: caller.uid },
        { $set: { read: true, readAt: new Date().toISOString() } }
    );
}

export async function markAllNotificationsRead(userId: string): Promise<void> {
    await requireSelf(userId);
    await mongoDb.collection(NOTIFICATIONS_COLLECTION).updateMany(
        { userId, read: false },
        { $set: { read: true, readAt: new Date().toISOString() } }
    );
}
