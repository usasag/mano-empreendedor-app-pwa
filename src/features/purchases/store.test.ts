import { describe, it, expect, vi, beforeEach } from "vitest";
import { usePurchasesStore } from "./store";
import { getUserPurchases, getUserSales } from "./services";

vi.mock("./services", () => ({
    getUserPurchases: vi.fn(),
    getUserSales: vi.fn(),
}));

vi.mock("@/lib/logger", () => ({
    createLogger: () => ({
        debug: vi.fn(),
        info: vi.fn(),
        warn: vi.fn(),
        error: vi.fn(),
        audit: vi.fn(),
    }),
}));

const mockGetUserPurchases = vi.mocked(getUserPurchases);
const mockGetUserSales = vi.mocked(getUserSales);

describe("Purchases Store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        usePurchasesStore.setState({
            purchases: [],
            sales: [],
            loading: false,
            error: false,
            hasPromptedForCurrentProduct: false,
        });
    });

    describe("loadPurchases", () => {
        it("sets purchases, clears loading and error on success", async () => {
            const purchases = [{ id: "p1" }] as never;
            mockGetUserPurchases.mockResolvedValue(purchases);

            await usePurchasesStore.getState().loadPurchases("u1");

            const state = usePurchasesStore.getState();
            expect(state.purchases).toBe(purchases);
            expect(state.loading).toBe(false);
            expect(state.error).toBe(false);
        });

        it("sets error true, loading false on failure", async () => {
            mockGetUserPurchases.mockRejectedValue(new Error("boom"));

            await expect(
                usePurchasesStore.getState().loadPurchases("u1")
            ).resolves.toBeUndefined();

            const state = usePurchasesStore.getState();
            expect(state.error).toBe(true);
            expect(state.loading).toBe(false);
        });
    });

    describe("loadSales", () => {
        it("sets sales, clears loading and error on success", async () => {
            const sales = [{ id: "s1" }] as never;
            mockGetUserSales.mockResolvedValue(sales);

            await usePurchasesStore.getState().loadSales("u1");

            const state = usePurchasesStore.getState();
            expect(state.sales).toBe(sales);
            expect(state.loading).toBe(false);
            expect(state.error).toBe(false);
        });

        it("sets error true, loading false on failure", async () => {
            mockGetUserSales.mockRejectedValue(new Error("boom"));

            await expect(
                usePurchasesStore.getState().loadSales("u1")
            ).resolves.toBeUndefined();

            const state = usePurchasesStore.getState();
            expect(state.error).toBe(true);
            expect(state.loading).toBe(false);
        });
    });
});
