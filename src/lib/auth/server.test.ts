import { beforeEach, describe, expect, it, vi } from "vitest";

const cookiesMock = vi.fn();
vi.mock("next/headers", () => ({
    cookies: () => cookiesMock(),
}));

const verifySessionCookie = vi.fn();
vi.mock("@/lib/firebase-admin", () => ({
    getAdminAuth: async () => ({
        verifySessionCookie: (...args: unknown[]) => verifySessionCookie(...args),
    }),
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
    }),
}));

import { getCurrentUser, requireAdmin, requireRole, requireUser } from "@/lib/auth/server";

/** Configure the mocked cookie store: pass a value for the `__session` cookie, or undefined for none. */
function setSessionCookie(value: string | undefined) {
    const store = {
        get: vi.fn((name: string) => {
            if (name === "__session" && value !== undefined) {
                return { value };
            }
            return undefined;
        }),
    };
    cookiesMock.mockResolvedValue(store);
    return store;
}

beforeEach(() => {
    cookiesMock.mockReset();
    verifySessionCookie.mockReset();
});

describe("getCurrentUser", () => {
    it("returns the decoded user for a valid session cookie", async () => {
        setSessionCookie("valid-session-cookie");
        verifySessionCookie.mockResolvedValue({
            uid: "user-123",
            email: "user@example.com",
            role: "vendedor",
        });

        const user = await getCurrentUser();

        expect(user).toEqual({
            uid: "user-123",
            email: "user@example.com",
            role: "vendedor",
        });
        expect(verifySessionCookie).toHaveBeenCalledWith("valid-session-cookie");
    });

    it("returns null and skips verification when there is no session cookie", async () => {
        setSessionCookie(undefined);

        const user = await getCurrentUser();

        expect(user).toBeNull();
        expect(verifySessionCookie).not.toHaveBeenCalled();
    });

    it("returns null when verifySessionCookie throws (invalid/expired/revoked)", async () => {
        setSessionCookie("bad-session-cookie");
        verifySessionCookie.mockRejectedValue(new Error("session cookie expired"));

        const user = await getCurrentUser();

        expect(user).toBeNull();
        expect(verifySessionCookie).toHaveBeenCalledWith("bad-session-cookie");
    });
});

describe("requireUser", () => {
    it("returns the user when authenticated", async () => {
        setSessionCookie("valid-session-cookie");
        verifySessionCookie.mockResolvedValue({ uid: "user-123", email: "user@example.com", role: "membro" });

        const user = await requireUser();

        expect(user).toEqual({ uid: "user-123", email: "user@example.com", role: "membro" });
    });

    it("throws UNAUTHENTICATED when there is no user", async () => {
        setSessionCookie(undefined);

        await expect(requireUser()).rejects.toThrow("UNAUTHENTICATED");
    });
});

describe("requireRole", () => {
    it("returns the user when the role matches one of the allowed roles", async () => {
        setSessionCookie("valid-session-cookie");
        verifySessionCookie.mockResolvedValue({ uid: "seller-1", email: "seller@example.com", role: "vendedor" });

        const user = await requireRole("vendedor", "administrador");

        expect(user).toEqual({ uid: "seller-1", email: "seller@example.com", role: "vendedor" });
    });

    it("throws FORBIDDEN when the user's role is not in the allowed list", async () => {
        setSessionCookie("valid-session-cookie");
        verifySessionCookie.mockResolvedValue({ uid: "member-1", email: "member@example.com", role: "membro" });

        await expect(requireRole("vendedor", "administrador")).rejects.toThrow("FORBIDDEN");
    });

    it("throws FORBIDDEN when the user has no role", async () => {
        setSessionCookie("valid-session-cookie");
        verifySessionCookie.mockResolvedValue({ uid: "roleless-1", email: "roleless@example.com" });

        await expect(requireRole("membro")).rejects.toThrow("FORBIDDEN");
    });

    it("propagates UNAUTHENTICATED when there is no user", async () => {
        setSessionCookie(undefined);

        await expect(requireRole("membro")).rejects.toThrow("UNAUTHENTICATED");
    });
});

describe("requireAdmin", () => {
    it("returns the user for the administrador role", async () => {
        setSessionCookie("valid-session-cookie");
        verifySessionCookie.mockResolvedValue({ uid: "admin-1", email: "admin@example.com", role: "administrador" });

        const user = await requireAdmin();

        expect(user).toEqual({ uid: "admin-1", email: "admin@example.com", role: "administrador" });
    });

    it("throws FORBIDDEN for a non-administrador role", async () => {
        setSessionCookie("valid-session-cookie");
        verifySessionCookie.mockResolvedValue({ uid: "member-1", email: "member@example.com", role: "membro" });

        await expect(requireAdmin()).rejects.toThrow("FORBIDDEN");
    });
});
