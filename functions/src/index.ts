import * as admin from "firebase-admin";

admin.initializeApp();

// Store triggers
export { onStoreWrite } from "./triggers/stores";
export { onProductWrite } from "./triggers/products";

// Course triggers
export { onCourseWrite } from "./triggers/courses";
export { onEnrollmentCreated, onEnrollmentUpdated } from "./triggers/enrollments";

// Mentorship triggers
export { onMentorshipRequestCreated, onMentorshipRequestUpdated } from "./triggers/mentorship";

// Ticket triggers
export { onTicketCreated, onTicketUpdated, onTicketMessageCreated } from "./triggers/tickets";

// Event triggers
export { onEventCreated } from "./triggers/events";

// Resource triggers
export { onResourceCreated } from "./triggers/resources";

// User triggers
export { onUserUpdated } from "./triggers/users";

// Review triggers
export { onReviewCreated } from "./triggers/reviews";
