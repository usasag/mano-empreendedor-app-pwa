/**
 * Choosing the number a navigation badge shows.
 *
 * Separate from `counts.ts` because that module is `"use server"` — every
 * export there is a callable endpoint and must be async. This is the pure
 * decision, and it is the exact place the original bug lived: the badge used
 * to be `someArray.length`, so it read 20, then 40, then 60 as the
 * administrator pressed "ver mais".
 */

/**
 * The database total, or nothing.
 *
 * Deliberately NOT falling back to how many rows are loaded. That fallback is
 * what the bug looked like, and a badge that quietly goes back to counting the
 * scroll position after one failed request is worse than a badge that is
 * briefly absent — the nav hides a badge whose count is undefined.
 */
export function pickCount(total: number | null | undefined): number | undefined {
    return typeof total === "number" ? total : undefined;
}

/**
 * A "needs attention" number. Unlike the totals, a locally derived value is an
 * honest floor here — it counts things the administrator can actually see and
 * act on — so it stands in until the real total arrives.
 */
export function pickPending(total: number | null | undefined, derived: number): number {
    return typeof total === "number" ? total : derived;
}
