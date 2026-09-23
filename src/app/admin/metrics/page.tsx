"use client";

import {
    Box,
    Container,
    Flex,
    Text,
    Spinner,
    SimpleGrid,
    Icon,
    Button,
    Tabs,
} from "@chakra-ui/react";
import { LuChartNoAxesCombined, LuRefreshCw } from "react-icons/lu";
import { useEffect, useState } from "react";
import { useRequireRole } from "@/features/auth/hooks";
import { useAdminDashboardMetrics, useAuditLogs } from "@/features/metrics/hooks";
import { MetricCard } from "@/features/metrics/components/MetricCard";
import { TopItemsList } from "@/features/metrics/components/TopItemsList";
import { SegmentBars } from "@/features/metrics/components/SegmentBars";
import { TimelineBars } from "@/features/metrics/components/TimelineBars";
import { MetricsFiltersBar } from "@/features/metrics/components/MetricsFiltersBar";
import { AuditLogsTable } from "@/features/metrics/components/AuditLogsTable";
import { FunnelView } from "@/features/metrics/components/FunnelView";
import { MarketingSourcesList } from "@/features/metrics/components/MarketingSourcesList";
import type { AuditLogFilters, MetricsFilters } from "@/features/metrics/types";
import { toaster } from "@/components/ui/toaster";
import { auth } from "@/lib/firebase";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

type Translate = (key: string, values?: Record<string, string | number>) => string;

function getMetricsErrorMessage(error: unknown, t: Translate) {
    const rawMessage = error instanceof Error ? error.message : "";
    const message = rawMessage.toLowerCase();

    if (message.includes("failed-precondition") || message.includes("requires an index") || message.includes("index")) {
        return {
            title: t("metrics.adminDashboard.errorIndexTitle"),
            description: t("metrics.adminDashboard.errorIndexDesc"),
        };
    }

    if (message.includes("permission") || message.includes("permissions") || message.includes("missing or insufficient")) {
        return {
            title: t("metrics.adminDashboard.errorPermissionTitle"),
            description: t("metrics.adminDashboard.errorPermissionDesc"),
        };
    }

    if (message.includes("unavailable") || message.includes("network") || message.includes("offline")) {
        return {
            title: t("metrics.adminDashboard.errorNetworkTitle"),
            description: t("metrics.adminDashboard.errorNetworkDesc"),
        };
    }

    return {
        title: t("metrics.adminDashboard.errorGenericTitle"),
        description: t("metrics.adminDashboard.errorGenericDesc"),
    };
}

