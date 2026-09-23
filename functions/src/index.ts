/**
 * No Cloud Functions remain.
 *
 * Every function here was a Firestore trigger that fanned out notifications.
 * All domain data now lives in MongoDB and nothing writes to Firestore any
 * more, so these triggers could never fire. Notifications are dispatched from
 * the Next.js write path instead — see src/features/notifications/dispatch.ts
 * (in-app + FCM push over the HTTP v1 REST API + Resend email).
 *
 * The file is kept, rather than deleting the codebase, so that
 * `firebase deploy --only functions` can still see that every function was
 * removed and delete the ones still deployed.
 */

export {};
