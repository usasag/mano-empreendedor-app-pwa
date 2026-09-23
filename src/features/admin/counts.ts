"use server";

/**
 * Totals for the admin panel's navigation badges.
 *
 * The badges used to show `someArray.length` — the length of whatever the page
 * had loaded so far. Users load twenty at a time, so the badge read 20, then 40,
 * then 60 as the administrator pressed "ver mais": a number that described the
 * scroll position rather than the community. The other tabs were capped at 100
 * or 300 and silently stopped counting there.
 *
 * These come from the database instead, so a badge means what it says.
 */
import { mongoDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth/server";

export interface AdminCollectionCounts {
    stores: number;
    storesPendingRegistration: number;
    storesPendingReview: number;
    courses: number;
    coursesPendingRegistration: number;
    coursesPendingReview: number;
    products: number;
    tickets: number;
    ticketsOpen: number;
    events: number;
    resources: number;
    tutorials: number;
    platforms: number;
    mentorshipRequests: number;
    mentorshipRequestsPending: number;
    users: number;
}

/** Every count the panel shows, in one round trip rather than fourteen. */
export async function getAdminCollectionCounts(): Promise<AdminCollectionCounts> {
    await requireAdmin();

    const count = (collection: string, filter: object = {}) =>
        mongoDb.collection(collection).count(filter);

    const [
        stores,
        storesPendingRegistration,
        storesPendingReview,
        courses,
        coursesPendingRegistration,
        coursesPendingReview,
        products,
        tickets,
        ticketsOpen,
        events,
        resources,
        tutorials,
        platforms,
        mentorshipRequests,
        mentorshipRequestsPending,
        users,
    ] = await Promise.all([
        count("stores"),
        count("stores", { status: "pending_registration" }),
        count("stores", { status: "pending_review" }),
        count("courses"),
        count("courses", { status: "pending_registration" }),
        count("courses", { status: "pending_review" }),
        count("products"),
        count("support_tickets"),
        count("support_tickets", { status: { $in: ["aberto", "em_analise"] } }),
        count("events"),
        count("resources"),
        count("tutorials"),
        count("platforms"),
        count("mentorship_requests"),
        count("mentorship_requests", { status: "pending" }),
        count("users"),
    ]);

    return {
        stores,
        storesPendingRegistration,
        storesPendingReview,
        courses,
        coursesPendingRegistration,
        coursesPendingReview,
        products,
        tickets,
        ticketsOpen,
        events,
        resources,
        tutorials,
        platforms,
        mentorshipRequests,
        mentorshipRequestsPending,
        users,
    };
}
