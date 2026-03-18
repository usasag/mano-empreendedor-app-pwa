"use client";

import { usePageTracking, usePresenceTracking } from "@/lib/analytics/hooks";

export function AnalyticsBootstrap() {
    usePageTracking();
    usePresenceTracking();
    return null;
}
