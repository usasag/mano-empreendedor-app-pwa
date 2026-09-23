import { mongoDb } from "@/lib/mongodb";
import { createLogger } from "@/lib/logger";

const log = createLogger("notify");
const APP_URL = process.env.APP_URL || "https://redeprofamilia.com.br";

export const NOTIFICATIONS_COLLECTION = "notifications";

export interface InAppNotificationPayload {
    type: string;
    title: string;
    message: string;
    titleEn?: string;
    messageEn?: string;
    link?: string;
    metadata?: Record<string, unknown>;
    dedupeKey?: string;
}

function normalizeDedupeKey(value: string): string {
    return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 180);
}

/**
 * Admin user ids. Moderation entry points use this to tell the people who can
 * actually act that something is waiting — without it, a store or course sits
 * in the queue with nobody informed.
 */
export async function getAdminUserIds(): Promise<string[]> {
    const docs = await mongoDb
        .collection<{ _id: string }>("users")
        .find({ role: "administrador" }, { limit: 1000 });
    return docs.map((d) => d._id);
}

/** All user ids — used for broadcast (all-users) notifications. */
export async function getAllUserIds(): Promise<string[]> {
    const docs = await mongoDb.collection<{ _id: string }>("users").find({}, { limit: 100000 });
    return docs.map((d) => d._id);
}

/**
 * Write in-app notifications for a set of users — locale-aware, batched,
 * deduped. This is the write-path replacement for the Cloud Functions Firestore
 * triggers. In-app only; push/email go through dispatchNotification. Non-fatal.
 */
export async function notifyUsersInApp(
    userIds: string[],
    payload: InAppNotificationPayload
): Promise<void> {
    if (userIds.length === 0) return;

    const localeById = new Map<string, string>();
    try {
        const docs = await mongoDb
            .collection<{ _id: string; languagePreference?: string }>("users")
            .find({ _id: { $in: userIds } }, { limit: userIds.length });
        for (const d of docs) localeById.set(d._id, d.languagePreference || "pt-BR");
    } catch (err) {
        log.warn("Failed to load user locales for notification:", err);
    }

    const link = payload.link ? `${APP_URL}${payload.link}` : undefined;
    const dedupe = payload.dedupeKey ? normalizeDedupeKey(payload.dedupeKey) : null;
    const now = new Date().toISOString();

    // Chunked so a broadcast to every user stays within the Worker's limits.
    const chunkSize = 400;
    for (let i = 0; i < userIds.length; i += chunkSize) {
        const chunk = userIds.slice(i, i + chunkSize);
        const docs = chunk.map((userId) => {
            const locale = localeById.get(userId) || "pt-BR";
            const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
            const message = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
            return {
                // A stable _id makes the dedupe key an idempotency guarantee.
                _id: dedupe ? `${userId}_${payload.type}_${dedupe}` : crypto.randomUUID(),
                userId,
                type: payload.type,
                title,
                message,
                read: false,
                metadata: payload.metadata || {},
                createdAt: now,
                ...(link ? { link } : {}),
                ...(payload.dedupeKey ? { dedupeKey: payload.dedupeKey } : {}),
            };
        });
        await mongoDb.collection(NOTIFICATIONS_COLLECTION).bulkUpsert(docs);
    }
}
