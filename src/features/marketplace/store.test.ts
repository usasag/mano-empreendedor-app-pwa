import { describe, it, expect, vi, beforeEach } from "vitest";
import { useMarketplaceStore } from "./store";
import {
    getStoresByOwner,
    listStoreProducts,
    listStores,
    listAllProducts,
} from "./services";

vi.mock("./services", () => ({
    getStoresByOwner: vi.fn(),
    listStoreProducts: vi.fn(),
    listStores: vi.fn(),
    listAllProducts: vi.fn(),
    listStoreLocations: vi.fn(),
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

const mockGetStoresByOwner = vi.mocked(getStoresByOwner);
const mockListStoreProducts = vi.mocked(listStoreProducts);
const mockListStores = vi.mocked(listStores);
const mockListAllProducts = vi.mocked(listAllProducts);

const KEY_U1 = "pf.myStore.selectedId.u1";

const initialState = {
    stateFilter: "",
    cityFilter: "",
    storeLocations: [],
    userStores: [],
    storesOwnerId: null,
    selectedStoreId: null,
    userProducts: [],
    loadingUserStores: false,
    marketStores: [],
    marketProducts: [],
    loadingMarket: false,
    error: false,
    regionFilter: "",
    categoryFilter: "",
    searchFilter: "",
};

describe("Marketplace Store", () => {
    beforeEach(() => {
        vi.clearAllMocks();
        window.localStorage.clear();
        useMarketplaceStore.setState({ ...initialState });
    });

    describe("fetchUserStores", () => {
        it("opens the store directly when the seller owns exactly one", async () => {
            const stores = [{ id: "store1" }] as never;
            const products = [{ id: "prod1" }] as never;
            mockGetStoresByOwner.mockResolvedValue(stores);
            mockListStoreProducts.mockResolvedValue(products);

            await useMarketplaceStore.getState().fetchUserStores("u1");

            const state = useMarketplaceStore.getState();
            expect(state.userStores).toBe(stores);
            expect(state.selectedStoreId).toBe("store1");
            expect(state.userProducts).toBe(products);
            expect(state.loadingUserStores).toBe(false);
            expect(state.error).toBe(false);
        });

        it("selects nothing when the seller owns several stores, so the list is shown", async () => {
            mockGetStoresByOwner.mockResolvedValue([{ id: "store1" }, { id: "store2" }] as never);

            await useMarketplaceStore.getState().fetchUserStores("u1");

            const state = useMarketplaceStore.getState();
            expect(state.selectedStoreId).toBeNull();
            expect(mockListStoreProducts).not.toHaveBeenCalled();
        });

        it("restores the store the seller last worked on after a reload", async () => {
            window.localStorage.setItem(KEY_U1, "store2");
            mockGetStoresByOwner.mockResolvedValue([{ id: "store1" }, { id: "store2" }] as never);
            mockListStoreProducts.mockResolvedValue([] as never);

            await useMarketplaceStore.getState().fetchUserStores("u1");

            expect(useMarketplaceStore.getState().selectedStoreId).toBe("store2");
            expect(mockListStoreProducts).toHaveBeenCalledWith("store2");
        });

        it("never shows one member the stores of the account before them", async () => {
            // A shared phone: u1 signs out, u2 signs in.
            window.localStorage.setItem(KEY_U1, "store1");
            useMarketplaceStore.setState({
                userStores: [{ id: "store1" }] as never,
                storesOwnerId: "u1",
                selectedStoreId: "store1",
                userProducts: [{ id: "p1" }] as never,
            });
            mockGetStoresByOwner.mockResolvedValue([] as never);

            await useMarketplaceStore.getState().fetchUserStores("u2");

            const state = useMarketplaceStore.getState();
            expect(state.userStores).toEqual([]);
            expect(state.selectedStoreId).toBeNull();
            expect(state.userProducts).toEqual([]);
            expect(state.storesOwnerId).toBe("u2");
            // and the other member's remembered choice is left untouched
            expect(window.localStorage.getItem(KEY_U1)).toBe("store1");
        });

        it("drops a remembered store that is no longer owned", async () => {
            window.localStorage.setItem(KEY_U1, "gone");
            mockGetStoresByOwner.mockResolvedValue([{ id: "store1" }, { id: "store2" }] as never);

            await useMarketplaceStore.getState().fetchUserStores("u1");

            expect(useMarketplaceStore.getState().selectedStoreId).toBeNull();
            expect(window.localStorage.getItem(KEY_U1)).toBeNull();
        });

        it("sets error true, loading false on failure", async () => {
            mockGetStoresByOwner.mockRejectedValue(new Error("boom"));

            await expect(
                useMarketplaceStore.getState().fetchUserStores("u1")
            ).resolves.toBeUndefined();

            const state = useMarketplaceStore.getState();
            expect(state.error).toBe(true);
            expect(state.loadingUserStores).toBe(false);
        });
    });

    describe("selectStore", () => {
        it("selects the store and loads its products on success", async () => {
            useMarketplaceStore.setState({
                userStores: [{ id: "store1" }, { id: "store2" }] as never,
            });
            const products = [{ id: "prod2" }] as never;
            mockListStoreProducts.mockResolvedValue(products);

            await useMarketplaceStore.getState().selectStore("store2");

            const state = useMarketplaceStore.getState();
            expect(state.selectedStoreId).toBe("store2");
            expect(state.userProducts).toBe(products);
            expect(state.error).toBe(false);
        });

        it("sets error true on failure while keeping selection", async () => {
            useMarketplaceStore.setState({
                userStores: [{ id: "store1" }] as never,
            });
            mockListStoreProducts.mockRejectedValue(new Error("boom"));

            await expect(
                useMarketplaceStore.getState().selectStore("store1")
            ).resolves.toBeUndefined();

            const state = useMarketplaceStore.getState();
            expect(state.error).toBe(true);
            expect(state.selectedStoreId).toBe("store1");
        });

        it("is a no-op when the store id is not owned", async () => {
            useMarketplaceStore.setState({
                userStores: [{ id: "store1" }] as never,
            });

            await useMarketplaceStore.getState().selectStore("unknown");

            expect(mockListStoreProducts).not.toHaveBeenCalled();
            expect(useMarketplaceStore.getState().error).toBe(false);
        });
    });

    describe("clearSelectedStore", () => {
        it("returns to the store list and forgets the remembered store", async () => {
            useMarketplaceStore.setState({
                userStores: [{ id: "store1" }, { id: "store2" }] as never,
                storesOwnerId: "u1",
            });
            mockListStoreProducts.mockResolvedValue([{ id: "p1" }] as never);
            await useMarketplaceStore.getState().selectStore("store1");
            expect(window.localStorage.getItem(KEY_U1)).toBe("store1");

            useMarketplaceStore.getState().clearSelectedStore();

            const state = useMarketplaceStore.getState();
            expect(state.selectedStoreId).toBeNull();
            expect(state.userProducts).toEqual([]);
            expect(window.localStorage.getItem(KEY_U1)).toBeNull();
        });
    });

    describe("location filters", () => {
        it("carries the chosen city and state into both queries", async () => {
            vi.mocked(listStores).mockResolvedValue([] as never);
            vi.mocked(listAllProducts).mockResolvedValue([] as never);
            useMarketplaceStore.setState({ stateFilter: "AM", cityFilter: "Manaus" });

            await useMarketplaceStore.getState().fetchMarketData();

            expect(listStores).toHaveBeenCalledWith(
                expect.objectContaining({ state: "AM", city: "Manaus" }),
                20
            );
            expect(listAllProducts).toHaveBeenCalledWith(
                expect.objectContaining({ state: "AM", city: "Manaus" }),
                40
            );
        });

        it("sends no location once the buyer clears it", async () => {
            vi.mocked(listStores).mockResolvedValue([] as never);
            vi.mocked(listAllProducts).mockResolvedValue([] as never);
            useMarketplaceStore.setState({ stateFilter: "", cityFilter: "" });

            await useMarketplaceStore.getState().fetchMarketData();

            const [storeFilters] = vi.mocked(listStores).mock.calls[0];
            expect(storeFilters).toMatchObject({ state: undefined, city: undefined });
        });

        it("drops the city when the state changes, since a city has one state", async () => {
            useMarketplaceStore.setState({ stateFilter: "AM", cityFilter: "Manaus" });

            useMarketplaceStore.getState().setStateFilter("SP");

            expect(useMarketplaceStore.getState().cityFilter).toBe("");
        });

        it("fills the state in when a city is picked on its own", async () => {
            // Otherwise the choice silently disappeared the moment the buyer
            // then touched the state select.
            useMarketplaceStore.setState({
                storeLocations: [{ state: "AM", city: "Manaus" }, { state: "SP", city: "Santos" }],
            });

            useMarketplaceStore.getState().setCityFilter("Manaus");

            expect(useMarketplaceStore.getState().stateFilter).toBe("AM");
        });

        it("guesses no state when two states share a city name", async () => {
            useMarketplaceStore.setState({
                storeLocations: [{ state: "AM", city: "Bom Jardim" }, { state: "MA", city: "Bom Jardim" }],
            });

            useMarketplaceStore.getState().setCityFilter("Bom Jardim");

            expect(useMarketplaceStore.getState().stateFilter).toBe("");
        });
    });

    describe("fetchMarketData", () => {
        it("sets market stores and products, clears loading and error on success", async () => {
            const stores = [{ id: "s1" }] as never;
            const products = [{ id: "p1" }] as never;
            mockListStores.mockResolvedValue(stores);
            mockListAllProducts.mockResolvedValue(products);

            await useMarketplaceStore.getState().fetchMarketData();

            const state = useMarketplaceStore.getState();
            expect(state.marketStores).toBe(stores);
            expect(state.marketProducts).toBe(products);
            expect(state.loadingMarket).toBe(false);
            expect(state.error).toBe(false);
        });

        it("sets error true, loading false on failure", async () => {
            mockListStores.mockRejectedValue(new Error("boom"));
            mockListAllProducts.mockResolvedValue([] as never);

            await expect(
                useMarketplaceStore.getState().fetchMarketData()
            ).resolves.toBeUndefined();

            const state = useMarketplaceStore.getState();
            expect(state.error).toBe(true);
            expect(state.loadingMarket).toBe(false);
        });
    });
});
