import { describe, it, expect } from "vitest";
import type { Course } from "@/types/course";
import { CDU_ADMIN_UID, CDU_COURSE_CATEGORIES, COURSE_CATEGORIES } from "@/lib/constants";
import {
    LEARN_TABS,
    TRACK_CATEGORY,
    courseBelongsToTab,
    courseIsReachable,
    courseMatchesTrack,
} from "./course-tracks";

const course = (over: Record<string, unknown>): Course =>
    ({
        id: "c1",
        instructorId: "member-1",
        owner: { uid: "member-1", displayName: "Maria", email: "maria@exemplo.com" },
        title: "Curso",
        description: "",
        categories: [],
        tags: [],
        ...over,
    } as unknown as Course);

const cdu = (over: Record<string, unknown>) =>
    course({
        instructorId: CDU_ADMIN_UID,
        owner: { uid: CDU_ADMIN_UID, displayName: "Casa da União", email: "ti@x" },
        ...over,
    });

describe("TRACK_CATEGORY", () => {
    it("names categories that really exist in the institutional list", () => {
        // Guards the coupling: rename a category constant without updating this
        // map and the Casa da União's catalogue would quietly empty out.
        for (const category of Object.values(TRACK_CATEGORY)) {
            expect(CDU_COURSE_CATEGORIES).toContain(category);
        }
        expect(new Set(Object.values(TRACK_CATEGORY)).size).toBe(2);
    });
});

describe("courseMatchesTrack", () => {
    it("matches on the institutional category alone, with no helpful words", () => {
        const c = cdu({ title: "Turma 3", description: "", categories: [TRACK_CATEGORY.empregabilidade] });
        expect(courseMatchesTrack(c, "empregabilidade")).toBe(true);
        expect(courseMatchesTrack(c, "empreendedorismo")).toBe(false);
    });

    it("still matches on keywords, accents and case aside", () => {
        expect(courseMatchesTrack(course({ title: "Gestão de Vendas" }), "empreendedorismo")).toBe(true);
        expect(courseMatchesTrack(course({ title: "Montando seu currículo" }), "empregabilidade")).toBe(true);
    });

    it("does not match a member's craft course", () => {
        const c = course({ title: "Crochê para iniciantes", categories: ["Artesanato"] });
        expect(courseMatchesTrack(c, "empreendedorismo")).toBe(false);
        expect(courseMatchesTrack(c, "empregabilidade")).toBe(false);
    });
});

describe("courseIsReachable", () => {
    it("finds a tab for every course the app can create", () => {
        // A member must pick at least one category, and only the Casa da União
        // is offered the institutional ones — so this covers the whole space.
        for (const category of COURSE_CATEGORIES) {
            const c = course({ title: "Curso de teste", description: "", categories: [category] });
            expect(courseIsReachable(c)).toBe(true);
        }
        for (const category of CDU_COURSE_CATEGORIES) {
            expect(courseIsReachable(cdu({ title: "Turma", categories: [category] }))).toBe(true);
        }
    });

    it("puts a member's craft course in Comunidade and nowhere else", () => {
        const c = course({ title: "Crochê para iniciantes", categories: ["Artesanato"] });
        expect(LEARN_TABS.filter((tab) => courseBelongsToTab(c, tab))).toEqual(["comunidade"]);
    });

    it("shows a member's marketing course in its track as well as in Comunidade", () => {
        const c = course({ title: "Marketing para artesãos", categories: ["Marketing"] });
        expect(LEARN_TABS.filter((tab) => courseBelongsToTab(c, tab)))
            .toEqual(["empreendedorismo", "comunidade"]);
    });

    it("leaves an institutional course with no category and no keyword unreachable", () => {
        // Documented rather than fixed: no flow in the app produces this, since
        // a category is required at registration. It would take a legacy or
        // imported record — and if one exists, it is invisible.
        expect(courseIsReachable(cdu({ title: "Introdução ao Excel", categories: [] }))).toBe(false);
    });
});
