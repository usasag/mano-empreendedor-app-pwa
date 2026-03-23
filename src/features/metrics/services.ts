import {
    collection,
    collectionGroup,
    getCountFromServer,
    getDocs,
    query,
    where,
    orderBy,
    limit,
    Timestamp,
    QueryConstraint,
    startAfter,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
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

interface PurchaseIntentLog {
    timestamp?: { toDate?: () => Date };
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
    action?: string;
    entityType?: string;
    entityId?: string;
    entityName?: string;
    timestamp?: { toDate?: () => Date };
    metadata?: Record<string, unknown>;
    context?: {
        userId?: string;
        userEmail?: string;
        region?: string;
    };
}

function isFirebaseMissingIndexError(error: unknown): boolean {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    return message.includes("failed-precondition") || message.includes("requires an index") || message.includes("index");
}

function isFirebasePermissionError(error: unknown): boolean {
    const message = error instanceof Error ? error.message.toLowerCase() : "";
    return message.includes("permission") || message.includes("insufficient") || message.includes("permission-denied");
}

function shouldDegrade(error: unknown): boolean {
    return isFirebaseMissingIndexError(error) || isFirebasePermissionError(error);
}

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
        if (!shouldDegrade(error)) {
            throw error;
        }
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

function toTimestamp(date: Date) {
    return Timestamp.fromDate(date);
}

async function getActiveUsersNow(filter?: { userId?: string; role?: string }): Promise<number> {
    const sessionsRef = collection(db, "active_sessions");
    const constraints: QueryConstraint[] = [orderBy("lastSeen", "desc"), limit(500)];

    if (filter?.userId) {
        constraints.unshift(where("userId", "==", filter.userId));
    }

    if (filter?.role) {
        constraints.unshift(where("userRole", "==", filter.role));
    }

    const snapshot = await getDocs(query(sessionsRef, ...constraints));
    const maxAgeMs = 65 * 1000;
    const now = Date.now();

    return snapshot.docs.filter((docSnap) => {
        const data = docSnap.data();
        const lastSeen = data.lastSeen?.toDate?.();
        if (!lastSeen) return false;
        return now - lastSeen.getTime() <= maxAgeMs;
    }).length;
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
        const region = log.context?.region || "Sem regiao";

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
        const date = log.timestamp?.toDate?.();
        if (!date) return;
        const key = date.toISOString().slice(0, 10);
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

async function getPurchaseLogs(range: DateRange, filter?: { userId?: string; storeId?: string }) {
    const logsRef = collection(db, "audit_logs");
    const constraints: QueryConstraint[] = [
        where("action", "==", "PURCHASE_INTENT"),
        where("timestamp", ">=", toTimestamp(range.start)),
        where("timestamp", "<=", toTimestamp(range.end)),
        orderBy("timestamp", "desc"),
        limit(500),
    ];

    if (filter?.userId) {
        constraints.unshift(where("context.userId", "==", filter.userId));
    }
    if (filter?.storeId) {
        constraints.unshift(where("entityId", "==", filter.storeId));
    }

    const snap = await getDocs(query(logsRef, ...constraints));
    return snap.docs.map((docSnap) => docSnap.data() as PurchaseIntentLog);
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

async function getTrendingProducts(limitSize = 10, storeId?: string): Promise<TopItemMetric[]> {
    const productsRef = collectionGroup(db, "products");
    const constraints: QueryConstraint[] = [
        where("status", "==", "approved"),
        orderBy("viewCount", "desc"),
        limit(limitSize),
    ];

    if (storeId) {
        constraints.unshift(where("storeId", "==", storeId));
    }

    const snap = await getDocs(query(productsRef, ...constraints));

    return snap.docs.map((docSnap) => {
        const data = docSnap.data();
        const viewCount = Number(data.viewCount || 0);
        return {
            id: docSnap.id,
            name: data.title || "Produto",
            category: Array.isArray(data.tags) ? data.tags[0] : undefined,
            region: data.region,
            purchases: 0,
            views: viewCount,
            value: Number(data.price || 0),
        };
    }).filter((item) => item.views > 0);
}

async function getCourseSegmentMetrics(instructorId?: string) {
    const constraints: QueryConstraint[] = [where("status", "==", "approved")];
    if (instructorId) {
        constraints.push(where("instructorId", "==", instructorId));
    }

    const snap = await getDocs(query(collection(db, "courses"), ...constraints));
    const categories = snap.docs.flatMap((docSnap) => {
        const data = docSnap.data();
        const values = (data.categories || []) as string[];
        return values.length > 0 ? values : ["Sem categoria"];
    });
    return aggregateCategoryCount(categories);
}

async function getResourceSegmentMetrics() {
    const snap = await getDocs(collection(db, "resources"));
    const categories = snap.docs.map((docSnap) => {
        const data = docSnap.data();
        return (data.category as string) || "Sem categoria";
    });
    return aggregateCategoryCount(categories);
}

async function getCountForCollection(name: string, field?: string, value?: string) {
    if (field && value !== undefined) {
        return getCountFromServer(query(collection(db, name), where(field, "==", value)));
    }
    return getCountFromServer(collection(db, name));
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
        fallbackOnError(() => getCountForCollection("stores", "status", "approved"), { data: () => ({ count: 0 }) } as Awaited<ReturnType<typeof getCountForCollection>>, "stores_count", degradedSections),
        fallbackOnError(() => getCountForCollection("courses", "status", "approved"), { data: () => ({ count: 0 }) } as Awaited<ReturnType<typeof getCountForCollection>>, "courses_count", degradedSections),
        fallbackOnError(() => getCountForCollection("users"), { data: () => ({ count: 0 }) } as Awaited<ReturnType<typeof getCountForCollection>>, "users_count", degradedSections),
        fallbackOnError(() => getCountForCollection("resources"), { data: () => ({ count: 0 }) } as Awaited<ReturnType<typeof getCountForCollection>>, "resources_count", degradedSections),
        fallbackOnError(() => getActiveUsersNow(), 0, "active_users_now", degradedSections),
        fallbackOnError(() => getPurchaseLogs(range), [], "purchase_logs_current", degradedSections),
        fallbackOnError(() => getPurchaseLogs(previousRange), [], "purchase_logs_previous", degradedSections),
        fallbackOnError(() => getTrendingProducts(10), [], "trending_products", degradedSections),
        fallbackOnError(() => getCourseSegmentMetrics(), [], "courses_by_segment", degradedSections),
        fallbackOnError(() => getResourceSegmentMetrics(), [], "resources_by_segment", degradedSections),
        fallbackOnError(
            () => getDocs(
                query(
                    collection(db, "audit_logs"),
                    where("action", "==", "PRODUCT_VIEWED"),
                    where("timestamp", ">=", toTimestamp(range.start)),
                    where("timestamp", "<=", toTimestamp(range.end)),
                    orderBy("timestamp", "desc"),
                    limit(500)
                )
            ),
            { size: 0, docs: [] } as unknown as Awaited<ReturnType<typeof getDocs>>,
            "product_views",
            degradedSections
        ),
        fallbackOnError(
            () => getDocs(
                query(
                    collection(db, "audit_logs"),
                    where("action", "==", "PURCHASE_INTENT"),
                    where("timestamp", ">=", toTimestamp(range.start)),
                    where("timestamp", "<=", toTimestamp(range.end)),
                    orderBy("timestamp", "desc"),
                    limit(500)
                )
            ),
            { size: 0, docs: [] } as unknown as Awaited<ReturnType<typeof getDocs>>,
            "purchase_intents",
            degradedSections
        ),
        fallbackOnError(
            () => getDocs(
                query(
                    collection(db, "audit_logs"),
                    where("action", "==", "COURSE_ENROLLED"),
                    where("timestamp", ">=", toTimestamp(range.start)),
                    where("timestamp", "<=", toTimestamp(range.end)),
                    orderBy("timestamp", "desc"),
                    limit(500)
                )
            ),
            { size: 0, docs: [] } as unknown as Awaited<ReturnType<typeof getDocs>>,
            "course_enrollments",
            degradedSections
        ),
        fallbackOnError(
            () => getDocs(
                query(
                    collection(db, "audit_logs"),
                    where("action", "==", "MARKETING_ATTRIBUTION_CAPTURED"),
                    where("timestamp", ">=", toTimestamp(range.start)),
                    where("timestamp", "<=", toTimestamp(range.end)),
                    orderBy("timestamp", "desc"),
                    limit(500)
                )
            ),
            { size: 0, docs: [] } as unknown as Awaited<ReturnType<typeof getDocs>>,
            "marketing_attribution",
            degradedSections
        ),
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
            landingViews: pageViewLogs.size,
            productViews: pageViewLogs.size,
            courseViews: coursesBySegment.reduce((acc, item) => acc + item.count, 0),
            purchaseIntents: purchaseIntentLogs.size,
            enrollments: enrollmentLogs.size,
        }),
        acquisitionSources: aggregateAcquisitionSources(
            attributionLogs.docs.map((docSnap) => docSnap.data() as AuditLogRaw)
        ),
        degradedSections,
    };
}