export default function AdminMetricsPage() {
    const { t } = useLanguage();
    const { loading, initialized } = useRequireRole(["administrador"]);
    const [filters, setFilters] = useState<MetricsFilters>({ periodDays: 30 });
    const [auditFilters, setAuditFilters] = useState<AuditLogFilters>({ periodDays: 30 });
    const [cleaningSessions, setCleaningSessions] = useState(false);

    const {
        data,
        isLoading,
        isError: isMetricsError,
        error: metricsQueryError,
        refetch,
        isFetching,
    } = useAdminDashboardMetrics(filters);
    const {
        rows: auditRows,
        total: auditTotal,
        isLoading: loadingAudit,
        isError: isAuditError,
        error: auditError,
        isFetchingNextPage,
        hasNextPage,
        fetchNextPage,
    } = useAuditLogs(auditFilters);
    const [showAuditErrorToast, setShowAuditErrorToast] = useState(true);

    const metricsError = isMetricsError;
    const metricsErrorCopy = getMetricsErrorMessage(metricsQueryError, t);

    useEffect(() => {
        if (!isAuditError || !showAuditErrorToast) return;

        toaster.error({
            title: t("metrics.adminDashboard.auditToastTitle"),
            description: auditError instanceof Error ? auditError.message : t("metrics.adminDashboard.auditToastDesc"),
        });
        setShowAuditErrorToast(false);
    }, [isAuditError, showAuditErrorToast, auditError, t]);

    useEffect(() => {
        setShowAuditErrorToast(true);
    }, [auditFilters]);

    const handleCleanupSessions = async (dryRun: boolean) => {
        try {
            setCleaningSessions(true);
            const user = auth.currentUser;
            if (!user) {
                toaster.error({ title: t("metrics.adminDashboard.sessionExpired") });
                return;
            }

            const token = await user.getIdToken();
            const response = await fetch("/api/admin/cleanup-sessions", {
                method: "POST",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${token}`,
                },
                body: JSON.stringify({ minutes: 2, dryRun }),
            });

            const data = (await response.json()) as {
                staleCount?: number;
                deletedCount?: number;
                error?: string;
            };

            if (!response.ok) {
                toaster.error({ title: data.error || t("metrics.adminDashboard.cleanupFailed") });
                return;
            }

            toaster.success({
                title: dryRun
                    ? t("metrics.adminDashboard.dryRunResult", { count: data.staleCount || 0 })
                    : t("metrics.adminDashboard.sessionsCleared", { count: data.deletedCount || 0 }),
            });
            void refetch();
        } catch {
            toaster.error({ title: t("metrics.adminDashboard.cleanupError") });
        } finally {
            setCleaningSessions(false);
        }
    };

    if (loading || !initialized) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    return (
        <Box pb="100px">
            <Box
                bg="linear-gradient(135deg, #0EA5E9 0%, #2563EB 100%)"
                color="white"
                pt={8}
                pb={14}
                px={4}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Container maxW="container.xl">
                    <Flex align="center" justify="space-between" gap={3} wrap="wrap">
                        <Flex align="center" gap={3}>
                            <Icon as={LuChartNoAxesCombined} boxSize="28px" />
                            <Box>
                                <Text fontSize="2xl" fontWeight="800">{t("metrics.adminDashboard.title")}</Text>
                                <Text fontSize="sm" opacity={0.9}>
                                    {t("metrics.adminDashboard.subtitle")}
                                </Text>
                            </Box>
                        </Flex>
                        <Flex gap={2} ml={{ base: 0, md: "auto" }}>
                            <Button
                                variant="outline"
                                colorPalette="whiteAlpha"
                                borderRadius="xl"
                                px={4}
                                onClick={() => void refetch()}
                                loading={isFetching}
                            >
                                <Icon as={LuRefreshCw} /> {t("metrics.adminDashboard.refresh")}
                            </Button>
                            <Button
                                variant="outline"
                                colorPalette="whiteAlpha"
                                borderRadius="xl"
                                px={4}
                                onClick={() => void handleCleanupSessions(true)}
                                loading={cleaningSessions}
                            >
                                {t("metrics.adminDashboard.dryRunSessions")}
                            </Button>
                            <Button
                                variant="outline"
                                colorPalette="whiteAlpha"
                                borderRadius="xl"
                                px={4}
                                onClick={() => void handleCleanupSessions(false)}
                                loading={cleaningSessions}
                            >
                                {t("metrics.adminDashboard.cleanupSessions")}
                            </Button>
                        </Flex>
                    </Flex>
                </Container>
            </Box>

            <Container px={4} maxW="container.xl" mt="-30px" position="relative" zIndex={1}>
                {isLoading ? (
                    <Flex justify="center" py={20}>
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : metricsError ? (
                    <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={6}>
                        <Text fontWeight="700" mb={2}>{metricsErrorCopy.title}</Text>
                        <Text fontSize="sm" color="fg.muted" mb={4}>
                            {metricsErrorCopy.description}
                        </Text>
                        {metricsQueryError instanceof Error && (
                            <Text fontSize="xs" color="fg.muted" mb={4}>
                                {t("metrics.adminDashboard.technicalDetail", { message: metricsQueryError.message })}
                            </Text>
                        )}
                        <Button px={4} borderRadius="xl" onClick={() => void refetch()}>
                            <Icon as={LuRefreshCw} px={4} /> {t("metrics.adminDashboard.retry")}
                        </Button>
                    </Box>
                ) : data ? (
                    <Flex direction="column" gap={4}>
                        {data.degradedSections && data.degradedSections.length > 0 && (
                            <Box colorPalette="orange" bg="colorPalette.subtle" border="1px solid" borderColor="colorPalette.muted" borderRadius="xl" p={4}>
                                <Text fontWeight="700" color="colorPalette.fg" mb={1}>
                                    {t("metrics.adminDashboard.degradedTitle")}
                                </Text>
                                <Text fontSize="sm" color="fg.default">
                                    {t("metrics.adminDashboard.degradedDesc")}
                                </Text>
                                <Text fontSize="xs" color="fg.default" mt={1}>
                                    {t("metrics.adminDashboard.degradedHint")}
                                </Text>
                            </Box>
                        )}

                        <Tabs.Root defaultValue="overview" variant="line">
                            <Tabs.List bg="bg.surface" borderRadius="xl" p={1}>
                                <Tabs.Trigger value="overview" px={4} py={2} borderRadius="lg">{t("metrics.adminDashboard.tabOverview")}</Tabs.Trigger>
                                <Tabs.Trigger value="audit" px={4} py={2} borderRadius="lg">{t("metrics.adminDashboard.tabAudit")}</Tabs.Trigger>
                            </Tabs.List>

                            <Tabs.Content value="overview" pt={4}>
                                <Flex direction="column" gap={4}>
                                    <MetricsFiltersBar filters={filters} onChange={setFilters} />

                                    <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
                                        {data.cards.map((metric) => (
                                            <MetricCard key={metric.id} metric={metric} />
                                        ))}
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 3 }} gap={4}>
                                        <TimelineBars title={t("metrics.adminDashboard.salesTimelineTitle")} points={data.salesTimeline} />
                                        <SegmentBars title={t("metrics.adminDashboard.salesBySegmentTitle")} items={data.salesBySegment} valueLabel="currency" />
                                        <SegmentBars title={t("metrics.adminDashboard.coursesBySegmentTitle")} items={data.coursesBySegment} />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4} alignItems="start">
                                        <SegmentBars title={t("metrics.adminDashboard.resourcesBySegmentTitle")} items={data.resourcesBySegment} />
                                        <TopItemsList
                                            title={t("metrics.adminDashboard.topRegionItemsTitle")}
                                            items={data.topRegionItems}
                                            mode="purchases"
                                        />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4} alignItems="start">
                                        <TopItemsList
                                            title={t("metrics.adminDashboard.topPurchasedItemsTitle")}
                                            items={data.topPurchasedItems}
                                            mode="purchases"
                                        />
                                        <TopItemsList
                                            title={t("metrics.adminDashboard.trendingItemsTitle")}
                                            items={data.trendingItems}
                                            mode="views"
                                        />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                                        <FunnelView title={t("metrics.adminDashboard.funnelTitle")} steps={data.funnel} />
                                        <MarketingSourcesList title={t("metrics.adminDashboard.acquisitionSourcesTitle")} sources={data.acquisitionSources} />
                                    </SimpleGrid>
                                </Flex>
                            </Tabs.Content>

                            <Tabs.Content value="audit" pt={4}>
                                <Flex direction="column" gap={4}>
                                    <MetricsFiltersBar
                                        filters={{
                                            periodDays: auditFilters.periodDays,
                                            region: auditFilters.region,
                                        }}
                                        onChange={(next) => setAuditFilters((prev) => ({
                                            ...prev,
                                            periodDays: next.periodDays,
                                            region: next.region,
                                        }))}
                                        showSearch
                                        search={auditFilters.search}
                                        onSearchChange={(value) => setAuditFilters((prev) => ({
                                            ...prev,
                                            search: value || undefined,
                                        }))}
                                    />
                                    <AuditLogsTable
                                        rows={auditRows}
                                        total={auditTotal}
                                        filters={auditFilters}
                                        onFiltersChange={setAuditFilters}
                                        loading={loadingAudit}
                                        loadingMore={isFetchingNextPage}
                                        hasMore={hasNextPage}
                                        onLoadMore={() => {
                                            if (hasNextPage) {
                                                void fetchNextPage();
                                            }
                                        }}
                                    />
                                </Flex>
                            </Tabs.Content>
                        </Tabs.Root>
                    </Flex>
                ) : null}
            </Container>
        </Box>
    );
}
