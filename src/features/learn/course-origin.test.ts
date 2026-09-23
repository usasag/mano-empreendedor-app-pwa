import { describe, it, expect } from "vitest";
import type { Course } from "@/types/course";
import { CDU_ADMIN_EMAIL, CDU_ADMIN_UID } from "@/lib/constants";
import { isCasaDaUniaoCourse, isCommunityCourse } from "./course-origin";

const course = (over: Partial<Course> & { owner?: Partial<Course["owner"]> }): Course =>
    ({
        id: "c1",
        instructorId: "member-1",
        owner: { uid: "member-1", displayName: "Maria", email: "maria@exemplo.com" },
        title: "Curso",
        categories: [],
        ...over,
    } as unknown as Course);

describe("isCasaDaUniaoCourse", () => {
    it("recognises the institutional account by uid", () => {
        expect(isCasaDaUniaoCourse(course({ owner: { uid: CDU_ADMIN_UID } as never }))).toBe(true);
    });

    it("recognises it by e-mail when the uid differs", () => {
        expect(
            isCasaDaUniaoCourse(course({ owner: { uid: "other", email: CDU_ADMIN_EMAIL } as never }))
        ).toBe(true);
    });

    it("recognises an institutional course by its category alone", () => {
        // Only the Casa da União is offered these categories, so a course
        // carrying one is institutional even if it was seeded under some other
        // administrator account.
        expect(isCasaDaUniaoCourse(course({ categories: ["Empreendedorismo e Inovação"] }))).toBe(true);
        expect(isCasaDaUniaoCourse(course({ categories: ["Empregabilidade e Profissionalização"] }))).toBe(true);
    });

    it("falls back to instructorId when there is no owner snapshot", () => {
        expect(
            isCasaDaUniaoCourse(course({ instructorId: CDU_ADMIN_UID, owner: undefined as never }))
        ).toBe(true);
    });
});

describe("isCommunityCourse", () => {
    it("claims a member's course, whatever its category", () => {
        // The whole point: these categories match neither track's keywords, so
        // before the Comunidade tab they appeared on no screen at all.
        for (const category of ["Artesanato", "Culinária", "Saúde e Bem-estar", "Comunicação"]) {
            expect(isCommunityCourse(course({ categories: [category] }))).toBe(true);
        }
    });

    it("claims a member's course with no categories at all", () => {
        expect(isCommunityCourse(course({ categories: undefined }))).toBe(true);
    });

    it("does not claim an institutional course", () => {
        expect(isCommunityCourse(course({ owner: { uid: CDU_ADMIN_UID } as never }))).toBe(false);
    });
});
