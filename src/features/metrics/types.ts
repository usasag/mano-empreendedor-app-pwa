export interface MetricTrend {
    value: number;
    previousValue: number;
    percentage: number;
}

export interface DashboardMetricCard {
    id: string;
    label: string;
    value: string;
    trend: MetricTrend;
    hint?: string;
}

export interface FunnelStepMetric {
    id: string;
    label: string;
    count: number;
    conversionFromPrevious: number;
}

export interface MarketingSourceMetric {
    source: string;
    count: number;
}

export interface SegmentMetric {
    segment: string;
    count: number;
    value?: number;
}

export interface TimeSeriesPoint {
    date: string;
    value: number;
}

export interface TopItemMetric {
    id: string;
    name: string;
    region?: string;
    category?: string;
    purchases: number;
    views: number;
    value: number;
}

export interface MetricsFilters {
    periodDays: 7 | 30 | 90;
    region?: string;
    category?: string;
}

export interface AuditLogFilters {
    periodDays: 7 | 30 | 90;
    action?: string;
    entityType?: string;
    region?: string;
    search?: string;
}

export interface AuditLogRow {
    id: string;
    timestamp: Date | null;
    action: string;
    entityType: string;
    entityId: string;
    entityName?: string;
    userId?: string;
    userName?: string;
    region?: string;
    metadata?: Record<string, unknown>;
}

export interface AuditLogsResult {
    rows: AuditLogRow[];
    total: number;
    hasMore: boolean;
    nextCursor?: AuditLogsCursor;
}

export interface AuditLogsCursor {
    timestampMs: number;
    id: string;
}

export interface AdminDashboardMetrics {
    cards: DashboardMetricCard[];
    salesBySegment: SegmentMetric[];
    coursesBySegment: SegmentMetric[];
    resourcesBySegment: SegmentMetric[];
    topRegionItems: TopItemMetric[];
    salesTimeline: TimeSeriesPoint[];
    topPurchasedItems: TopItemMetric[];
    trendingItems: TopItemMetric[];
    activeUsersNow: number;
    funnel: FunnelStepMetric[];
    acquisitionSources: MarketingSourceMetric[];
    degradedSections?: string[];
}
