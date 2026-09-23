"use client";

import { Box, Flex, Text, Button, Input } from "@chakra-ui/react";
import type { MetricsFilters } from "@/features/metrics/types";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { CATEGORIES, COURSE_CATEGORIES, RESOURCE_CATEGORIES } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { USER_REGION_OPTIONS } from "@/lib/constants";

interface MetricsFiltersBarProps {
    filters: MetricsFilters;
    onChange: (next: MetricsFilters) => void;
    showSearch?: boolean;
    search?: string;
    onSearchChange?: (value: string) => void;
}

const PERIOD_OPTIONS: Array<7 | 30 | 90> = [7, 30, 90];

// Derived from the single list, not a copy of it. The copy had already
// drifted: it was missing the 19ª Região, so that segment was unreachable
// in the admin metrics while its data was being recorded.
const REGION_OPTIONS = USER_REGION_OPTIONS;

const CATEGORY_OPTIONS = Array.from(
    new Set([...CATEGORIES, ...COURSE_CATEGORIES, ...RESOURCE_CATEGORIES])
).sort((a, b) => a.localeCompare(b, "pt-BR"));

export function MetricsFiltersBar({
    filters,
    onChange,
    showSearch,
    search,
    onSearchChange,
}: MetricsFiltersBarProps) {
    const { t } = useLanguage();
    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Flex gap={3} wrap="wrap" align="end">
                <Box minW="140px">
                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("metrics.filters.period")}</Text>
                    <Flex gap={2}>
                        {PERIOD_OPTIONS.map((option) => (
                            <Button
                                key={option}
                                size="sm"
                                px={4}
                                borderRadius="xl"
                                variant={filters.periodDays === option ? "solid" : "outline"}
                                bg={filters.periodDays === option ? "brand.primary" : undefined}
                                color={filters.periodDays === option ? "white" : undefined}
                                onClick={() => onChange({ ...filters, periodDays: option })}
                            >
                                {t("metrics.filters.periodDays", { count: option })}
                            </Button>
                        ))}
                    </Flex>
                </Box>

                <Box minW="180px">
                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("metrics.filters.region")}</Text>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField
                            value={filters.region || ""}
                            onChange={(e) => onChange({ ...filters, region: e.currentTarget.value || undefined })}
                        >
                            <option value="">{t("metrics.filters.all")}</option>
                            {REGION_OPTIONS.map((region) => (
                                <option key={region} value={region}>{region}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                </Box>

                <Box minW="180px">
                    <Text fontSize="xs" color="fg.muted" mb={1}>{t("metrics.filters.category")}</Text>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField
                            value={filters.category || ""}
                            onChange={(e) => onChange({ ...filters, category: e.currentTarget.value || undefined })}
                        >
                            <option value="">{t("metrics.filters.all")}</option>
                            {CATEGORY_OPTIONS.map((category) => (
                                <option key={category} value={category}>{category}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                </Box>

                {showSearch && onSearchChange && (
                    <Box minW="220px" flex="1">
                        <Text fontSize="xs" color="fg.muted" mb={1}>{t("metrics.filters.search")}</Text>
                        <Input
                            size="sm"
                            px={4}
                            value={search || ""}
                            onChange={(e) => onSearchChange(e.currentTarget.value)}
                            placeholder={t("metrics.filters.searchPlaceholder")}
                            borderRadius="xl"
                            fontSize={4}
                        />
                    </Box>
                )}
            </Flex>
        </Box>
    );
}
