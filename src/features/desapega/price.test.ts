import { describe, it, expect } from "vitest";
import { discountPercent, formatDesapegaPrice, hasValidPrice, isPriceNegotiable } from "./price";

const negotiable = { price: 0, priceNegotiable: true };
const priced = { price: 150 };

describe("formatDesapegaPrice", () => {
    it("never prints a negotiable listing as money", () => {
        expect(formatDesapegaPrice(negotiable)).toBe("A negociar");
        expect(formatDesapegaPrice(negotiable, "en-US")).toBe("Negotiable");
        expect(formatDesapegaPrice(negotiable)).not.toContain("0,00");
    });

    it("formats an ordinary price as currency", () => {
        expect(formatDesapegaPrice(priced)).toContain("150");
        expect(isPriceNegotiable(priced)).toBe(false);
    });
});

describe("hasValidPrice", () => {
    it("requires a positive price unless negotiable", () => {
        expect(hasValidPrice(priced)).toBe(true);
        expect(hasValidPrice({ price: 0 })).toBe(false);
        expect(hasValidPrice({ price: -5 })).toBe(false);
        expect(hasValidPrice({ price: Number.NaN })).toBe(false);
    });

    it("accepts a negotiable listing only with no number attached", () => {
        expect(hasValidPrice(negotiable)).toBe(true);
        expect(hasValidPrice({ price: 50, priceNegotiable: true })).toBe(false);
    });
});

describe("discountPercent", () => {
    it("compares against the value when new", () => {
        expect(discountPercent({ price: 50, originalPrice: 200 })).toBe(75);
    });

    it("has nothing to compare when negotiable, unset or not cheaper", () => {
        expect(discountPercent({ ...negotiable, originalPrice: 200 })).toBeNull();
        expect(discountPercent({ price: 50 })).toBeNull();
        expect(discountPercent({ price: 50, originalPrice: 0 })).toBeNull();
        expect(discountPercent({ price: 250, originalPrice: 200 })).toBeNull();
    });
});
