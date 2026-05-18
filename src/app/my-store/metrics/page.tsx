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

export default function MyStoreMetricsPage() {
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
    const approvedStore = userStores.find((s) => s.status === "approved");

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
                                <Button variant="ghost" size="sm" color="white" _hover={{ bg: "whiteAlpha.200" }}>
                                    <Icon as={LuArrowLeft} mr={2} />
                                </Button>
                            </Link>
                            <Icon as={LuChartNoAxesCombined} boxSize="28px" />
                            <Box>
                                <Text fontSize="2xl" fontWeight="800">Métricas</Text>
                                <Text fontSize="sm" opacity={0.9}>
                                    Acompanhe desempenho de vendas e visualizações.
                                </Text>
                            </Box>
                        </Flex>
                    </Container>
                </Box>
                <Container maxW="container.md" py={12}>
                    <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl">
                        <Icon as={LuStore} boxSize="48px" color="fg.muted" mb={4} />
                        <Text fontSize="lg" fontWeight="600" mb={2}>
                            Loja não encontrada
                        </Text>
                        <Text color="fg.muted" mb={6}>
                            Você precisa ter uma loja aprovada para acessar as métricas.
                        </Text>
                        <Link href="/my-store">
                            <Button colorPalette="green" bg="brand.secondary">
                                Voltar para Minha Loja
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
                                <Button variant="ghost" size="sm" color="white" _hover={{ bg: "whiteAlpha.200" }}>
                                    <Icon as={LuArrowLeft} mr={2} />
                                </Button>
                            </Link>
                            <Icon as={LuChartNoAxesCombined} boxSize="28px" />
                            <Box>
                                <Text fontSize="2xl" fontWeight="800">Métricas</Text>
                            </Box>
                        </Flex>
                    </Container>
                </Box>
                <Container maxW="container.md" py={12}>
                    <Box textAlign="center" bg="bg.surface" p={8} borderRadius="xl">
                        <Text fontSize="lg" fontWeight="600" mb={2}>
                            Erro ao carregar métricas
                        </Text>
                        <Text color="fg.muted" mb={6}>
                            Tente novamente mais tarde.
                        </Text>
                        <Link href="/my-store">
                            <Button variant="outline">
                                Voltar para Minha Loja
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
                        <Icon as={LuStore} boxSize="28px" />
                        <Box>
                            <Text fontSize="2xl" fontWeight="800">Métricas da Minha Loja</Text>
                            <Text fontSize="sm" opacity={0.9}>
                                Acompanhe desempenho de vendas, visualizações e relevância.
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
                            {data.cards.slice(0, 3).map((metric) => (
                                <MetricCard key={metric.id} metric={metric} />
                            ))}
                        </SimpleGrid>
                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                            <TimelineBars title="Movimentação da loja (30 dias)" points={data.salesTimeline} />
                            <SegmentBars title="Vendas por segmento da loja" items={data.salesBySegment} valueLabel="currency" />
                        </SimpleGrid>
                        <TopItemsList
                            title="Itens com maior intenção de compra"
                            items={data.topPurchasedItems}
                            mode="purchases"
                        />
                        <TopItemsList
                            title="Itens mais visualizados"
                            items={data.trendingItems}
                            mode="views"
                        />
                        <SimpleGrid columns={{ base: 1, lg: 2 }} gap={4}>
                            <FunnelView title="Funil da loja" steps={data.funnel} />
                            <MarketingSourcesList title="Origem do tráfego" sources={data.acquisitionSources} />
                        </SimpleGrid>
                    </Flex>
                )}
                <Flex align="center" gap={2} mt={5} color="fg.muted">
                    <Icon as={LuChartNoAxesCombined} />
                    <Text fontSize="xs">Dados filtrados para a sua loja principal e suas intenções de compra.</Text>
                </Flex>
            </Container>
        </Box>
    );
}