export async function getSellerDashboardMetrics(seller: UserProfile, filters?: MetricsFilters): Promise<AdminDashboardMetrics> {
    const range = buildDateRangeFromFilters(filters);
    const previousRange = getPreviousDateRange(filters?.periodDays ?? 30);

    const storeSnap = await getDocs(query(collection(db, "stores"), where("ownerId", "==", seller.uid), limit(1)));
    const storeId = storeSnap.docs[0]?.id;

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
        getCountForCollection("users"),
        getCountForCollection("resources"),
        getActiveUsersNow({ userId: seller.uid }),
        storeId ? getPurchaseLogs(range, { storeId }) : Promise.resolve([]),
        storeId ? getPurchaseLogs(previousRange, { storeId }) : Promise.resolve([]),
        getTrendingProducts(10, storeId),
        getCourseSegmentMetrics(),
        getResourceSegmentMetrics(),
        getDocs(
            query(
                collection(db, "audit_logs"),
                where("action", "==", "MARKETING_ATTRIBUTION_CAPTURED"),
                where("timestamp", ">=", toTimestamp(range.start)),
                where("timestamp", "<=", toTimestamp(range.end)),
                orderBy("timestamp", "desc"),
                limit(500)
            )
        ),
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
            storesOpen: storeId ? 1 : 0,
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
        acquisitionSources: aggregateAcquisitionSources(
            attributionLogs.docs.map((docSnap) => docSnap.data() as AuditLogRaw)
        ),
    };
}

