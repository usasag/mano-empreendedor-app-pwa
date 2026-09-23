/**
 * Which tab of the course catalogue a course belongs to.
 *
 * Two of the tabs are the Casa da União's tracks. They were matched purely by
 * keyword, which is why this now lives next to `course-origin.ts`: a keyword
 * whitelist silently decides what the whole community can see, and anything it
 * fails to recognise appears on no screen.
 */
import type { Course } from "@/types/course";
import { isCommunityCourse } from "./course-origin";

export type LearnTrack = "empregabilidade" | "empreendedorismo";

/** The tracks plus "comunidade", which is matched by author rather than topic. */
export type LearnTab = LearnTrack | "comunidade";

export const LEARN_TABS: LearnTab[] = ["empreendedorismo", "empregabilidade", "comunidade"];

/**
 * The institutional category that defines each track.
 *
 * Stated outright because the tracks used to match their own courses only by
 * coincidence — both category names happen to contain a keyword. Renaming
 * either constant would have emptied the Casa da União's entire catalogue with
 * nothing to catch it; `course-tracks.test.ts` now asserts these stay in
 * `CDU_COURSE_CATEGORIES`.
 */
export const TRACK_CATEGORY: Record<LearnTrack, string> = {
    empreendedorismo: "Empreendedorismo e Inovação",
    empregabilidade: "Empregabilidade e Profissionalização",
};

const TRACK_KEYWORDS: Record<LearnTrack, string[]> = {
    empregabilidade: [
        "empregabilidade",
        "profissionalizacao",
        "carreira",
        "curriculo",
        "entrevista",
        "trabalho",
        "profissional",
        "habilidades",
        "formacao",
        "capacitacao",
    ],
    empreendedorismo: [
        "empreendedorismo",
        "inovacao",
        "marketing",
        "vendas",
        "gestao",
        "financas",
        "negocios",
        "startup",
        "negocio",
    ],
};

/** Accent- and case-insensitive, so "Inovação" matches "inovacao". */
function normalizeText(input: string): string {
    return input
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

export function courseMatchesTrack(course: Course, track: LearnTrack): boolean {
    // The category is the definitive answer when the course carries one.
    if ((course.categories || []).includes(TRACK_CATEGORY[track])) return true;

    const text = normalizeText(
        [course.title, course.description || "", ...(course.categories || []), ...(course.tags || [])]
            .join(" ")
            .trim()
    );
    return TRACK_KEYWORDS[track].some((keyword) => text.includes(normalizeText(keyword)));
}

/** Whether a course shows under the given tab. */
export function courseBelongsToTab(course: Course, tab: LearnTab): boolean {
    return tab === "comunidade" ? isCommunityCourse(course) : courseMatchesTrack(course, tab);
}

/**
 * Whether any tab at all would show this course. A `false` here means a course
 * that is approved, has lessons, and is reachable by nobody browsing the
 * catalogue — the exact failure this whole area exists to prevent.
 */
export function courseIsReachable(course: Course): boolean {
    return LEARN_TABS.some((tab) => courseBelongsToTab(course, tab));
}
