"use client";

import { Box, Container, Flex, Text, Spinner, SimpleGrid, Icon, Button } from "@chakra-ui/react";
import { LuStore, LuChartNoAxesCombined, LuArrowLeft } from "react-icons/lu";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRequireRole } from "@/features/auth/hooks";
import { useSellerDashboardMetrics } from "@/features/metrics/hooks";
import { useMarketplaceStore } from "@/features/marketplace/store";
import { MetricCard } from "@/features/metrics/components/MetricCard";
import { TopItemsList } from "@/features/metrics/components/TopItemsList";
import { SegmentBars } from "@/features/metrics/components/SegmentBars";
import { TimelineBars } from "@/features/metrics/components/TimelineBars";
import { MetricsFiltersBar } from "@/features/metrics/components/MetricsFiltersBar";
import type { MetricsFilters } from "@/features/metrics/types";
import { FunnelView } from "@/features/metrics/components/FunnelView";
import { MarketingSourcesList } from "@/features/metrics/components/MarketingSourcesList";
import { useAuthStore } from "@/features/auth/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function MyStoreMetricsPage() {
    const { t } = useLanguage();
    const { user } = useAuthStore();
    const { loading, initialized } = useRequireRole(["vendedor", "administrador"]);
    const [filters, setFilters] = useState<MetricsFilters>({ periodDays: 30 });
    const { data, isLoading, error } = useSellerDashboardMetrics(filters);
    const { userStores, fetchUserStores } = useMarketplaceStore();

    // Fetch user stores on mount
    useEffect(() => {
        if (user) {
            fetchUserStores(user.uid);
        }
    }, [user, fetchUserStores]);

    // Find approved store
    const approvedStores = userStores.filter((s) => s.status === "approved");
    const approvedStore = approvedStores[0];
    const hasSeveralStores = approvedStores.length > 1;

    if (loading || !initialized) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    // No approved store - show empty state
    if (!approvedStore) {
        return (
            <Box minH="100vh" bg="bg.canvas" pb="100px">
                <Box
                    bg="linear-gradient(135deg, #10B981 0%, #0F766E 100%)"
                    color="white"
                    pt={8}
                    pb={14}
                    px={4}
                    borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
                >
                    <Container maxW="container.xl">
                        <Flex align="center" gap={3}>
                            <Link href="/my-store">
                                <Button variant="ghost" size="sm" color="white" aria-label="Voltar" _hover={{ bg: "whiteAlpha.200" }}>
                                    <Icon as={LuArrowLeft} />
                                </Button>
                            </Link>
                            <Icon as={LuChartNoAxesCombined} boxSize="28px" />
                            <Box>
                                <Text fontSize="2xl" fontWeight="800">{t("metrics.storeDashboard.headerTitle")}</Text>
                                <Text fontSize="sm" opacity={0.9}>
                                    {t("metrics.storeDashboard.headerSubtitle")}
                                </Text>
                            </Box>
                        </Flex>
                    </Container>
                </Box>
                <Container px={4} maxW="container.md" py={12}>
                    <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl">
                        <Icon as={LuStore} boxSize="48px" color="fg.muted" mb={4} />
                        <Text fontSize="lg" fontWeight="600" mb={2}>
                            {t("metrics.storeDashboard.storeNotFound")}
                        </Text>
                        <Text color="fg.muted" mb={6}>
                            {t("metrics.storeDashboard.storeNotFoundDesc")}
                        </Text>
                        <Link href="/my-store">
                            <Button colorPalette="green" bg="brand.secondary">
                                {t("metrics.storeDashboard.backToStore")}
                            </Button>
                        </Link>
                    </Box>
                </Container>
            </Box>
        );
    }

    // Error loading metrics
    if (error) {
        return (
            <Box minH="100vh" bg="bg.canvas" pb="100px">
                <Box
                    bg="linear-gradient(135deg, #10B981 0%, #0F766E 100%)"
                    color="white"
                    pt={8}
                    pb={14}
                    px={4}
                    borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
                >
                    <Container maxW="container.xl">
                        <Flex align="center" gap={3}>
                            <Link href="/my-store">
                                <Button variant="ghost" size="sm" color="white" aria-label="Voltar" _hover={{ bg: "whiteAlpha.200" }}>
                                    <Icon as={LuArrowLeft} />
                                </Button>
                            </Link>
                            <Icon as={LuChartNoAxesCombined} boxSize="28px" />
                            <Box>
                                <Text fontSize="2xl" fontWeight="800">{t("metrics.storeDashboard.headerTitle")}</Text>
                            </Box>
                        </Flex>
                    </Container>
                </Box>
                <Container px={4} maxW="container.md" py={12}>
                    <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl">
                        <Text fontSize="lg" fontWeight="600" mb={2}>
                            {t("metrics.storeDashboard.errorTitle")}
                        </Text>
                        <Text color="fg.muted" mb={6}>
                            {t("metrics.storeDashboard.errorDesc")}
                        </Text>
                        <Link href="/my-store">
                            <Button variant="outline">
                                {t("metrics.storeDashboard.backToStore")}
                            </Button>
                        </Link>
                    </Box>
                </Container>
            </Box>
        );
    }

    return (
        <Box pb="100px">
            <Box
                bg="linear-gradient(135deg, #10B981 0%, #0F766E 100%)"
                color="white"
                pt={8}
                pb={14}
                px={4}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Container maxW="container.xl">
                    <Flex align="center" gap={3}>
                        <Icon as={LuStore} boxSize="28px" flexShrink={0} />
                        <Box>
                            <Text fontSize="2xl" fontWeight="800">
                                {hasSeveralStores
                                    ? t("metrics.storeDashboard.titleAllStores")
                                    : t("metrics.storeDashboard.title")}
                            </Text>
                            <Text fontSize="sm" opacity={0.9}>
                                {t("metrics.storeDashboard.subtitle")}
                            </Text>
                            {/* These numbers add up every store the seller owns,
                                so the screen has to say which ones. */}
                            {hasSeveralStores && (
                                <Text fontSize="xs" opacity={0.85} mt={1}>
                                    {t("metrics.storeDashboard.coveringStores", {
                                        stores: approvedStores.map((s) => s.name).join(", "),
                                    })}
                                </Text>
                            )}
                        </Box>
                    </Flex>
                </Container>
            </Box>

            <Container px={4} maxW="container.xl" mt="-30px" position="relative" zIndex={1}>
                {isLoading || !data ? (
                    <Flex justify="center" py={20}>
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : (
                    <Flex direction="column" gap={4}>
                        <MetricsFiltersBar filters={filters} onChange={setFilters} />
                        <SimpleGrid columns={{ base: 1, sm: 2, lg: 3 }} gap={4}>
                            {data.cards.slice(0, 3).map((metric) => (
                                <MetricCard key={metric.id} metric={metric} />
                            ))}
                        </SimpleGrid>
                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                            <TimelineBars title={t("metrics.storeDashboard.salesTimelineTitle")} points={data.salesTimeline} />
                            <SegmentBars title={t("metrics.storeDashboard.salesBySegmentTitle")} items={data.salesBySegment} valueLabel="currency" />
                        </SimpleGrid>
                        <TopItemsList
                            title={t("metrics.storeDashboard.topPurchasedItemsTitle")}
                            items={data.topPurchasedItems}
                            mode="purchases"
                        />
                        <TopItemsList
                            title={t("metrics.storeDashboard.trendingItemsTitle")}
                            items={data.trendingItems}
                            mode="views"
                        />
                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                            <FunnelView title={t("metrics.storeDashboard.funnelTitle")} steps={data.funnel} />
                            <MarketingSourcesList title={t("metrics.storeDashboard.acquisitionSourcesTitle")} sources={data.acquisitionSources} />
                        </SimpleGrid>
                    </Flex>
                )}
                <Flex align="center" gap={2} mt={5} color="fg.muted">
                    <Icon as={LuChartNoAxesCombined} />
                    <Text fontSize="xs">{t("metrics.storeDashboard.footnote")}</Text>
                </Flex>
            </Container>
        </Box>
    );
}
