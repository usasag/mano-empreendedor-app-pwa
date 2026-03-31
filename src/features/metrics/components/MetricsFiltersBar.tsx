"use client";

import { Box, Flex, Text, Button, Input } from "@chakra-ui/react";
import type { MetricsFilters } from "@/features/metrics/types";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { CATEGORIES, COURSE_CATEGORIES, RESOURCE_CATEGORIES } from "@/lib/constants";

interface MetricsFiltersBarProps {
    filters: MetricsFilters;
    onChange: (next: MetricsFilters) => void;
    showSearch?: boolean;
    search?: string;
    onSearchChange?: (value: string) => void;
}

const PERIOD_OPTIONS: Array<{ label: string; value: 7 | 30 | 90 }> = [
    { label: "7 dias", value: 7 },
    { label: "30 dias", value: 30 },
    { label: "90 dias", value: 90 },
];

const REGION_OPTIONS = [
    "1ª Região",
    "2ª Região",
    "3ª Região",
    "4ª Região",
    "5ª Região",
    "6ª Região",
    "7ª Região",
    "8ª Região",
    "9ª Região",
    "10ª Região",
    "11ª Região",
    "12ª Região",
    "13ª Região",
    "14ª Região",
    "15ª Região",
    "16ª Região",
    "17ª Região",
    "18ª Região",
];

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
    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Flex gap={3} wrap="wrap" align="end">
                <Box minW="140px">
                    <Text fontSize="xs" color="fg.muted" mb={1}>Período</Text>
                    <Flex gap={2}>
                        {PERIOD_OPTIONS.map((option) => (
                            <Button
                                key={option.value}
                                size="sm"
                                px={4}
                                borderRadius="xl"
                                variant={filters.periodDays === option.value ? "solid" : "outline"}
                                bg={filters.periodDays === option.value ? "brand.primary" : undefined}
                                color={filters.periodDays === option.value ? "white" : undefined}
                                onClick={() => onChange({ ...filters, periodDays: option.value })}
                            >
                                {option.label}
                            </Button>
                        ))}
                    </Flex>
                </Box>

                <Box minW="180px">
                    <Text fontSize="xs" color="fg.muted" mb={1}>Região</Text>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField
                            value={filters.region || ""}
                            onChange={(e) => onChange({ ...filters, region: e.currentTarget.value || undefined })}
                        >
                            <option value="">Todas</option>
                            {REGION_OPTIONS.map((region) => (
                                <option key={region} value={region}>{region}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                </Box>

                <Box minW="180px">
                    <Text fontSize="xs" color="fg.muted" mb={1}>Categoria</Text>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField
                            value={filters.category || ""}
                            onChange={(e) => onChange({ ...filters, category: e.currentTarget.value || undefined })}
                        >
                            <option value="">Todas</option>
                            {CATEGORY_OPTIONS.map((category) => (
                                <option key={category} value={category}>{category}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                </Box>

                {showSearch && onSearchChange && (
                    <Box minW="220px" flex="1">
                        <Text fontSize="xs" color="fg.muted" mb={1}>Busca</Text>
                        <Input
                            size="sm"
                            px={4}
                            value={search || ""}
                            onChange={(e) => onSearchChange(e.currentTarget.value)}
                            placeholder="Buscar ação, entidade ou usuário"
                            borderRadius="xl"
                            fontSize={4}
                        />
                    </Box>
                )}
            </Flex>
        </Box>
    );
}
