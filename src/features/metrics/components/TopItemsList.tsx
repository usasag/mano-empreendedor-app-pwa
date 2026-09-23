"use client";

import { Box, Flex, Text, Badge } from "@chakra-ui/react";
import type { TopItemMetric } from "@/features/metrics/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface TopItemsListProps {
    title: string;
    items: TopItemMetric[];
    mode: "purchases" | "views";
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: 0,
    }).format(value);
}

export function TopItemsList({ title, items, mode }: TopItemsListProps) {
    const { t } = useLanguage();
    const metricLabel = mode === "views" ? t("metrics.topItems.views") : t("metrics.topItems.purchases");

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={5} alignSelf="start">
            <Text fontWeight="700" mb={1}>{title}</Text>
            <Text fontSize="xs" color="fg.muted" mb={3}>{t("metrics.topItems.rankingSubtitle")}</Text>
            {items.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">{t("metrics.topItems.empty")}</Text>
            ) : (
                <Flex direction="column" gap={3}>
                    {items.map((item, index) => (
                        <Flex key={item.id} align="center" justify="space-between" gap={3}>
                            <Flex align="center" gap={2} minW={0}>
                                <Badge colorPalette="blue" borderRadius="full" minW="24px" textAlign="center" px={2} py={1} fontSize="xs">
                                    {index + 1}
                                </Badge>
                                <Box minW={0}>
                                    <Text fontSize="sm" fontWeight="600" lineClamp={1}>{item.name}</Text>
                                    <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                                        {item.region || "Brasil"}
                                        {item.category ? ` · ${item.category}` : ""}
                                    </Text>
                                </Box>
                            </Flex>
                            <Box textAlign="right">
                                <Text fontSize="sm" fontWeight="700" lineHeight="1.1">
                                    {mode === "purchases" ? item.purchases : item.views} {metricLabel}
                                </Text>
                                <Text fontSize="xs" color="fg.muted">{formatCurrency(item.value)}</Text>
                            </Box>
                        </Flex>
                    ))}
                </Flex>
            )}
        </Box>
    );
}
