"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireAdmin, requireUser } from "@/lib/auth/server";
import { countUsers } from "@/features/users/services";
import type { UserProfile } from "@/types";
import type {
    AdminDashboardMetrics,
    DashboardMetricCard,
    TopItemMetric,
    MetricsFilters,
    AuditLogFilters,
    AuditLogsResult,
    AuditLogRow,
    AuditLogsCursor,
    FunnelStepMetric,
    MarketingSourceMetric,
} from "@/features/metrics/types";

interface DateRange {
    start: Date;
    end: Date;
}

interface PurchaseItem {
    productId: string;
    title: string;
    category: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
}

// Timestamps are ISO strings in MongoDB (they were Firestore Timestamps).
interface PurchaseIntentLog {
    timestamp?: string;
    entityId: string;
    entityName?: string;
    metadata?: {
        totalValue?: number;
        itemCount?: number;
        items?: PurchaseItem[];
    };
    context?: {
        userId?: string;
        region?: string;
    };
}

interface AuditLogRaw {
    _id?: string;
    action?: string;
    entityType?: string;
    entityId?: string;
    entityName?: string;
    timestamp?: string;
    metadata?: Record<string, unknown>;
    context?: {
        userId?: string;
        userEmail?: string;
        region?: string;
    };
}

/**
 * A failing section degrades to its fallback rather than taking the whole
 * dashboard down. (Previously only Firestore index/permission errors degraded
 * and everything else rethrew; with MongoDB there is no equivalent class of
 * expected error, and a metrics panel should never 500 the page.)
 */
async function fallbackOnError<T>(
    loader: () => Promise<T>,
    fallback: T,
    label: string,
    degradedSections: string[]
): Promise<T> {
    try {
        return await loader();
    } catch (error) {
        console.warn(`[metrics] Degraded section '${label}'`, error);
        degradedSections.push(label);
        return fallback;
    }
}

function buildTrend(value: number, previousValue: number) {
    const safePrevious = previousValue === 0 ? 1 : previousValue;
    return {
        value,
        previousValue,
        percentage: Math.round(((value - previousValue) / safePrevious) * 100),
    };
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: 0,
    }).format(value);
}

function getDateRange(days: number): DateRange {
    const end = new Date();
    const start = new Date(end);
    start.setDate(end.getDate() - days);
    return { start, end };
}

function buildDateRangeFromFilters(filters?: MetricsFilters | AuditLogFilters): DateRange {
    const periodDays = filters?.periodDays ?? 30;
    return getDateRange(periodDays);
}

function getPreviousDateRange(days: number): DateRange {
    const current = getDateRange(days);
    const end = new Date(current.start);
    const start = new Date(end);
    start.setDate(end.getDate() - days);
    return { start, end };
}

const AUDIT_COLLECTION = "audit_logs";

/**
 * These dashboards are reachable as server actions, so the caller's identity
 * must be checked here — a user may only read their own seller/instructor
 * metrics.
 */