export async function getInstructorDashboardMetrics(instructor: UserProfile, filters?: MetricsFilters): Promise<AdminDashboardMetrics> {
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
        getCountFromServer(query(collection(db, "courses"), where("instructorId", "==", instructor.uid))),
        getCountForCollection("users"),
        getCountForCollection("resources"),
        getActiveUsersNow({ userId: instructor.uid }),
        getPurchaseLogs(range, { userId: instructor.uid }),
        getPurchaseLogs(previousRange, { userId: instructor.uid }),
        getTrendingProducts(10),
        getCourseSegmentMetrics(instructor.uid),
        getResourceSegmentMetrics(),
        getDocs(
            query(
                collection(db, "audit_logs"),
                where("action", "==", "MARKETING_ATTRIBUTION_CAPTURED"),
                where("timestamp", ">=", toTimestamp(range.start)),
                where("timestamp", "<=", toTimestamp(range.end)),
                orderBy("timestamp", "desc"),
                limit(500)
            )
        ),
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
        acquisitionSources: aggregateAcquisitionSources(
            attributionLogs.docs.map((docSnap) => docSnap.data() as AuditLogRaw)
        ),
    };
}

export async function getAuditLogs(filters?: AuditLogFilters, cursor?: AuditLogsCursor): Promise<AuditLogsResult> {
    const range = buildDateRangeFromFilters(filters);
    const pageSize = 60;

    const constraints: QueryConstraint[] = [
        where("timestamp", ">=", toTimestamp(range.start)),
        where("timestamp", "<=", toTimestamp(range.end)),
        orderBy("timestamp", "desc"),
        limit(pageSize),
    ];

    if (filters?.action) {
        constraints.unshift(where("action", "==", filters.action));
    }
    if (filters?.entityType) {
        constraints.unshift(where("entityType", "==", filters.entityType));
    }
    if (filters?.region) {
        constraints.unshift(where("context.region", "==", filters.region));
    }

    if (cursor) {
        constraints.push(startAfter(Timestamp.fromMillis(cursor.timestampMs)));
    }

    const snap = await getDocs(query(collection(db, "audit_logs"), ...constraints));

    const rows: AuditLogRow[] = snap.docs
        .map((docSnap) => {
            const data = docSnap.data() as AuditLogRaw;
            const timestamp = data.timestamp?.toDate?.() ?? null;
            return {
                id: docSnap.id,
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

    const lastDoc = snap.docs[snap.docs.length - 1];
    const last = rows[rows.length - 1];
    const lastTs = lastDoc?.data()?.timestamp?.toDate?.();
    const nextCursor = last
        ? {
              timestampMs: lastTs?.getTime() || last.timestamp?.getTime() || 0,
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
