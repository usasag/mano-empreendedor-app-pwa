/**
 * Who published a course: the Casa da União, or a member of the community.
 *
 * The catalogue has two origins by design. The Casa da União account picks its
 * categories from `CDU_COURSE_CATEGORIES` — the two institutional tracks — and
 * everyone else picks from `COURSE_CATEGORIES` (Artesanato, Culinária,
 * Tecnologia…). See `availableCourseCategories` in the instructor screen.
 *
 * The learn page used to show only the two tracks, each matched by keyword, so
 * a member's course on Culinária or Artesanato matched neither and was visible
 * nowhere — people were publishing courses they could not find. The
 * "Comunidade" tab exists to give those courses a home.
 */
import type { Course } from "@/types/course";
import { CDU_COURSE_CATEGORIES, isCasaDaUniaoUser } from "@/lib/constants";

/**
 * Two independent signals, because either one alone can be missing: an older
 * course may have been seeded under a different administrator account, and a
 * course may carry no categories at all. Only the Casa da União is ever
 * offered the institutional categories, so their presence is proof of origin.
 */
export function isCasaDaUniaoCourse(course: Course): boolean {
    if (isCasaDaUniaoUser(course.owner?.uid || course.instructorId, course.owner?.email)) {
        return true;
    }
    return (course.categories || []).some((category) => CDU_COURSE_CATEGORIES.includes(category));
}

/** Published by a member rather than by the Casa da União. */
export function isCommunityCourse(course: Course): boolean {
    return !isCasaDaUniaoCourse(course);
}
