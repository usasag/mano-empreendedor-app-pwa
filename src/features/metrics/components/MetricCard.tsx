"use client";

import { Box, Flex, Text, Badge } from "@chakra-ui/react";
import type { DashboardMetricCard } from "@/features/metrics/types";

interface MetricCardProps {
    metric: DashboardMetricCard;
}

export function MetricCard({ metric }: MetricCardProps) {
    const isPositive = metric.trend.percentage >= 0;

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={5}>
            <Text fontSize="xs" color="fg.muted" mb={1}>
                {metric.label}
            </Text>
            <Text fontSize="2xl" fontWeight="800" color="fg.default" mb={2}>
                {metric.value}
            </Text>
            <Flex align="center" justify="space-between" gap={2}>
                <Badge colorPalette={isPositive ? "green" : "red"} borderRadius="full" px={2} py={1} fontSize="xs">
                    {isPositive ? "+" : ""}{metric.trend.percentage}%
                </Badge>
                {metric.hint && (
                    <Text fontSize="xs" color="fg.muted" textAlign="right">
                        {metric.hint}
                    </Text>
                )}
            </Flex>
        </Box>
    );
}
