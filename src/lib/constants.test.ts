import { describe, it, expect } from "vitest";
import {
    NUCLEOS_POR_REGIAO,
    REGIONS,
    USER_REGION_OPTIONS,
    getUserSelectableNucleosByRegion,
    regionHasNucleos,
} from "./constants";

describe("Sede Geral as a região", () => {
    it("is the first região offered when someone registers", () => {
        // Members should not scroll past nineteen numbered regiões to find it.
        expect(USER_REGION_OPTIONS[0]).toBe("Sede Geral");
    });

    it("asks for no núcleo, because its members have none", () => {
        // This is what makes the three registration screens drop the field.
        expect(regionHasNucleos("Sede Geral")).toBe(false);
        expect(getUserSelectableNucleosByRegion("Sede Geral")).toEqual([]);
    });

    it("is no longer also a núcleo of the 2ª Região", () => {
        // It was one until this change. Leaving it in both places would let the
        // same person be recorded two different ways.
        for (const [regiao, nucleos] of Object.entries(NUCLEOS_POR_REGIAO)) {
            expect(nucleos, `${regiao} ainda lista Sede Geral como núcleo`).not.toContain("Sede Geral");
        }
    });
});

describe("regionHasNucleos", () => {
    it("is true for every numbered região", () => {
        const numbered = REGIONS.filter((r) => /^\d+ª Região$/.test(r));
        expect(numbered.length).toBeGreaterThan(0);
        for (const regiao of numbered) {
            expect(regionHasNucleos(regiao), `${regiao} ficou sem núcleos`).toBe(true);
        }
    });

    it("is false when nothing is selected yet", () => {
        expect(regionHasNucleos("")).toBe(false);
    });

    it("judges by what a member can actually pick, not by the raw list", () => {
        // Global holds exactly one núcleo — "Casa da União" — and members are
        // never offered it. A predicate reading the raw array would say Global
        // has núcleos and leave an empty picker on screen.
        expect(NUCLEOS_POR_REGIAO["Global"]).toContain("Casa da União");
        expect(NUCLEOS_POR_REGIAO["Global"].length).toBeGreaterThan(0);
        expect(getUserSelectableNucleosByRegion("Global")).toEqual([]);
        expect(regionHasNucleos("Global")).toBe(false);
    });

    it("hides the field for any região with nothing to pick, not just this one", () => {
        const withoutNucleos = REGIONS.filter((r) => !regionHasNucleos(r));
        expect(withoutNucleos).toContain("Sede Geral");
        // Every one of them must be safe to render: no picker, no crash.
        for (const regiao of withoutNucleos) {
            expect(getUserSelectableNucleosByRegion(regiao)).toEqual([]);
        }
    });
});

describe("REGIONS", () => {
    it("has an entry in NUCLEOS_POR_REGIAO for everything it offers", () => {
        // Read through a widened type on purpose: with the Record type intact
        // tsc already rejects a missing key, and a test that cannot fail is
        // not evidence. This one still fails if the typing is ever loosened.
        const table = NUCLEOS_POR_REGIAO as Record<string, string[] | undefined>;
        for (const regiao of REGIONS) {
            expect(table[regiao], `sem chave para ${regiao}`).toBeDefined();
        }
    });
});