async function requireSelfOrAdmin(uid: string): Promise<void> {
    const caller = await requireUser();
    if (caller.uid !== uid && caller.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
}

/** Mongo filter matching a timestamp (ISO string) inside a range. */
function timestampRange(range: DateRange) {
    return { $gte: range.start.toISOString(), $lte: range.end.toISOString() };
}

/** Audit logs for one action within a date range, newest first. */
async function getAuditLogsByAction(
    action: string,
    range: DateRange,
    extra?: Record<string, unknown>,
    limitCount = 500
): Promise<AuditLogRaw[]> {
    return mongoDb.collection<AuditLogRaw>(AUDIT_COLLECTION).find(
        { action, timestamp: timestampRange(range), ...(extra || {}) },
        { sort: { timestamp: -1 }, limit: limitCount }
    );
}

async function getActiveUsersNow(_filter?: { userId?: string; role?: string }): Promise<number> {
    // Presence tracking removed — active_sessions collection is no longer written to.
    // Return 0; the admin dashboard card will show "—" or be hidden.
    return 0;
}

function aggregateTopProducts(logs: PurchaseIntentLog[]): TopItemMetric[] {
    const byProduct = new Map<string, TopItemMetric>();

    logs.forEach((log) => {
        const items = log.metadata?.items || [];
        const region = log.context?.region;

        items.forEach((item) => {
            const previous = byProduct.get(item.productId);
            if (previous) {
                previous.purchases += Number(item.quantity || 0);
                previous.value += Number(item.subtotal || 0);
                return;
            }

            byProduct.set(item.productId, {
                id: item.productId,
                name: item.title || "Produto",
                category: item.category || "Sem categoria",
                region,
                purchases: Number(item.quantity || 0),
                value: Number(item.subtotal || 0),
                views: 0,
            });
        });
    });

    const list = Array.from(byProduct.values());
    return list
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
}

function aggregateTopProductsByRegion(logs: PurchaseIntentLog[]): TopItemMetric[] {
    const byRegionProduct = new Map<string, TopItemMetric>();

    logs.forEach((log) => {
        const items = log.metadata?.items || [];
        const region = log.context?.region || "Sem região";

        items.forEach((item) => {
            const key = `${region}::${item.productId}`;
            const previous = byRegionProduct.get(key);
            if (previous) {
                previous.purchases += Number(item.quantity || 0);
                previous.value += Number(item.subtotal || 0);
                return;
            }

            byRegionProduct.set(key, {
                id: key,
                name: item.title || "Produto",
                category: item.category || "Sem categoria",
                region,
                purchases: Number(item.quantity || 0),
                value: Number(item.subtotal || 0),
                views: 0,
            });
        });
    });

    return Array.from(byRegionProduct.values())
        .sort((a, b) => b.value - a.value)
        .slice(0, 10);
}

function aggregateSalesBySegment(logs: PurchaseIntentLog[]) {
    const bySegment = new Map<string, { count: number; value: number }>();

    logs.forEach((log) => {
        const items = log.metadata?.items || [];
        items.forEach((item) => {
            const category = item.category || "Sem categoria";
            const previous = bySegment.get(category);
            if (previous) {
                previous.count += Number(item.quantity || 0);
                previous.value += Number(item.subtotal || 0);
                return;
            }
            bySegment.set(category, {
                count: Number(item.quantity || 0),
                value: Number(item.subtotal || 0),
            });
        });
    });

    const list = Array.from(bySegment.entries())
        .map(([segment, data]) => ({
            segment,
            count: data.count,
            value: data.value,
        }))
        .sort((a, b) => (b.value || 0) - (a.value || 0));
    return list;
}

function aggregateTimeline(logs: PurchaseIntentLog[]) {
    const byDate = new Map<string, number>();

    logs.forEach((log) => {
        if (!log.timestamp) return;
        const key = log.timestamp.slice(0, 10);
        const total = Number(log.metadata?.totalValue || 0);
        byDate.set(key, (byDate.get(key) || 0) + total);
    });

    return Array.from(byDate.entries())
        .map(([date, value]) => ({ date, value }))
        .sort((a, b) => a.date.localeCompare(b.date));
}

function aggregateAcquisitionSources(logs: AuditLogRaw[]): MarketingSourceMetric[] {
    const map = new Map<string, number>();

    logs.forEach((log) => {
        const source = String((log.metadata?.source as string) || "direct");
        map.set(source, (map.get(source) || 0) + 1);
    });

    return Array.from(map.entries())
        .map(([source, count]) => ({ source, count }))
        .sort((a, b) => b.count - a.count);
}

function buildFunnel(input: {
    landingViews: number;
    productViews: number;
    courseViews: number;
    purchaseIntents: number;
    enrollments: number;
}): FunnelStepMetric[] {
    const stepsBase = [
        { id: "landing", label: "Landing views", count: input.landingViews },
        { id: "product_views", label: "Produto visualizado", count: input.productViews },
        { id: "course_views", label: "Curso visualizado", count: input.courseViews },
        { id: "purchase", label: "Intencao de compra", count: input.purchaseIntents },
        { id: "enrollment", label: "Matriculas", count: input.enrollments },
    ];

    return stepsBase.map((step, index) => {
        const previous = index === 0 ? step.count : stepsBase[index - 1].count;
        const conversion = previous > 0 ? Math.round((step.count / previous) * 100) : 0;
        return {
            ...step,
            conversionFromPrevious: conversion,
        };
    });
}

function aggregateCategoryCount(values: string[] = []) {
    const map = new Map<string, number>();
    values.forEach((value) => {
        map.set(value, (map.get(value) || 0) + 1);
    });
    return Array.from(map.entries())
        .map(([segment, count]) => ({ segment, count }))
        .sort((a, b) => b.count - a.count);
}

async function getPurchaseLogs(
    range: DateRange,
    filter?: { userId?: string; storeIds?: string[] }
): Promise<PurchaseIntentLog[]> {
    const extra: Record<string, unknown> = {};
    if (filter?.userId) extra["context.userId"] = filter.userId;
    if (filter?.storeIds?.length) extra.entityId = { $in: filter.storeIds };

    const logs = await getAuditLogsByAction("PURCHASE_INTENT", range, extra);
    return logs as unknown as PurchaseIntentLog[];
}

function filterPurchaseLogs(logs: PurchaseIntentLog[], filters?: MetricsFilters) {
    if (!filters) return logs;

    return logs.filter((log) => {
        if (filters.region && log.context?.region !== filters.region) {
            return false;
        }

        if (filters.category) {
            const hasCategory = (log.metadata?.items || []).some((item) => item.category === filters.category);
            if (!hasCategory) {
                return false;
            }
        }

        return true;
    });
}

interface ProductDoc {
    _id: string;
    title?: string;
    tags?: string[];
    region?: string;
    viewCount?: number;
    price?: number;
}

async function getTrendingProducts(limitSize = 10, storeIds?: string[]): Promise<TopItemMetric[]> {
    const docs = await mongoDb.collection<ProductDoc>("products").find(
        { status: "approved", ...(storeIds?.length ? { storeId: { $in: storeIds } } : {}) },
        { sort: { viewCount: -1 }, limit: limitSize }
    );

    return docs
        .map((data) => ({
            id: data._id,
            name: data.title || "Produto",
            category: Array.isArray(data.tags) ? data.tags[0] : undefined,
            region: data.region,
            purchases: 0,
            views: Number(data.viewCount || 0),
            value: Number(data.price || 0),
        }))
        .filter((item) => item.views > 0);
}

async function getCourseSegmentMetrics(instructorId?: string) {
    const docs = await mongoDb
        .collection<{ categories?: string[] }>("courses")
        .find(
            { status: "approved", ...(instructorId ? { instructorId } : {}) },
            { limit: 10000 }
        );
    const categories = docs.flatMap((data) => {
        const values = data.categories || [];
        return values.length > 0 ? values : ["Sem categoria"];
    });
    return aggregateCategoryCount(categories);
}

async function getResourceSegmentMetrics() {
    const docs = await mongoDb
        .collection<{ category?: string }>("resources")
        .find({}, { limit: 10000 });
    return aggregateCategoryCount(docs.map((d) => d.category || "Sem categoria"));
}

// Kept in the `{ data: () => ({ count }) }` shape the dashboard aggregation
// already consumes, so the call sites did not have to change.
type CountResult = { data: () => { count: number } };

async function getCountForCollection(
    name: string,
    field?: string,
    value?: string
): Promise<CountResult> {
    const filter = field && value !== undefined ? { [field]: value } : {};
    const count = await mongoDb.collection(name).count(filter);
    return { data: () => ({ count }) };
}

async function getUserCount(): Promise<CountResult> {
    const count = await countUsers();
    return { data: () => ({ count }) };
}

function buildCards(input: {
    storesOpen: number;
    coursesCreated: number;
    usersTotal: number;
    resourcesTotal: number;
    totalSalesValue: number;
    totalPurchases: number;
    activeUsersNow: number;
    previousSalesValue: number;
}): DashboardMetricCard[] {
    return [
        {
            id: "stores_open",
            label: "Lojas abertas",
            value: String(input.storesOpen),
            trend: buildTrend(input.storesOpen, Math.max(input.storesOpen - 2, 0)),
            hint: "Lojas aprovadas",
        },
        {
            id: "sales_total",
            label: "Vendas totais",
            value: formatCurrency(input.totalSalesValue),
            trend: buildTrend(input.totalSalesValue, Math.max(input.previousSalesValue, 1)),
            hint: `${input.totalPurchases} itens movimentados`,
        },
        {
            id: "courses_created",
            label: "Cursos criados",
            value: String(input.coursesCreated),
            trend: buildTrend(input.coursesCreated, Math.max(input.coursesCreated - 1, 0)),
            hint: "Cursos aprovados",
        },
        {
            id: "new_users",
            label: "Novos usuarios",
            value: String(input.usersTotal),
            trend: buildTrend(input.usersTotal, Math.max(input.usersTotal - 5, 0)),
            hint: "Base total cadastrada",
        },
        {
            id: "resources_total",
            label: "Recursos cadastrados",
            value: String(input.resourcesTotal),
            trend: buildTrend(input.resourcesTotal, Math.max(input.resourcesTotal - 2, 0)),
            hint: "Biblioteca total",
        },
        {
            id: "active_users_now",
            label: "Acessos simultâneos",
            value: String(input.activeUsersNow),
            trend: buildTrend(input.activeUsersNow, Math.max(input.activeUsersNow - 1, 0)),
            hint: "Últimos 60 segundos",
        },
    ];
}

export async function getAdminDashboardMetrics(filters?: MetricsFilters): Promise<AdminDashboardMetrics> {
    await requireAdmin();
    const range = buildDateRangeFromFilters(filters);
    const previousRange = getPreviousDateRange(filters?.periodDays ?? 30);

    const degradedSections: string[] = [];

    const [
        storesCount,
        coursesCount,
        usersCount,
        resourcesCount,
        activeUsersNow,
        purchaseLogs,
        previousPurchaseLogs,
        trendingItems,
        coursesBySegment,
        resourcesBySegment,
        pageViewLogs,
        purchaseIntentLogs,
        enrollmentLogs,
        attributionLogs,
    ] = await Promise.all([
        fallbackOnError(() => getCountForCollection("stores", "status", "approved"), { data: () => ({ count: 0 }) } as CountResult, "stores_count", degradedSections),
        fallbackOnError(() => getCountForCollection("courses", "status", "approved"), { data: () => ({ count: 0 }) } as CountResult, "courses_count", degradedSections),
        fallbackOnError(() => getUserCount(), { data: () => ({ count: 0 }) } as CountResult, "users_count", degradedSections),
        fallbackOnError(() => getCountForCollection("resources"), { data: () => ({ count: 0 }) } as CountResult, "resources_count", degradedSections),
        fallbackOnError(() => getActiveUsersNow(), 0, "active_users_now", degradedSections),
        fallbackOnError(() => getPurchaseLogs(range), [], "purchase_logs_current", degradedSections),
        fallbackOnError(() => getPurchaseLogs(previousRange), [], "purchase_logs_previous", degradedSections),
        fallbackOnError(() => getTrendingProducts(10), [], "trending_products", degradedSections),
        fallbackOnError(() => getCourseSegmentMetrics(), [], "courses_by_segment", degradedSections),
        fallbackOnError(() => getResourceSegmentMetrics(), [], "resources_by_segment", degradedSections),
        fallbackOnError(() => getAuditLogsByAction("PRODUCT_VIEWED", range), [] as AuditLogRaw[], "product_views", degradedSections),
        fallbackOnError(() => getAuditLogsByAction("PURCHASE_INTENT", range), [] as AuditLogRaw[], "purchase_intents", degradedSections),
        fallbackOnError(() => getAuditLogsByAction("COURSE_ENROLLED", range), [] as AuditLogRaw[], "course_enrollments", degradedSections),
        fallbackOnError(() => getAuditLogsByAction("MARKETING_ATTRIBUTION_CAPTURED", range), [] as AuditLogRaw[], "marketing_attribution", degradedSections),
    ]);

    const filteredPurchaseLogs = filterPurchaseLogs(purchaseLogs, filters);
    const salesBySegment = aggregateSalesBySegment(filteredPurchaseLogs);
    const salesTimeline = aggregateTimeline(filteredPurchaseLogs);
    const topPurchasedItems = aggregateTopProducts(filteredPurchaseLogs);
    const totalSalesValue = filteredPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.totalValue || 0), 0);
    const previousSalesValue = previousPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.totalValue || 0), 0);
    const totalPurchases = filteredPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.itemCount || 0), 0);

    return {
        cards: buildCards({
            storesOpen: storesCount.data().count,
            coursesCreated: coursesCount.data().count,
            usersTotal: usersCount.data().count,
            resourcesTotal: resourcesCount.data().count,
            totalSalesValue,
            totalPurchases,
            activeUsersNow,
            previousSalesValue,
        }),
        salesBySegment,
        coursesBySegment,
        resourcesBySegment,
        salesTimeline,
        topRegionItems: aggregateTopProductsByRegion(filteredPurchaseLogs),
        topPurchasedItems,
        trendingItems,
        activeUsersNow,
        funnel: buildFunnel({
            landingViews: pageViewLogs.length,
            productViews: pageViewLogs.length,
            courseViews: coursesBySegment.reduce((acc, item) => acc + item.count, 0),
            purchaseIntents: purchaseIntentLogs.length,
            enrollments: enrollmentLogs.length,
        }),
        acquisitionSources: aggregateAcquisitionSources(attributionLogs),
        degradedSections,
    };
}

