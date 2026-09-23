import { NextRequest, NextResponse } from "next/server";
import { getAdminAuth } from "@/lib/firebase-admin";
import { createLogger } from "@/lib/logger";

const log = createLogger("auth.session");
const SESSION_COOKIE = "__session";
const EXPIRES_IN_MS = 14 * 24 * 60 * 60 * 1000; // 14 days

/** Exchange a Firebase ID token for an HttpOnly session cookie.
 * The token is passed via the Authorization header (Bearer) rather than a JSON
 * body — headers survive transport/proxy layers that can strip request bodies. */
export async function POST(request: NextRequest) {
    const authz = request.headers.get("authorization") || "";
    const idToken = authz.startsWith("Bearer ") ? authz.slice(7).trim() : "";

    if (!idToken) {
        return NextResponse.json({ error: "missing bearer token" }, { status: 400 });
    }

    try {
        const adminAuth = await getAdminAuth();
        // Do NOT call verifyIdToken() here. Firebase signs ID tokens and session
        // cookies with two different key sets, but the library caches whichever
        // it fetched last under a single KV key — so verifying an ID token here
        // poisoned the cache and made every later verifySessionCookie() fail
        // with "kid claim does not correspond to a known public key".
        // createSessionCookie already rejects an invalid or expired ID token
        // server-side, so nothing is lost by dropping the extra check.
        const sessionCookie = await adminAuth.createSessionCookie(idToken, {
            expiresIn: EXPIRES_IN_MS,
        });

        const res = NextResponse.json({ ok: true });
        res.cookies.set(SESSION_COOKIE, sessionCookie, {
            httpOnly: true,
            secure: process.env.NODE_ENV === "production",
            sameSite: "lax",
            path: "/",
            maxAge: EXPIRES_IN_MS / 1000,
        });
        return res;
    } catch (error) {
        log.error("Failed to create session cookie:", error);
        return NextResponse.json({ error: "invalid token" }, { status: 401 });
    }
}

/** Clear the session cookie (logout). */
export async function DELETE() {
    const res = NextResponse.json({ ok: true });
    res.cookies.set(SESSION_COOKIE, "", { httpOnly: true, path: "/", maxAge: 0 });
    return res;
}
