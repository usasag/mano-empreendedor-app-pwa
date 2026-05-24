import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";

/**
 * Lightweight auth gate middleware.
 *
 * Since Firebase Auth is client-side, we use a `__session` cookie
 * (set by AuthInitializer on login) as a signal that the user is authenticated.
 * This is NOT a cryptographic verification — Firestore rules and API routes
 * still enforce real auth. This middleware prevents unauthenticated users from
 * seeing protected page shells before the client-side redirect kicks in.
 */

const PUBLIC_ROUTES = new Set([
    "/",
    "/login",
    "/register",
    "/recovery",
    "/marketplace",
    "/learn",
    "/events",
    "/resources",
    "/faq",
    "/termos",
    "/privacidade",
    "/mentorship",
]);

/** Route prefixes that are always public (dynamic segments) */
const PUBLIC_PREFIXES = [
    "/marketplace/",
    "/events/",
    "/mentorship/",
    "/api/",
    "/_next/",
    "/icons/",
];

function isPublicRoute(pathname: string): boolean {
    if (PUBLIC_ROUTES.has(pathname)) return true;
    if (PUBLIC_PREFIXES.some((prefix) => pathname.startsWith(prefix))) return true;

    // /learn and /learn/[courseId] are public, but /learn/[courseId]/lesson/* is protected
    if (pathname.startsWith("/learn")) {
        return !pathname.includes("/lesson/");
    }

    return false;
}

export function middleware(request: NextRequest) {
    const { pathname } = request.nextUrl;

    // Skip static files and Next.js internals
    if (
        pathname.startsWith("/_next/") ||
        pathname.startsWith("/api/") ||
        pathname.includes(".") // static files (icons, manifest, etc.)
    ) {
        return NextResponse.next();
    }

    // Public routes — always allow
    if (isPublicRoute(pathname)) {
        return NextResponse.next();
    }

    // Everything else requires authentication (default-deny)
    const session = request.cookies.get("__session")?.value;

    if (!session) {
        const loginUrl = new URL("/login", request.url);
        loginUrl.searchParams.set("next", pathname);
        return NextResponse.redirect(loginUrl);
    }

    return NextResponse.next();
}

export const config = {
    matcher: [
        /*
         * Match all request paths except:
         * - _next/static (static files)
         * - _next/image (image optimization files)
         * - favicon.ico, icons, manifest
         */
        "/((?!_next/static|_next/image|favicon|icons|manifest).*)",
    ],
};
