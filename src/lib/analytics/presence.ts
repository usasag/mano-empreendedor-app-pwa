"use client";

import { deleteDoc, doc, serverTimestamp, setDoc } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { createLogger } from "@/lib/logger";
import { analyticsTracker } from "@/lib/analytics/tracker";
import type { UDVRegion, UserRole } from "@/types";

const log = createLogger("analytics.presence");

const ACTIVE_SESSIONS_COLLECTION = "active_sessions";
const HEARTBEAT_INTERVAL_MS = 30000;

function isPermissionError(error: unknown): boolean {
    if (!(error instanceof Error)) return false;
    const message = error.message.toLowerCase();
    return message.includes("missing or insufficient permissions")
        || message.includes("permission-denied")
        || message.includes("insufficient permissions");
}

function createSessionId() {
    if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
        return crypto.randomUUID();
    }
    return `sess_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`;
}

export interface PresenceIdentity {
    userId?: string;
    userEmail?: string;
    userRole?: UserRole;
    region?: UDVRegion;
}

export function startPresenceTracking(identity: PresenceIdentity, pathname: string) {
    if (!identity.userId) {
        return () => {};
    }

    const sessionId = createSessionId();
    const docRef = doc(db, ACTIVE_SESSIONS_COLLECTION, sessionId);
    let presenceWriteAllowed = true;

    const heartbeat = async () => {
        try {
            if (presenceWriteAllowed) {
                await setDoc(
                    docRef,
                    {
                        sessionId,
                        userId: identity.userId,
                        userEmail: identity.userEmail || null,
                        userRole: identity.userRole || null,
                        region: identity.region || null,
                        pathname,
                        lastSeen: serverTimestamp(),
                        createdAt: serverTimestamp(),
                    },
                    { merge: true }
                );
            }

            analyticsTracker.heartbeat(pathname, {
                userId: identity.userId,
                userEmail: identity.userEmail,
                userRole: identity.userRole,
                region: identity.region,
            });
        } catch (error) {
            if (isPermissionError(error)) {
                presenceWriteAllowed = false;
                log.warn("Presence writes disabled by permissions; keeping analytics heartbeat only", error);
                return;
            }
            log.warn("Failed to send presence heartbeat", error);
        }
    };

    void heartbeat();
    const intervalId = window.setInterval(() => {
        void heartbeat();
    }, HEARTBEAT_INTERVAL_MS);

    const handleBeforeUnload = () => {
        void deleteDoc(docRef);
    };

    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
        window.clearInterval(intervalId);
        window.removeEventListener("beforeunload", handleBeforeUnload);
        if (presenceWriteAllowed) {
            void deleteDoc(docRef);
        }
    };
}
