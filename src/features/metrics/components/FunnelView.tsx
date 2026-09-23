"use client";

import { Box, Flex, Text, Badge } from "@chakra-ui/react";
import type { FunnelStepMetric } from "@/features/metrics/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface FunnelViewProps {
    title: string;
    steps: FunnelStepMetric[];
}

export function FunnelView({ title, steps }: FunnelViewProps) {
    const { t } = useLanguage();
    const max = steps.reduce((acc, step) => Math.max(acc, step.count), 1);

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Text fontWeight="700" mb={3}>{title}</Text>
            {steps.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">{t("metrics.funnel.empty")}</Text>
            ) : (
                <Flex direction="column" gap={2}>
                    {steps.map((step) => {
                        const width = Math.max(12, Math.round((step.count / max) * 100));
                        return (
                            <Box key={step.id}>
                                <Flex justify="space-between" align="center" mb={1}>
                                    <Text fontSize="sm" fontWeight="600">{step.label}</Text>
                                    <Flex gap={2} align="center">
                                        <Text fontSize="xs" color="fg.muted">{step.count}</Text>
                                        <Badge colorPalette="teal" borderRadius="full">
                                            {step.conversionFromPrevious}%
                                        </Badge>
                                    </Flex>
                                </Flex>
                                <Box h="8px" bg="bg.panel" borderRadius="full" overflow="hidden">
                                    <Box h="100%" w={`${width}%`} bg="brand.secondary" borderRadius="full" />
                                </Box>
                            </Box>
                        );
                    })}
                </Flex>
            )}
        </Box>
    );
}
