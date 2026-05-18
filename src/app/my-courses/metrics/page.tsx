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

export default function MyCoursesMetricsPage() {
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
                            <Text fontSize="2xl" fontWeight="800">Métricas dos Meus Cursos</Text>
                            <Text fontSize="sm" opacity={0.9}>
                                Engajamento, progresso de aulas e interesse nos cursos.
                            </Text>
                        </Box>
                    </Flex>
                </Container>
            </Box>

            <Container maxW="container.xl" mt="-30px" position="relative" zIndex={1}>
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
                            <TimelineBars title="Engajamento e vendas recentes" points={data.salesTimeline} />
                            <SegmentBars title="Cursos por segmento" items={data.coursesBySegment} />
                        </SimpleGrid>
                        <TopItemsList
                            title="Itens com maior interesse (vendas/engajamento)"
                            items={data.topPurchasedItems}
                            mode="purchases"
                        />
                        <TopItemsList
                            title="Itens em alta por visualizações"
                            items={data.trendingItems}
                            mode="views"
                        />
                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                            <FunnelView title="Funil dos cursos" steps={data.funnel} />
                            <MarketingSourcesList title="Origem do tráfego" sources={data.acquisitionSources} />
                        </SimpleGrid>
                    </Flex>
                )}
                <Flex align="center" gap={2} mt={5} color="fg.muted">
                    <Icon as={LuChartNoAxesCombined} />
                    <Text fontSize="xs">Dados filtrados para os seus cursos e seus sinais de engajamento recentes.</Text>
                </Flex>
            </Container>
        </Box>
    );
}
