"use client";

import { Box, Flex, Text } from "@chakra-ui/react";
import type { SegmentMetric } from "@/features/metrics/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface SegmentBarsProps {
    title: string;
    items: SegmentMetric[];
    valueLabel?: "count" | "currency";
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: 0,
    }).format(value);
}

export function SegmentBars({ title, items, valueLabel = "count" }: SegmentBarsProps) {
    const { t } = useLanguage();
    const max = items.reduce((acc, item) => Math.max(acc, item.value || item.count), 1);

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={5} alignSelf="start">
            <Text fontWeight="700" mb={3}>{title}</Text>
            {items.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">{t("metrics.segment.empty")}</Text>
            ) : (
                <Flex direction="column" gap={3}>
                    {items.slice(0, 8).map((item) => {
                        const metric = item.value || item.count;
                        const width = Math.max(8, Math.round((metric / max) * 100));
                        return (
                            <Box key={item.segment}>
                                <Flex justify="space-between" mb={1}>
                                    <Text fontSize="sm" fontWeight="600" lineClamp={1}>{item.segment}</Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {valueLabel === "currency"
                                            ? formatCurrency(item.value || 0)
                                            : item.count}
                                    </Text>
                                </Flex>
                                <Box h="8px" borderRadius="full" bg="bg.panel" overflow="hidden">
                                    <Box h="100%" w={`${width}%`} bg="brand.primary" borderRadius="full" />
                                </Box>
                            </Box>
                        );
                    })}
                </Flex>
            )}
        </Box>
    );
}
