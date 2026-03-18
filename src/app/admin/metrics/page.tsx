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

export default function AdminMetricsPage() {
    const { loading, initialized } = useRequireRole(["administrador"]);
    const [filters, setFilters] = useState<MetricsFilters>({ periodDays: 30 });
    const [auditFilters, setAuditFilters] = useState<AuditLogFilters>({ periodDays: 30 });
    const [cleaningSessions, setCleaningSessions] = useState(false);

    const { data, isLoading, refetch, isFetching } = useAdminDashboardMetrics(filters);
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

    const metricsError = !isLoading && !data;

    useEffect(() => {
        if (!isAuditError || !showAuditErrorToast) return;

        toaster.error({
            title: "Falha ao carregar auditoria",
            description: auditError instanceof Error ? auditError.message : "Verifique regras/indices do Firestore.",
        });
        setShowAuditErrorToast(false);
    }, [isAuditError, showAuditErrorToast, auditError]);

    useEffect(() => {
        setShowAuditErrorToast(true);
    }, [auditFilters]);

    const handleCleanupSessions = async (dryRun: boolean) => {
        try {
            setCleaningSessions(true);
            const user = auth.currentUser;
            if (!user) {
                toaster.error({ title: "Sessão expirada. Faça login novamente." });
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
                toaster.error({ title: data.error || "Falha ao limpar sessões" });
                return;
            }

            toaster.success({
                title: dryRun
                    ? `Dry-run: ${data.staleCount || 0} sessões expiradas`
                    : `Sessões limpas: ${data.deletedCount || 0}`,
            });
            void refetch();
        } catch {
            toaster.error({ title: "Erro ao executar limpeza de sessões" });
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
                                <Text fontSize="2xl" fontWeight="800">Métricas da Plataforma</Text>
                                <Text fontSize="sm" opacity={0.9}>
                                    Auditoria, vendas, engajamento e acessos em tempo real.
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
                                <Icon as={LuRefreshCw} mr={2} /> Atualizar
                            </Button>
                            <Button
                                variant="outline"
                                colorPalette="whiteAlpha"
                                borderRadius="xl"
                                px={4}
                                onClick={() => void handleCleanupSessions(true)}
                                loading={cleaningSessions}
                            >
                                Dry-run Sessões
                            </Button>
                            <Button
                                variant="outline"
                                colorPalette="whiteAlpha"
                                borderRadius="xl"
                                px={4}
                                onClick={() => void handleCleanupSessions(false)}
                                loading={cleaningSessions}
                            >
                                Limpar Sessões
                            </Button>
                        </Flex>
                    </Flex>
                </Container>
            </Box>

            <Container maxW="container.xl" mt="-30px" position="relative" zIndex={1}>
                {isLoading ? (
                    <Flex justify="center" py={20}>
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : metricsError ? (
                    <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={6}>
                        <Text fontWeight="700" mb={2}>Não foi possível carregar as métricas</Text>
                        <Text fontSize="sm" color="fg.muted" mb={4}>
                            Isso geralmente acontece por indice ainda em criacao ou permissao do Firestore.
                        </Text>
                        <Button onClick={() => void refetch()}>
                            <Icon as={LuRefreshCw} mr={2} /> Tentar novamente
                        </Button>
                    </Box>
                ) : data ? (
                    <Flex direction="column" gap={4}>
                        <Tabs.Root defaultValue="overview" variant="line">
                            <Tabs.List bg="bg.surface" borderRadius="xl" p={1}>
                                <Tabs.Trigger value="overview">Visão Geral</Tabs.Trigger>
                                <Tabs.Trigger value="audit">Auditoria</Tabs.Trigger>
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
                                        <TimelineBars title="Movimentacao de vendas" points={data.salesTimeline} />
                                        <SegmentBars title="Vendas por segmento" items={data.salesBySegment} valueLabel="currency" />
                                        <SegmentBars title="Cursos por segmento" items={data.coursesBySegment} />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                                        <SegmentBars title="Recursos por segmento" items={data.resourcesBySegment} />
                                        <TopItemsList
                                            title="Item mais comprado por região/segmento"
                                            items={data.topRegionItems}
                                            mode="purchases"
                                        />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                                        <TopItemsList
                                            title="Lojas com mais vendas (intenção)"
                                            items={data.topPurchasedItems}
                                            mode="purchases"
                                        />
                                        <TopItemsList
                                            title="Itens em alta (visualizações)"
                                            items={data.trendingItems}
                                            mode="views"
                                        />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                                        <FunnelView title="Funil de conversao" steps={data.funnel} />
                                        <MarketingSourcesList title="Aquisição por origem (UTM)" sources={data.acquisitionSources} />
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