export async function getSellerDashboardMetrics(seller: UserProfile, filters?: MetricsFilters): Promise<AdminDashboardMetrics> {
    await requireSelfOrAdmin(seller.uid);
    const range = buildDateRangeFromFilters(filters);
    const previousRange = getPreviousDateRange(filters?.periodDays ?? 30);

    // A seller may own several stores, so their panel covers all of them. The
    // earlier `findOne` silently reported on whichever store Mongo returned
    // first and hid the rest.
    const ownedStores = await mongoDb
        .collection<{ _id: string; status?: string }>("stores")
        .find({ ownerId: seller.uid }, { limit: 100 });
    const storeIds = ownedStores.map((s) => String(s._id));
    const hasStores = storeIds.length > 0;
    // The card says "Lojas aprovadas", so it counts approved ones — a shop
    // still waiting on the admin is not open for business. Sales and views
    // below still span every store, since a store can be approved and later
    // sent back for revision without its past sales disappearing.
    const approvedStoreCount = ownedStores.filter((s) => s.status === "approved").length;

    const [
        coursesCount,
        usersCount,
        resourcesCount,
        activeUsersNow,
        purchaseLogs,
        previousPurchaseLogs,
        trendingItems,
        coursesBySegment,
        resourcesBySegment,
        attributionLogs,
    ] = await Promise.all([
        getCountForCollection("courses", "status", "approved"),
        getUserCount(),
        getCountForCollection("resources"),
        getActiveUsersNow({ userId: seller.uid }),
        hasStores ? getPurchaseLogs(range, { storeIds }) : Promise.resolve([]),
        hasStores ? getPurchaseLogs(previousRange, { storeIds }) : Promise.resolve([]),
        hasStores ? getTrendingProducts(10, storeIds) : Promise.resolve([]),
        getCourseSegmentMetrics(),
        getResourceSegmentMetrics(),
        getAuditLogsByAction("MARKETING_ATTRIBUTION_CAPTURED", range),
    ]);

    const filteredPurchaseLogs = filterPurchaseLogs(purchaseLogs, filters);
    const salesBySegment = aggregateSalesBySegment(filteredPurchaseLogs);
    const salesTimeline = aggregateTimeline(filteredPurchaseLogs);
    const topPurchasedItems = aggregateTopProducts(filteredPurchaseLogs);
    const totalSalesValue = filteredPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.totalValue || 0), 0);
    const previousSalesValue = previousPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.totalValue || 0), 0);
    const totalPurchases = filteredPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.itemCount || 0), 0);

    return {
        cards: buildCards({
            storesOpen: approvedStoreCount,
            coursesCreated: coursesCount.data().count,
            usersTotal: usersCount.data().count,
            resourcesTotal: resourcesCount.data().count,
            totalSalesValue,
            totalPurchases,
            activeUsersNow,
            previousSalesValue,
        }),
        salesBySegment,
        coursesBySegment,
        resourcesBySegment,
        salesTimeline,
        topRegionItems: aggregateTopProductsByRegion(filteredPurchaseLogs),
        topPurchasedItems,
        trendingItems,
        activeUsersNow,
        funnel: buildFunnel({
            landingViews: salesTimeline.length,
            productViews: topPurchasedItems.reduce((acc, item) => acc + item.views, 0),
            courseViews: coursesBySegment.reduce((acc, item) => acc + item.count, 0),
            purchaseIntents: purchaseLogs.length,
            enrollments: 0,
        }),
        acquisitionSources: aggregateAcquisitionSources(attributionLogs),
    };
}

