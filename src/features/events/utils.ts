import type { Event } from "@/types/event";

/**
 * Event timing helpers, shared by the server action that blocks registrations
 * and by the UI that stops offering them.
 *
 * Deliberately NOT in services.ts: that file carries "use server", where only
 * async functions may be exported — a plain helper there breaks the build.
 */

/**
 * Brazil (Brasília) offset, fixed since DST was abolished in 2019.
 *
 * Without an explicit offset, `new Date("2026-04-02T20:00")` is read as local
 * time, which is UTC on the Worker and UTC-3 in the browser. The server would
 * then consider an event closed three hours before the visitor's screen did.
 */
const BRAZIL_OFFSET = "-03:00";

/** When the event begins. Null when the stored date is unusable. */
export function eventStartsAt(event: Pick<Event, "date" | "time">): Date | null {
    if (!event.date) return null;
    const day = String(event.date).slice(0, 10);
    const time = /^\d{2}:\d{2}/.test(event.time || "") ? String(event.time).slice(0, 5) : "23:59";
    const parsed = new Date(`${day}T${time}:00${BRAZIL_OFFSET}`);
    return Number.isNaN(parsed.getTime()) ? null : parsed;
}

/**
 * Whether the event already started. An event with an unreadable date is
 * treated as still open — better to let someone sign up than to lock them out
 * of a real event because of a bad record.
 */
export function hasEventPassed(
    event: Pick<Event, "date" | "time">,
    now: Date = new Date()
): boolean {
    const start = eventStartsAt(event);
    if (!start) return false;
    return start.getTime() < now.getTime();
}
