import { createLogger } from "@/lib/logger";
import { trackEvent } from "@/lib/analytics";
import type { AnalyticsEventParams, AppPageCategory, UTMSource } from "@/lib/analytics/events";
import type { UDVRegion, UserRole } from "@/types";

const log = createLogger("analytics.tracker");

interface ActorContext {
    userId?: string;
    userEmail?: string;
    userRole?: UserRole;
    region?: UDVRegion;
}

function hasActorIdentity(actor?: ActorContext): boolean {
    return Boolean(actor?.userId);
}

function withActor(params: AnalyticsEventParams, actor?: ActorContext): AnalyticsEventParams {
    return {
        ...params,
        userId: actor?.userId,
        userRole: actor?.userRole,
        region: actor?.region,
    };
}

async function trackAndAudit(options: {
    eventName: Parameters<typeof trackEvent>[0];
    eventParams?: AnalyticsEventParams;
    actor?: ActorContext;
    audit?: {
        action: Parameters<ReturnType<typeof createLogger>["audit"]>[0]["action"];
        entityType: Parameters<ReturnType<typeof createLogger>["audit"]>[0]["entityType"];
        entityId: string;
        entityName?: string;
        metadata?: Record<string, unknown>;
    };
}) {
    const logger = createLogger("analytics.event");

    try {
        await trackEvent(options.eventName, withActor(options.eventParams || {}, options.actor));
    } catch (error) {
        log.warn("Failed to track analytics event", {
            eventName: options.eventName,
            error,
        });
    }

    if (!options.audit || !hasActorIdentity(options.actor)) return;

    try {
        await logger.audit({
            ...options.audit,
            metadata: options.audit.metadata,
            context: {
                userId: options.actor?.userId,
                userEmail: options.actor?.userEmail,
                userRole: options.actor?.userRole,
                region: options.actor?.region,
            },
        });
    } catch (error) {
        log.warn("Failed to write audit log", {
            action: options.audit.action,
            entityType: options.audit.entityType,
            entityId: options.audit.entityId,
            error,
        });
    }
}

