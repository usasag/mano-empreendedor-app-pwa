"use client";

import { usePageTracking } from "@/lib/analytics/hooks";

export function AnalyticsBootstrap() {
    usePageTracking();
    return null;
}
