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

function getMetricsErrorMessage(error: unknown) {
    const rawMessage = error instanceof Error ? error.message : "";
    const message = rawMessage.toLowerCase();

    if (message.includes("failed-precondition") || message.includes("requires an index") || message.includes("index")) {
        return {
            title: "Não foi possível carregar as métricas (índice do Firestore)",
            description:
                "Algumas consultas exigem índices compostos no Firestore. Finalize a criação dos índices e tente novamente.",
        };
    }

    if (message.includes("permission") || message.includes("permissions") || message.includes("missing or insufficient")) {
        return {
            title: "Não foi possível carregar as métricas (permissão)",
            description:
                "As regras do Firestore bloquearam parte das consultas. Verifique as regras de leitura para usuários administradores.",
        };
    }

    if (message.includes("unavailable") || message.includes("network") || message.includes("offline")) {
        return {
            title: "Não foi possível carregar as métricas (rede)",
            description: "Falha de conexão com o backend. Verifique sua rede e tente novamente.",
        };
    }

    return {
        title: "Não foi possível carregar as métricas",
        description:
            "Erro inesperado ao consultar o backend. Se as coleções estiverem vazias, a tela deve abrir com valores zerados; este erro indica falha de consulta.",
    };
}

export default function AdminMetricsPage() {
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
    const metricsErrorCopy = getMetricsErrorMessage(metricsQueryError);

    useEffect(() => {
        if (!isAuditError || !showAuditErrorToast) return;

        toaster.error({
            title: "Falha ao carregar auditoria",
            description: auditError instanceof Error ? auditError.message : "Verifique regras/índices do Firestore.",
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
                        <Text fontWeight="700" mb={2}>{metricsErrorCopy.title}</Text>
                        <Text fontSize="sm" color="fg.muted" mb={4}>
                            {metricsErrorCopy.description}
                        </Text>
                        {metricsQueryError instanceof Error && (
                            <Text fontSize="xs" color="fg.muted" mb={4}>
                                Detalhe técnico: {metricsQueryError.message}
                            </Text>
                        )}
                        <Button px={4} borderRadius="xl" onClick={() => void refetch()}>
                            <Icon as={LuRefreshCw} mr={2} px={4} /> Tentar novamente
                        </Button>
                    </Box>
                ) : data ? (
                    <Flex direction="column" gap={4}>
                        {data.degradedSections && data.degradedSections.length > 0 && (
                            <Box bg="orange.50" border="1px solid" borderColor="orange.200" borderRadius="xl" p={4}>
                                <Text fontWeight="700" color="orange.800" mb={1}>
                                    Modo de degradação ativo
                                </Text>
                                <Text fontSize="sm" color="orange.700">
                                    Algumas consultas falharam (índice/permissão), mas exibimos os blocos restantes com dados parciais.
                                </Text>
                                <Text fontSize="xs" color="orange.700" mt={1}>
                                    Alguns blocos estão temporariamente indisponíveis. Você pode continuar usando o painel normalmente.
                                </Text>
                            </Box>
                        )}

                        <Tabs.Root defaultValue="overview" variant="line">
                            <Tabs.List bg="bg.surface" borderRadius="xl" p={1}>
                                <Tabs.Trigger value="overview" px={4} py={2} borderRadius="lg">Visão Geral</Tabs.Trigger>
                                <Tabs.Trigger value="audit" px={4} py={2} borderRadius="lg">Auditoria</Tabs.Trigger>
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
                                        <TimelineBars title="Movimentação de vendas" points={data.salesTimeline} />
                                        <SegmentBars title="Vendas por segmento" items={data.salesBySegment} valueLabel="currency" />
                                        <SegmentBars title="Cursos por segmento" items={data.coursesBySegment} />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4} alignItems="start">
                                        <SegmentBars title="Recursos por segmento" items={data.resourcesBySegment} />
                                        <TopItemsList
                                            title="Item mais comprado por região/segmento"
                                            items={data.topRegionItems}
                                            mode="purchases"
                                        />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4} alignItems="start">
                                        <TopItemsList
                                            title="Itens com mais intenção de compra"
                                            items={data.topPurchasedItems}
                                            mode="purchases"
                                        />
                                        <TopItemsList
                                            title="Produtos mais visualizados"
                                            items={data.trendingItems}
                                            mode="views"
                                        />
                                    </SimpleGrid>

                                    <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                                        <FunnelView title="Funil de conversão" steps={data.funnel} />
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
