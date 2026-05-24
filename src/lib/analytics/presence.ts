"use client";

/**
 * Presence tracking has been removed to eliminate Firestore write costs.
 * Active user counts are now derived from audit_logs (page views) instead.
 *
 * This module is kept as a no-op stub so existing imports don't break.
 */

export interface PresenceIdentity {
    userId?: string;
    userEmail?: string;
    userRole?: string;
    region?: string;
}

// eslint-disable-next-line @typescript-eslint/no-unused-vars
export function startPresenceTracking(_identity: PresenceIdentity, _pathname: string) {
    // No-op: presence tracking disabled to save Firestore costs
    return () => {};
}