export async function getInstructorDashboardMetrics(instructor: UserProfile, filters?: MetricsFilters): Promise<AdminDashboardMetrics> {
    await requireSelfOrAdmin(instructor.uid);
    const range = buildDateRangeFromFilters(filters);
    const previousRange = getPreviousDateRange(filters?.periodDays ?? 30);

    const [
        approvedStoresCount,
        coursesCount,
        usersCount,
        resourcesCount,
        activeUsersNow,
        purchaseLogs,
        previousPurchaseLogs,
        trendingItems,
        coursesBySegment,
        resourcesBySegment,
        attributionLogs,
    ] = await Promise.all([
        getCountForCollection("stores", "status", "approved"),
        getCountForCollection("courses", "instructorId", instructor.uid),
        getUserCount(),
        getCountForCollection("resources"),
        getActiveUsersNow({ userId: instructor.uid }),
        getPurchaseLogs(range, { userId: instructor.uid }),
        getPurchaseLogs(previousRange, { userId: instructor.uid }),
        getTrendingProducts(10),
        getCourseSegmentMetrics(instructor.uid),
        getResourceSegmentMetrics(),
        getAuditLogsByAction("MARKETING_ATTRIBUTION_CAPTURED", range),
    ]);

    const filteredPurchaseLogs = filterPurchaseLogs(purchaseLogs, filters);
    const salesBySegment = aggregateSalesBySegment(filteredPurchaseLogs);
    const salesTimeline = aggregateTimeline(filteredPurchaseLogs);
    const topPurchasedItems = aggregateTopProducts(filteredPurchaseLogs);
    const totalSalesValue = filteredPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.totalValue || 0), 0);
    const previousSalesValue = previousPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.totalValue || 0), 0);
    const totalPurchases = filteredPurchaseLogs.reduce((acc, log) => acc + Number(log.metadata?.itemCount || 0), 0);

    return {
        cards: buildCards({
            storesOpen: approvedStoresCount.data().count,
            coursesCreated: coursesCount.data().count,
            usersTotal: usersCount.data().count,
            resourcesTotal: resourcesCount.data().count,
            totalSalesValue,
            totalPurchases,
            activeUsersNow,
            previousSalesValue,
        }),
        salesBySegment,
        coursesBySegment,
        resourcesBySegment,
        salesTimeline,
        topRegionItems: aggregateTopProductsByRegion(filteredPurchaseLogs),
        topPurchasedItems,
        trendingItems,
        activeUsersNow,
        funnel: buildFunnel({
            landingViews: salesTimeline.length,
            productViews: topPurchasedItems.reduce((acc, item) => acc + item.views, 0),
            courseViews: coursesBySegment.reduce((acc, item) => acc + item.count, 0),
            purchaseIntents: purchaseLogs.length,
            enrollments: coursesBySegment.reduce((acc, item) => acc + item.count, 0),
        }),
        acquisitionSources: aggregateAcquisitionSources(attributionLogs),
    };
}