export const analyticsTracker = {
    pageView(pathname: string, actor?: ActorContext) {
        return trackEvent("page_view", withActor({ pathname }, actor));
    },

    pageCategoryView(pathname: string, category: AppPageCategory, actor?: ActorContext) {
        return trackEvent("page_view", withActor({ pathname, category }, actor));
    },

    async marketingAttribution(pathname: string, source: UTMSource, medium?: string, campaign?: string, actor?: ActorContext) {
        await trackEvent("page_view", withActor({ pathname, source, medium, campaign }, actor));

        if (!hasActorIdentity(actor)) {
            return;
        }

        const logger = createLogger("analytics.marketing");
        await logger.audit({
            action: "MARKETING_ATTRIBUTION_CAPTURED",
            entityType: "session",
            entityId: actor?.userId || "anonymous",
            metadata: {
                pathname,
                source,
                medium,
                campaign,
            },
            context: {
                userId: actor?.userId,
                userEmail: actor?.userEmail,
                userRole: actor?.userRole,
                region: actor?.region,
            },
        });
    },

    userSignup(actor: ActorContext) {
        return trackAndAudit({
            eventName: "user_signup",
            actor,
            audit: {
                action: "USER_REGISTERED",
                entityType: "user",
                entityId: actor.userId || "unknown",
                entityName: actor.userEmail,
            },
        });
    },

    userLogin(actor: ActorContext, method: "email" | "google") {
        return trackAndAudit({
            eventName: "user_login",
            eventParams: { method },
            actor,
            audit: {
                action: "USER_LOGIN",
                entityType: "user",
                entityId: actor.userId || "unknown",
                entityName: actor.userEmail,
                metadata: { method },
            },
        });
    },

    userLogout(actor: ActorContext) {
        return trackAndAudit({
            eventName: "user_logout",
            actor,
            audit: {
                action: "USER_LOGOUT",
                entityType: "user",
                entityId: actor.userId || "unknown",
                entityName: actor.userEmail,
            },
        });
    },

    profileCompleted(actor: ActorContext) {
        return trackAndAudit({
            eventName: "profile_completed",
            actor,
            audit: {
                action: "USER_PROFILE_COMPLETED",
                entityType: "user",
                entityId: actor.userId || "unknown",
                entityName: actor.userEmail,
            },
        });
    },

    storeCreated(storeId: string, storeName: string, categories: string[], actor: ActorContext) {
        return trackAndAudit({
            eventName: "store_created",
            eventParams: { storeId, categoryCount: categories.length },
            actor,
            audit: {
                action: "STORE_CREATED",
                entityType: "store",
                entityId: storeId,
                entityName: storeName,
                metadata: { categories },
            },
        });
    },

    storeSubmitted(storeId: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "store_submitted",
            eventParams: { storeId },
            actor,
            audit: {
                action: "STORE_SUBMITTED",
                entityType: "store",
                entityId: storeId,
            },
        });
    },

    storeStatusUpdated(storeId: string, status: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "store_status_updated",
            eventParams: { storeId, status },
            actor,
            audit: {
                action: "STORE_STATUS_UPDATED",
                entityType: "store",
                entityId: storeId,
                metadata: { status },
            },
        });
    },

    productViewed(productId: string, storeId: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "product_view",
            eventParams: { productId, storeId },
            actor,
            audit: {
                action: "PRODUCT_VIEWED",
                entityType: "product",
                entityId: productId,
                metadata: { storeId },
            },
        });
    },

    productCreated(productId: string, storeId: string, title: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "product_created",
            eventParams: { productId, storeId },
            actor,
            audit: {
                action: "PRODUCT_CREATED",
                entityType: "product",
                entityId: productId,
                entityName: title,
                metadata: { storeId },
            },
        });
    },

    purchaseIntent(
        storeId: string,
        totalValue: number,
        itemCount: number,
        actor?: ActorContext,
        storeName?: string,
        metadata?: Record<string, unknown>
    ) {
        return trackAndAudit({
            eventName: "purchase_intent",
            eventParams: { storeId, totalValue, itemCount },
            actor,
            audit: {
                action: "PURCHASE_INTENT",
                entityType: "store",
                entityId: storeId,
                entityName: storeName,
                metadata: { totalValue, itemCount, ...metadata },
            },
        });
    },

    courseCreated(courseId: string, title: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "course_created",
            eventParams: { courseId },
            actor,
            audit: {
                action: "COURSE_CREATED",
                entityType: "course",
                entityId: courseId,
                entityName: title,
            },
        });
    },

    courseSubmitted(courseId: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "course_submitted",
            eventParams: { courseId },
            actor,
            audit: {
                action: "COURSE_SUBMITTED",
                entityType: "course",
                entityId: courseId,
            },
        });
    },

    courseStatusUpdated(courseId: string, status: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "course_status_updated",
            eventParams: { courseId, status },
            actor,
            audit: {
                action: "COURSE_STATUS_UPDATED",
                entityType: "course",
                entityId: courseId,
                metadata: { status },
            },
        });
    },

    courseEnrolled(courseId: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "course_enrolled",
            eventParams: { courseId },
            actor,
            audit: {
                action: "COURSE_ENROLLED",
                entityType: "enrollment",
                entityId: `${actor?.userId || "user"}_${courseId}`,
                metadata: { courseId },
            },
        });
    },

    lessonCompleted(courseId: string, lessonId: string, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "lesson_completed",
            eventParams: { courseId, lessonId },
            actor,
            audit: {
                action: "LESSON_COMPLETED",
                entityType: "lesson",
                entityId: lessonId,
                metadata: { courseId },
            },
        });
    },

    heartbeat(pathname: string, actor?: ActorContext) {
        trackEvent("heartbeat", withActor({ pathname }, actor)).catch((error) => {
            log.error("Failed to track heartbeat", error);
        });
    },

    appError(message: string, details?: Record<string, unknown>, actor?: ActorContext) {
        return trackAndAudit({
            eventName: "app_error",
            eventParams: { message },
            actor,
            audit: {
                action: "ERROR",
                entityType: "system",
                entityId: "app",
                metadata: {
                    message,
                    ...details,
                },
            },
        });
    },

    performanceTiming(metric: string, valueMs: number, pathname: string, actor?: ActorContext) {
        return trackEvent("performance_timing", withActor({ metric, valueMs, pathname }, actor));
    },
};
