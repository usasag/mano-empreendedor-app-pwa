"use client";

import { Box, Flex, Text, Badge } from "@chakra-ui/react";
import type { MarketingSourceMetric } from "@/features/metrics/types";

interface MarketingSourcesListProps {
    title: string;
    sources: MarketingSourceMetric[];
}

export function MarketingSourcesList({ title, sources }: MarketingSourcesListProps) {
    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Text fontWeight="700" mb={3}>{title}</Text>
            {sources.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">Sem atribuição UTM no período.</Text>
            ) : (
                <Flex direction="column" gap={2}>
                    {sources.slice(0, 8).map((item, index) => (
                        <Flex key={item.source} justify="space-between" align="center" gap={3}>
                            <Flex align="center" gap={2}>
                                <Badge colorPalette="blue" borderRadius="full">{index + 1}</Badge>
                                <Text fontSize="sm" fontWeight="600">{item.source}</Text>
                            </Flex>
                            <Text fontSize="sm" color="fg.muted">{item.count}</Text>
                        </Flex>
                    ))}
                </Flex>
            )}
        </Box>
    );
}
