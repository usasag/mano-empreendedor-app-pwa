import { cookies } from "next/headers";
import { getAdminAuth } from "@/lib/firebase-admin";
import { createLogger } from "@/lib/logger";
import type { UserRole } from "@/types/user";

const log = createLogger("auth.server");

// Kept as `__session` for continuity with existing sessions (the name was
// originally forced by Firebase Hosting, which only forwards this cookie).
const SESSION_COOKIE = "__session";

export interface CurrentUser {
    uid: string;
    email?: string;
    role?: UserRole;
}

/**
 * Resolve the authenticated user from the Firebase session cookie. Returns null
 * if there is no valid session. Use inside server actions / route handlers /
 * server components — never trust client-supplied identity.
 */
export async function getCurrentUser(): Promise<CurrentUser | null> {
    const store = await cookies();
    const session = store.get(SESSION_COOKIE)?.value;
    if (!session) return null;

    try {
        const adminAuth = await getAdminAuth();
        const decoded = await adminAuth.verifySessionCookie(session);
        return {
            uid: decoded.uid,
            email: decoded.email,
            role: decoded.role as UserRole | undefined,
        };
    } catch {
        // Invalid/expired/revoked session cookie — treat as unauthenticated.
        return null;
    }
}

/** Require an authenticated user; throws "UNAUTHENTICATED" otherwise. */
export async function requireUser(): Promise<CurrentUser> {
    const user = await getCurrentUser();
    if (!user) {
        log.warn("Rejected unauthenticated server action call");
        throw new Error("UNAUTHENTICATED");
    }
    return user;
}

/** Require one of the given roles; throws "FORBIDDEN" otherwise. */
export async function requireRole(...roles: UserRole[]): Promise<CurrentUser> {
    const user = await requireUser();
    if (!user.role || !roles.includes(user.role)) {
        log.warn(`Rejected action: uid=${user.uid} role=${user.role} needs one of [${roles.join(", ")}]`);
        throw new Error("FORBIDDEN");
    }
    return user;
}

/** Require the administrator role. */
export async function requireAdmin(): Promise<CurrentUser> {
    return requireRole("administrador");
}

/**
 * Require permission to manage events: the dedicated "organizador" role, or an
 * administrator. Kept as its own helper so every event entry point agrees on
 * who may write, and so widening it later is a single edit.
 */
export async function requireEventManager(): Promise<CurrentUser> {
    return requireRole("organizador", "administrador");
}
