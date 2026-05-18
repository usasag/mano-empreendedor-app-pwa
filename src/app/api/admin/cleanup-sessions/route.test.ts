import { vi, describe, it, expect, beforeEach } from "vitest";
import { POST } from "./route";
import { adminAuth, adminDb } from "@/lib/firebase-admin";
import { NextRequest, NextResponse } from "next/server";

vi.mock("@/lib/firebase-admin", () => ({
    adminAuth: {
        verifyIdToken: vi.fn(),
    },
    adminDb: {
        collection: vi.fn(),
        batch: vi.fn(),
    },
}));

// Mock NextRequest and NextResponse if needed, or use the real ones with mocks
describe("POST /api/admin/cleanup-sessions", () => {
    const mockUid = "admin-123";

    beforeEach(() => {
        vi.clearAllMocks();

        // Default: user is admin
        (adminAuth.verifyIdToken as any).mockResolvedValue({ uid: mockUid });
        (adminDb.collection as any).mockReturnValue({
            doc: vi.fn().mockReturnValue({
                get: vi.fn().mockResolvedValue({
                    data: () => ({ role: "administrador" }),
                }),
            }),
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockReturnThis(),
            get: vi.fn().mockResolvedValue({ empty: true, docs: [] }),
            add: vi.fn().mockResolvedValue({ id: "log-123" }),
        });
    });

    it("should return 400 for invalid request body (minutes out of range)", async () => {
        const req = new NextRequest("http://localhost/api/admin/cleanup-sessions", {
            method: "POST",
            headers: { authorization: "Bearer valid-token" },
            body: JSON.stringify({ minutes: 500 }),
        });

        const res = await POST(req);
        const data = await res.json();

        expect(res.status).toBe(400);
        expect(data.error).toBe("Invalid request body");
    });

    it("should return 429 if rate limit is exceeded", async () => {
        // Mock a recent audit log
        (adminDb.collection as any).mockReturnValueOnce({
            doc: vi.fn().mockReturnValue({
                get: vi.fn().mockResolvedValue({
                    data: () => ({ role: "administrador" }),
                }),
            }),
        });

        // Second call for rate limit check
        (adminDb.collection as any).mockReturnValueOnce({
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockReturnThis(),
            get: vi.fn().mockResolvedValue({ empty: false, docs: [{ id: "recent-log" }] }),
        });

        const req = new NextRequest("http://localhost/api/admin/cleanup-sessions", {
            method: "POST",
            headers: { authorization: "Bearer valid-token" },
            body: JSON.stringify({ minutes: 30 }),
        });

        const res = await POST(req);
        const data = await res.json();

        expect(res.status).toBe(429);
        expect(data.error).toMatch(/Too many requests/);
    });

    it("should perform cleanup successfully with valid parameters", async () => {
        // 1. requireAdmin -> userDoc.get()
        (adminDb.collection as any).mockReturnValueOnce({
            doc: vi.fn().mockReturnValue({
                get: vi.fn().mockResolvedValue({
                    data: () => ({ role: "administrador" }),
                }),
            }),
        });

        // 2. Rate limit check -> empty
        (adminDb.collection as any).mockReturnValueOnce({
            where: vi.fn().mockReturnThis(),
            limit: vi.fn().mockReturnThis(),
            get: vi.fn().mockResolvedValue({ empty: true }),
        });

        // 3. snapshot search -> docs
        (adminDb.collection as any).mockReturnValueOnce({
            where: vi.fn().mockReturnThis(),
            get: vi.fn().mockResolvedValue({
                docs: [
                    { ref: "ref1", data: () => ({}) },
                    { ref: "ref2", data: () => ({}) }
                ]
            }),
        });

        // Mock batch
        const mockBatch = {
            delete: vi.fn(),
            commit: vi.fn().mockResolvedValue(undefined),
        };
        (adminDb.batch as any).mockReturnValue(mockBatch);

        // 4. audit log add
        (adminDb.collection as any).mockReturnValueOnce({
            add: vi.fn().mockResolvedValue({ id: "log-123" }),
        });

        const req = new NextRequest("http://localhost/api/admin/cleanup-sessions", {
            method: "POST",
            headers: { authorization: "Bearer valid-token" },
            body: JSON.stringify({ minutes: 30, dryRun: false }),
        });

        const res = await POST(req);
        const data = await res.json();

        expect(res.status).toBe(200);
        expect(data.ok).toBe(true);
        expect(data.staleCount).toBe(2);
        expect(data.deletedCount).toBe(2);
        expect(mockBatch.delete).toHaveBeenCalledTimes(2);
        expect(mockBatch.commit).toHaveBeenCalled();
    });
});
