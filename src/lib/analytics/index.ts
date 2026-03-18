import { getAnalytics, isSupported, logEvent } from "firebase/analytics";
import app from "@/lib/firebase";
import { createLogger } from "@/lib/logger";
import type { AnalyticsEventName, AnalyticsEventParams } from "@/lib/analytics/events";

const logger = createLogger("analytics");

let analyticsInstance: ReturnType<typeof getAnalytics> | null = null;
let initialized = false;

async function ensureAnalytics() {
    if (initialized) return analyticsInstance;
    initialized = true;

    if (typeof window === "undefined") {
        return null;
    }

    try {
        const supported = await isSupported();
        if (!supported) {
            logger.warn("Firebase Analytics is not supported in this environment");
            return null;
        }
        analyticsInstance = getAnalytics(app);
        return analyticsInstance;
    } catch (error) {
        logger.error("Failed to initialize Firebase Analytics", error);
        return null;
    }
}

export async function trackEvent(
    eventName: AnalyticsEventName,
    params: AnalyticsEventParams = {}
): Promise<void> {
    const analytics = await ensureAnalytics();
    if (!analytics) return;

    try {
        logEvent(analytics, eventName as string, params);
    } catch (error) {
        logger.error("Failed to track analytics event", { eventName, params, error });
    }
}
