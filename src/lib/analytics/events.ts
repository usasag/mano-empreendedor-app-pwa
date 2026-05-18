export type AnalyticsEventName =
    | "page_view"
    | "user_signup"
    | "user_login"
    | "user_logout"
    | "profile_completed"
    | "store_created"
    | "store_submitted"
    | "store_status_updated"
    | "course_submitted"
    | "course_status_updated"
    | "product_created"
    | "product_updated"
    | "product_deleted"
    | "product_view"
    | "purchase_intent"
    | "course_created"
    | "course_enrolled"
    | "lesson_completed"
    | "event_created"
    | "event_registered"
    | "resource_created"
    | "resource_downloaded"
    | "heartbeat"
    | "app_error"
    | "performance_timing";

export type AppPageCategory =
    | "home"
    | "marketplace"
    | "learn"
    | "mentorship"
    | "events"
    | "resources"
    | "desapega"
    | "auth"
    | "profile"
    | "admin"
    | "other";

export type UTMSource = "google" | "instagram" | "facebook" | "whatsapp" | "email" | "direct" | "other";

export interface AnalyticsBaseContext {
    userId?: string;
    userRole?: string;
    region?: string;
}

export type AnalyticsEventParams = AnalyticsBaseContext & Record<string, string | number | boolean | undefined>;
