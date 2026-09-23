import { describe, expect, it } from "vitest";
import { removeUndefined, toJsDate } from "./utils";

describe("toJsDate", () => {
    it("returns the same Date for a valid Date input", () => {
        const d = new Date("2024-01-15T10:00:00.000Z");
        expect(toJsDate(d)).toBe(d);
    });

    it("returns null for an invalid Date input", () => {
        expect(toJsDate(new Date("not-a-date"))).toBeNull();
    });

    it("parses an ISO string", () => {
        const result = toJsDate("2024-01-15T10:00:00.000Z");
        expect(result).toBeInstanceOf(Date);
        expect(result?.toISOString()).toBe("2024-01-15T10:00:00.000Z");
    });

    it("parses an epoch number", () => {
        const epoch = 1_700_000_000_000;
        const result = toJsDate(epoch);
        expect(result).toBeInstanceOf(Date);
        expect(result?.getTime()).toBe(epoch);
    });

    it("handles a Firestore-Timestamp-like object via toDate()", () => {
        const expected = new Date("2023-05-01T00:00:00.000Z");
        const stamp = { toDate: () => expected };
        expect(toJsDate(stamp)).toBe(expected);
    });

    it("handles a { seconds } object", () => {
        const seconds = 1_700_000_000;
        const result = toJsDate({ seconds });
        expect(result).toBeInstanceOf(Date);
        expect(result?.getTime()).toBe(seconds * 1000);
    });

    it("returns null for null", () => {
        expect(toJsDate(null)).toBeNull();
    });

    it("returns null for undefined", () => {
        expect(toJsDate(undefined)).toBeNull();
    });

    it("returns null for an empty string", () => {
        expect(toJsDate("")).toBeNull();
    });

    it("returns null for a garbage string", () => {
        expect(toJsDate("this is not a date")).toBeNull();
    });
});

describe("removeUndefined", () => {
    it("strips top-level undefined keys", () => {
        const result = removeUndefined({ a: 1, b: undefined, c: "x" });
        expect(result).toEqual({ a: 1, c: "x" });
        expect("b" in result).toBe(false);
    });

    it("keeps falsy-but-defined values (0, '', false, null)", () => {
        const input = { zero: 0, empty: "", flag: false, nada: null };
        expect(removeUndefined(input)).toEqual(input);
    });

    it("recurses into nested plain objects", () => {
        const result = removeUndefined({
            nested: { keep: 1, drop: undefined },
        });
        expect(result).toEqual({ nested: { keep: 1 } });
    });

    it("drops nested objects that become empty after cleaning", () => {
        const result = removeUndefined({
            keep: 1,
            empty: { gone: undefined },
        });
        expect(result).toEqual({ keep: 1 });
        expect("empty" in result).toBe(false);
    });

    it("leaves arrays intact (does not recurse into them)", () => {
        const arr = [1, undefined, { x: undefined }];
        const result = removeUndefined({ list: arr });
        expect(result).toEqual({ list: arr });
        expect(result.list).toBe(arr);
    });

    it("returns an empty object when all keys are undefined", () => {
        expect(removeUndefined({ a: undefined, b: undefined })).toEqual({});
    });
});
