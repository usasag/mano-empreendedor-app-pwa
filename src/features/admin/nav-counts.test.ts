import { describe, it, expect } from "vitest";
import { pickCount, pickPending } from "./nav-counts";

describe("pickCount", () => {
    it("does not move when more rows are loaded", () => {
        // The reported bug, stated as an assertion: pressing "ver mais" grows
        // the loaded array, and the badge must not care.
        const total = 131;
        expect(pickCount(total)).toBe(131);
        expect(pickCount(total)).toBe(131);
    });

    it("shows nothing rather than the number of rows on screen", () => {
        // Before the fix this position held `users.length`. Returning undefined
        // makes the nav hide the badge; it must never fall back to a count of
        // what happens to be loaded.
        expect(pickCount(null)).toBeUndefined();
        expect(pickCount(undefined)).toBeUndefined();
    });

    it("keeps a real zero", () => {
        // `??`, not `||`: an empty collection is a fact, not a missing value.
        expect(pickCount(0)).toBe(0);
    });
});

describe("pickPending", () => {
    it("prefers the database total", () => {
        expect(pickPending(7, 2)).toBe(7);
    });

    it("falls back to what is visible and actionable", () => {
        expect(pickPending(null, 2)).toBe(2);
        expect(pickPending(undefined, 0)).toBe(0);
    });

    it("keeps a real zero from the database", () => {
        expect(pickPending(0, 5)).toBe(0);
    });
});
