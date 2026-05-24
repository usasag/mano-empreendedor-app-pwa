import { describe, it, expect } from "vitest";
import { formatStoreLocation } from "./formatStoreLocation";

describe("formatStoreLocation", () => {
    it("returns city/state - region when all fields are present", () => {
        expect(
            formatStoreLocation({ city: "São Paulo", state: "SP", region: "Sudeste" })
        ).toBe("São Paulo/SP - Sudeste");
    });

    it("returns city/state when city and state exist but region is empty", () => {
        expect(
            formatStoreLocation({ city: "Curitiba", state: "PR", region: "" })
        ).toBe("Curitiba/PR");
    });

    it("returns only region when city is missing", () => {
        expect(
            formatStoreLocation({ city: undefined, state: "RJ", region: "Sudeste" })
        ).toBe("Sudeste");
    });

    it("returns only region when state is missing", () => {
        expect(
            formatStoreLocation({ city: "Manaus", state: undefined, region: "Norte" })
        ).toBe("Norte");
    });

    it("returns empty string when all fields are missing", () => {
        expect(
            formatStoreLocation({ city: undefined, state: undefined, region: "" })
        ).toBe("");
    });

    it("returns only region when city is empty string", () => {
        expect(
            formatStoreLocation({ city: "", state: "SP", region: "Sudeste" })
        ).toBe("Sudeste");
    });

    it("returns only region when state is empty string", () => {
        expect(
            formatStoreLocation({ city: "Recife", state: "", region: "Nordeste" })
        ).toBe("Nordeste");
    });

    it("trims whitespace from all fields", () => {
        expect(
            formatStoreLocation({ city: " Brasília ", state: " DF ", region: " Centro-Oeste " })
        ).toBe("Brasília/DF - Centro-Oeste");
    });

    it("treats whitespace-only fields as empty", () => {
        expect(
            formatStoreLocation({ city: "   ", state: "SP", region: "Sudeste" })
        ).toBe("Sudeste");
    });
});
