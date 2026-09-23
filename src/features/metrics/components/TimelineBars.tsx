"use client";

import { Box, Flex, Text } from "@chakra-ui/react";
import type { TimeSeriesPoint } from "@/features/metrics/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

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

function formatDatePtBr(value: string) {
    const date = new Date(`${value}T00:00:00`);
    if (Number.isNaN(date.getTime())) return value;
    return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
    }).format(date);
}

export function TimelineBars({ title, points }: TimelineBarsProps) {
    const { t } = useLanguage();
    const recent = points.slice(-10);
    const max = recent.reduce((acc, item) => Math.max(acc, item.value), 1);
    const total = recent.reduce((acc, item) => acc + item.value, 0);

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={5} alignSelf="start">
            <Text fontWeight="700" mb={1}>{title}</Text>
            <Text fontSize="xs" color="fg.muted" mb={3}>{t("metrics.timeline.totalInPeriod", { value: formatCurrency(total) })}</Text>
            {recent.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">{t("metrics.timeline.empty")}</Text>
            ) : recent.length === 1 ? (
                <Box border="1px solid" borderColor="border.default" borderRadius="lg" p={3}>
                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("metrics.timeline.date")}</Text>
                    <Text fontSize="sm" fontWeight="600">{formatDatePtBr(recent[0].date)}</Text>
                    <Text fontSize="xs" color="fg.muted" mt={2}>{t("metrics.timeline.value")}</Text>
                    <Text fontSize="sm" fontWeight="700">{formatCurrency(recent[0].value)}</Text>
                </Box>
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
                                    {formatDatePtBr(point.date)}
                                </Text>
                            </Flex>
                        );
                    })}
                </Flex>
            )}
        </Box>
    );
}
