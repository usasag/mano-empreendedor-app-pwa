"use client";

import { Box, Flex, Text } from "@chakra-ui/react";
import type { TimeSeriesPoint } from "@/features/metrics/types";

interface TimelineBarsProps {
    title: string;
    points: TimeSeriesPoint[];
}

function formatCurrency(value: number) {
    return new Intl.NumberFormat("pt-BR", {
        style: "currency",
        currency: "BRL",
        maximumFractionDigits: 0,
    }).format(value);
}

export function TimelineBars({ title, points }: TimelineBarsProps) {
    const recent = points.slice(-10);
    const max = recent.reduce((acc, item) => Math.max(acc, item.value), 1);

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Text fontWeight="700" mb={3}>{title}</Text>
            {recent.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">Sem dados no período.</Text>
            ) : (
                <Flex align="end" gap={2} h="180px">
                    {recent.map((point) => {
                        const height = Math.max(12, Math.round((point.value / max) * 100));
                        return (
                            <Flex key={point.date} direction="column" align="center" flex="1" minW={0}>
                                <Text fontSize="2xs" color="fg.muted" lineClamp={1}>
                                    {formatCurrency(point.value)}
                                </Text>
                                <Box
                                    mt={1}
                                    w="100%"
                                    maxW="32px"
                                    h={`${height}%`}
                                    bg="brand.secondary"
                                    borderRadius="8px 8px 4px 4px"
                                />
                                <Text fontSize="2xs" color="fg.muted" mt={1}>
                                    {point.date.slice(5)}
                                </Text>
                            </Flex>
                        );
                    })}
                </Flex>
            )}
        </Box>
    );
}