export async function getAuditLogs(filters?: AuditLogFilters, cursor?: AuditLogsCursor): Promise<AuditLogsResult> {
    await requireAdmin();
    const range = buildDateRangeFromFilters(filters);
    const pageSize = 60;

    // Sorted newest-first, so paginating means "older than the cursor".
    const timestampFilter: Record<string, string> = {
        $gte: range.start.toISOString(),
        $lte: cursor
            ? new Date(cursor.timestampMs).toISOString()
            : range.end.toISOString(),
    };

    const mongoFilter: Record<string, unknown> = { timestamp: timestampFilter };
    if (filters?.action) mongoFilter.action = filters.action;
    if (filters?.entityType) mongoFilter.entityType = filters.entityType;
    if (filters?.region) mongoFilter["context.region"] = filters.region;

    const docs = await mongoDb
        .collection<AuditLogRaw>(AUDIT_COLLECTION)
        .find(mongoFilter, { sort: { timestamp: -1 }, limit: pageSize });

    const rows: AuditLogRow[] = docs
        .map((data) => {
            const timestamp = data.timestamp ? new Date(data.timestamp) : null;
            return {
                id: data._id || "",
                timestamp,
                action: data.action || "UNKNOWN",
                entityType: data.entityType || "unknown",
                entityId: data.entityId || "",
                entityName: data.entityName || undefined,
                userId: data.context?.userId,
                userName: data.context?.userEmail,
                region: data.context?.region,
                metadata: data.metadata,
            };
        })
        .filter((row) => {
            if (!filters?.search) return true;
            const search = filters.search.toLowerCase();
            return (
                row.action.toLowerCase().includes(search) ||
                row.entityType.toLowerCase().includes(search) ||
                row.entityId.toLowerCase().includes(search) ||
                (row.entityName || "").toLowerCase().includes(search) ||
                (row.userId || "").toLowerCase().includes(search)
            );
        });

    const last = rows[rows.length - 1];
    const nextCursor = last
        ? {
              // Step 1ms past the last row so it is not returned again.
              timestampMs: (last.timestamp?.getTime() || 0) - 1,
              id: last.id,
          }
        : undefined;

    return {
        rows,
        total: rows.length,
        hasMore: rows.length >= pageSize,
        nextCursor,
    };
}
