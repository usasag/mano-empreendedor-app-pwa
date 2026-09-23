import { getGoogleAccessToken, getProjectId } from "@/lib/firebase-admin";
import { mongoDb } from "@/lib/mongodb";
import { NOTIFICATIONS_COLLECTION } from "@/features/notifications/notify";
import { Resend } from "resend";
import { createLogger } from "@/lib/logger";

const log = createLogger("dispatch");
const APP_URL = process.env.APP_URL || "https://redeprofamilia.com.br";
const FROM_EMAIL = process.env.FROM_EMAIL || "Rede Pró-Família <onboarding@resend.dev>";
const RESEND_API_KEY = process.env.RESEND_API_KEY || "";

export type NotificationType =
    | "store_approved" | "store_rejected"
    | "product_approved" | "product_rejected"
    | "course_registration_approved" | "course_approved" | "course_rejected" | "course_revision_requested"
    | "store_registration_approved" | "store_revision_requested"
    | "enrollment_created" | "enrollment_approved" | "enrollment_rejected"
    | "mentorship_request_received" | "mentorship_request_accepted" | "mentorship_request_rejected"
    | "ticket_created" | "ticket_message" | "ticket_status_changed"
    | "event_created" | "resource_created" | "role_changed" | "new_review";

export interface NotificationPayload {
    userId: string;
    type: NotificationType;
    title: string;
    message: string;
    titleEn?: string;
    messageEn?: string;
    link?: string;
    metadata?: Record<string, string>;
    dedupeKey?: string;
}

interface UserRecord {
    _id: string;
    email?: string;
    languagePreference?: string;
    fcmTokens?: string[];
    notificationPreferences?: {
        push?: Record<string, boolean>;
        email?: Record<string, boolean>;
    };
}

function normalizeDedupeKey(value: string): string {
    return value.replace(/[^a-zA-Z0-9_-]/g, "_").slice(0, 180);
}

function localeOf(user: UserRecord | null): "pt-BR" | "en-US" {
    return user?.languagePreference === "en-US" ? "en-US" : "pt-BR";
}

async function getUserRecord(uid: string): Promise<UserRecord | null> {
    return mongoDb.collection<UserRecord>("users").findOne({ _id: uid });
}

async function setUserFcmTokens(uid: string, tokens: string[]): Promise<void> {
    await mongoDb.collection("users").updateOne({ _id: uid }, { $set: { fcmTokens: tokens } });
}

/** In-app notification (MongoDB `notifications`), deduped + locale-aware. */
async function createInAppNotification(payload: NotificationPayload, locale: "pt-BR" | "en-US"): Promise<void> {
    const dedupe = payload.dedupeKey ? normalizeDedupeKey(payload.dedupeKey) : null;
    const id = dedupe
        ? `${payload.userId}_${payload.type}_${dedupe}`
        : crypto.randomUUID();

    const collection = mongoDb.collection(NOTIFICATIONS_COLLECTION);

    if (dedupe) {
        const existing = await collection.findOne({ _id: id });
        if (existing) return;
    }

    const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
    const message = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
    const docData: Record<string, unknown> = {
        _id: id,
        userId: payload.userId,
        type: payload.type,
        title,
        message,
        read: false,
        metadata: payload.metadata || {},
        createdAt: new Date().toISOString(),
    };
    if (payload.link) docData.link = `${APP_URL}${payload.link}`;
    if (payload.dedupeKey) docData.dedupeKey = payload.dedupeKey;
    await collection.insertOne(docData);
}

/**
 * Web push via the FCM HTTP v1 REST API. firebase-admin's `getMessaging()` is
 * unavailable on Workers, and v1 has no multicast endpoint, so each token is
 * sent individually. Invalid/expired tokens are pruned back to Mongo.
 */
async function sendPush(user: UserRecord, payload: NotificationPayload, locale: "pt-BR" | "en-US"): Promise<void> {
    const tokens = Array.from(
        new Set((user.fcmTokens || []).filter((t): t is string => typeof t === "string" && t.length > 0))
    );
    if (tokens.length === 0) return;

    const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
    const body = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;

    const accessToken = await getGoogleAccessToken();
    const endpoint = `https://fcm.googleapis.com/v1/projects/${getProjectId()}/messages:send`;

    // FCM data values must all be strings.
    const data: Record<string, string> = {
        type: payload.type,
        link: payload.link || "/",
        ...(payload.metadata || {}),
    };

    const invalid: string[] = [];
    await Promise.all(
        tokens.map(async (token) => {
            const res = await fetch(endpoint, {
                method: "POST",
                headers: {
                    Authorization: `Bearer ${accessToken}`,
                    "Content-Type": "application/json",
                },
                body: JSON.stringify({
                    message: {
                        token,
                        notification: { title, body },
                        data,
                        webpush: {
                            fcm_options: { link: payload.link || "/" },
                            notification: {
                                icon: "/icons/icon-192.png",
                                badge: "/icons/icon-48.png",
                                tag: payload.dedupeKey || payload.type,
                                renotify: true,
                            },
                        },
                    },
                }),
            });

            if (res.ok) return;

            // 404 UNREGISTERED / 400 INVALID_ARGUMENT mean the token is dead.
            if (res.status === 404 || res.status === 400) {
                invalid.push(token);
                return;
            }
            log.warn(`FCM push failed for ${user._id} (status ${res.status})`);
        })
    );

    if (invalid.length > 0) {
        await setUserFcmTokens(user._id, tokens.filter((t) => !invalid.includes(t)));
    }
}

