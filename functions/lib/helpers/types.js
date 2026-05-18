"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.createDefaultPreferences = createDefaultPreferences;
const ALL_TYPES = [
    "store_approved", "store_rejected",
    "product_approved", "product_rejected",
    "course_approved", "course_rejected",
    "enrollment_created", "enrollment_approved", "enrollment_rejected",
    "mentorship_request_received", "mentorship_request_accepted", "mentorship_request_rejected",
    "ticket_created", "ticket_message", "ticket_status_changed",
    "event_created", "resource_created", "role_changed", "new_review",
];
function createDefaultPreferences() {
    return {
        email: Object.fromEntries(ALL_TYPES.map((t) => [t, true])),
        push: Object.fromEntries(ALL_TYPES.map((t) => [t, true])),
    };
}
