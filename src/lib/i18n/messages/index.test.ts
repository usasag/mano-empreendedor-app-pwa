import { afterEach, describe, expect, it, vi } from "vitest";
import {
    getMessage,
    interpolateMessage,
    messages,
    normalizeLocale,
} from "./index";

afterEach(() => {
    vi.restoreAllMocks();
});

describe("getMessage", () => {
    it("resolves a real top-level key", () => {
        expect(getMessage("pt-BR", "common.appName")).toBe("Rede Pró-Família");
    });

    it("resolves a deeply nested key", () => {
        expect(getMessage("pt-BR", "metrics.auditLogs.searchPlaceholder")).toBe("Buscar");
    });

    it("resolves a nested key for en-US", () => {
        expect(getMessage("en-US", "common.appName")).toBe("Rede Pró-Família");
    });

    it("returns the raw key string for a missing key and warns in dev", () => {
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        const missing = "common.doesNotExist.reallyNope";
        expect(getMessage("pt-BR", missing)).toBe(missing);
        expect(warn).toHaveBeenCalled();
    });

    it("returns the raw key when the path bottoms out on a string early", () => {
        const key = "common.appName.extra";
        const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
        expect(getMessage("pt-BR", key)).toBe(key);
        expect(warn).toHaveBeenCalled();
    });
});

describe("interpolateMessage", () => {
    it("replaces a single placeholder", () => {
        expect(interpolateMessage("Hello {name}", { name: "Ana" })).toBe("Hello Ana");
    });

    it("replaces repeated occurrences of the same placeholder", () => {
        expect(interpolateMessage("{x} + {x}", { x: 2 })).toBe("2 + 2");
    });

    it("replaces multiple distinct placeholders", () => {
        expect(
            interpolateMessage("{a} and {b}", { a: "one", b: "two" }),
        ).toBe("one and two");
    });

    it("returns the template unchanged when no values are given", () => {
        expect(interpolateMessage("no {placeholder} touched")).toBe("no {placeholder} touched");
    });
});

describe("normalizeLocale", () => {
    it("passes through en-US", () => {
        expect(normalizeLocale("en-US")).toBe("en-US");
    });

    it("falls back to pt-BR for other strings", () => {
        expect(normalizeLocale("fr-FR")).toBe("pt-BR");
    });

    it("falls back to pt-BR for undefined", () => {
        expect(normalizeLocale(undefined)).toBe("pt-BR");
    });

    it("falls back to pt-BR for null", () => {
        expect(normalizeLocale(null)).toBe("pt-BR");
    });
});

describe("namespace registration", () => {
    const isNonEmptyObject = (v: unknown): boolean =>
        !!v && typeof v === "object" && Object.keys(v as object).length > 0;

    it.each(["pt-BR", "en-US"] as const)("%s contains a non-empty admin namespace", (locale) => {
        expect(isNonEmptyObject(messages[locale].admin)).toBe(true);
    });

    it.each(["pt-BR", "en-US"] as const)("%s contains a non-empty metrics namespace", (locale) => {
        expect(isNonEmptyObject(messages[locale].metrics)).toBe(true);
    });
});