let resendClient: Resend | null = null;
function getResend(): Resend {
    if (!resendClient) resendClient = new Resend(RESEND_API_KEY);
    return resendClient;
}

async function sendEmail(to: string, payload: NotificationPayload, locale: "pt-BR" | "en-US"): Promise<void> {
    if (!RESEND_API_KEY) {
        log.warn("RESEND_API_KEY not configured, skipping email");
        return;
    }
    const title = locale === "en-US" && payload.titleEn ? payload.titleEn : payload.title;
    const message = locale === "en-US" && payload.messageEn ? payload.messageEn : payload.message;
    const defaultButtonText = locale === "en-US" ? "View details" : "Ver detalhes";
    const rightsReserved = locale === "en-US" ? "All rights reserved." : "Todos os direitos reservados.";
    const managePrefsText = locale === "en-US" ? "Manage notification preferences" : "Gerenciar preferencias de notificacao";
    const unsubscribeUrl = `${APP_URL}/profile/notifications`;
    const actionUrl = payload.link ? `${APP_URL}${payload.link}` : APP_URL;

    const html = `
<!DOCTYPE html>
<html lang="${locale}">
<head><meta charset="UTF-8"><meta name="viewport" content="width=device-width, initial-scale=1.0"></head>
<body style="margin:0;padding:0;background-color:#f4f7fa;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background-color:#f4f7fa;padding:40px 20px;">
        <tr><td align="center">
            <table width="600" cellpadding="0" cellspacing="0" style="background-color:#ffffff;border-radius:16px;overflow:hidden;box-shadow:0 2px 8px rgba(0,0,0,0.08);">
                <tr><td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 60%,#14B8A6 100%);padding:32px 40px;text-align:center;">
                    <h1 style="color:#ffffff;margin:0;font-size:24px;font-weight:800;">Rede Pró-Família</h1>
                </td></tr>
                <tr><td style="padding:40px;">
                    <h2 style="color:#1a202c;margin:0 0 16px;font-size:20px;font-weight:700;">${title}</h2>
                    <p style="color:#4a5568;margin:0 0 24px;font-size:16px;line-height:1.6;">${message}</p>
                    ${payload.link ? `
                    <table cellpadding="0" cellspacing="0" style="margin:0 auto;"><tr>
                        <td style="background:linear-gradient(135deg,#3B82F6 0%,#2563EB 100%);border-radius:12px;">
                            <a href="${actionUrl}" style="display:inline-block;padding:14px 32px;color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;">${defaultButtonText}</a>
                        </td>
                    </tr></table>` : ""}
                </td></tr>
                <tr><td style="padding:24px 40px;border-top:1px solid #e2e8f0;text-align:center;">
                    <p style="color:#a0aec0;font-size:12px;margin:0 0 8px;">© ${new Date().getFullYear()} Rede Pró-Família. ${rightsReserved}</p>
                    <a href="${unsubscribeUrl}" style="color:#a0aec0;font-size:12px;text-decoration:underline;">${managePrefsText}</a>
                </td></tr>
            </table>
        </td></tr>
    </table>
</body></html>`;

    await getResend().emails.send({ from: FROM_EMAIL, to, subject: title, html });
}

/**
 * Full write-path notification dispatch (in-app + push + email), locale- and
 * preference-aware. Port of functions/src/helpers/index.ts:dispatchNotification
 * so migrated (MongoDB) server actions can notify without a Firestore trigger.
 * Every channel is best-effort; a failure in one never blocks the others or the
 * caller.
 */
export async function dispatchNotification(payload: NotificationPayload): Promise<void> {
    let user: UserRecord | null = null;
    try {
        user = await getUserRecord(payload.userId);
    } catch (err) {
        log.error(`Failed to load user ${payload.userId} for notification:`, err);
    }
    const locale = localeOf(user);

    try {
        await createInAppNotification(payload, locale);
    } catch (err) {
        log.error(`Failed to create in-app notification for ${payload.userId}:`, err);
    }

    const prefs = user?.notificationPreferences;
    const pushEnabled = prefs?.push?.[payload.type] !== false;
    if (user && pushEnabled) {
        try {
            await sendPush(user, payload, locale);
        } catch (err) {
            log.error(`Failed to send push for ${payload.userId}:`, err);
        }
    }

    const emailEnabled = prefs?.email?.[payload.type] !== false;
    if (user?.email && emailEnabled) {
        try {
            await sendEmail(user.email, payload, locale);
        } catch (err) {
            log.error(`Failed to send email for ${payload.userId}:`, err);
        }
    }
}
