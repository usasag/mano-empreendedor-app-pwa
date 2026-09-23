"use client";

import { Box, Container, Flex, Text, Spinner, SimpleGrid, Icon } from "@chakra-ui/react";
import { LuGraduationCap, LuChartNoAxesCombined } from "react-icons/lu";
import { useState } from "react";
import { useRequireRole } from "@/features/auth/hooks";
import { useInstructorDashboardMetrics } from "@/features/metrics/hooks";
import { MetricCard } from "@/features/metrics/components/MetricCard";
import { TopItemsList } from "@/features/metrics/components/TopItemsList";
import { SegmentBars } from "@/features/metrics/components/SegmentBars";
import { TimelineBars } from "@/features/metrics/components/TimelineBars";
import { MetricsFiltersBar } from "@/features/metrics/components/MetricsFiltersBar";
import type { MetricsFilters } from "@/features/metrics/types";
import { FunnelView } from "@/features/metrics/components/FunnelView";
import { MarketingSourcesList } from "@/features/metrics/components/MarketingSourcesList";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export default function MyCoursesMetricsPage() {
    const { t } = useLanguage();
    const { loading, initialized } = useRequireRole(["instrutor", "administrador"]);
    const [filters, setFilters] = useState<MetricsFilters>({ periodDays: 30 });
    const { data, isLoading } = useInstructorDashboardMetrics(filters);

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
                bg="linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)"
                color="white"
                pt={8}
                pb={14}
                px={4}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Container maxW="container.xl">
                    <Flex align="center" gap={3}>
                        <Icon as={LuGraduationCap} boxSize="28px" />
                        <Box>
                            <Text fontSize="2xl" fontWeight="800">{t("metrics.courseDashboard.title")}</Text>
                            <Text fontSize="sm" opacity={0.9}>
                                {t("metrics.courseDashboard.subtitle")}
                            </Text>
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
                            {data.cards.filter((card) => ["courses_created", "new_users", "active_users_now"].includes(card.id)).map((metric) => (
                                <MetricCard key={metric.id} metric={metric} />
                            ))}
                        </SimpleGrid>
                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                            <TimelineBars title={t("metrics.courseDashboard.salesTimelineTitle")} points={data.salesTimeline} />
                            <SegmentBars title={t("metrics.courseDashboard.coursesBySegmentTitle")} items={data.coursesBySegment} />
                        </SimpleGrid>
                        <TopItemsList
                            title={t("metrics.courseDashboard.topPurchasedItemsTitle")}
                            items={data.topPurchasedItems}
                            mode="purchases"
                        />
                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                            <FunnelView title={t("metrics.courseDashboard.funnelTitle")} steps={data.funnel} />
                            <MarketingSourcesList title={t("metrics.courseDashboard.acquisitionSourcesTitle")} sources={data.acquisitionSources} />
                        </SimpleGrid>
                    </Flex>
                )}
                <Flex align="center" gap={2} mt={5} color="fg.muted">
                    <Icon as={LuChartNoAxesCombined} />
                    <Text fontSize="xs">{t("metrics.courseDashboard.footnote")}</Text>
                </Flex>
            </Container>
        </Box>
    );
}
