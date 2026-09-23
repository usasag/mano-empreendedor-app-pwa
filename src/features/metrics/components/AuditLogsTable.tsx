"use client";

import { Box, Flex, Text, Badge, Button, Input, Grid } from "@chakra-ui/react";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import type { AuditLogFilters, AuditLogRow } from "@/features/metrics/types";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

type Translate = (key: string, values?: Record<string, string | number>) => string;

function resolveLabel(t: Translate, key: string, fallback: string): string {
    const label = t(key);
    return label === key ? fallback : label;
}

const ACTION_OPTIONS = [
    "USER_LOGIN",
    "USER_REGISTERED",
    "PURCHASE_INTENT",
    "PRODUCT_VIEWED",
    "COURSE_ENROLLED",
    "LESSON_COMPLETED",
    "STORE_STATUS_UPDATED",
    "COURSE_STATUS_UPDATED",
    "SESSION_CLEANUP",
];

const ENTITY_OPTIONS = [
    "user",
    "store",
    "product",
    "course",
    "lesson",
    "session",
    "system",
];

interface AuditLogsTableProps {
    rows: AuditLogRow[];
    total: number;
    filters: AuditLogFilters;
    onFiltersChange: (next: AuditLogFilters) => void;
    loading?: boolean;
    loadingMore?: boolean;
    hasMore?: boolean;
    onLoadMore?: () => void;
}

function formatDate(value: Date | null) {
    if (!value) return "-";
    return new Intl.DateTimeFormat("pt-BR", {
        day: "2-digit",
        month: "2-digit",
        year: "numeric",
        hour: "2-digit",
        minute: "2-digit",
    }).format(value);
}

function exportToCsv(rows: AuditLogRow[], t: Translate) {
    const notInformed = t("metrics.auditLogs.notInformed");
    const headers = ["data_hora", "acao", "entidade", "nome_entidade", "usuario", "regiao"];
    const lines = rows.map((row) => [
        row.timestamp?.toISOString() || "",
        resolveLabel(t, `metrics.auditLogs.actions.${row.action}`, row.action),
        resolveLabel(t, `metrics.auditLogs.entities.${row.entityType}`, row.entityType),
        row.entityName || notInformed,
        row.userName || row.userId || "",
        row.region || "",
    ]);

    const csv = [headers, ...lines]
        .map((line) => line.map((value) => `"${String(value).replace(/"/g, '""')}"`).join(","))
        .join("\n");

    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `audit-logs-${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
}

export function AuditLogsTable({
    rows,
    total,
    filters,
    onFiltersChange,
    loading,
    loadingMore,
    hasMore,
    onLoadMore,
}: AuditLogsTableProps) {
    const { t } = useLanguage();
    const actionLabel = (action: string) => resolveLabel(t, `metrics.auditLogs.actions.${action}`, action);
    const entityLabel = (entity: string) => resolveLabel(t, `metrics.auditLogs.entities.${entity}`, entity);
    const notInformed = t("metrics.auditLogs.notInformed");
    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Flex direction="column" gap={3} mb={3}>
                <Text fontWeight="700">{t("metrics.auditLogs.title", { total })}</Text>
                <Flex gap={2} wrap="wrap" w="full">
                    <NativeSelectRoot size="sm" minW="150px">
                        <NativeSelectField
                            value={filters.action || ""}
                            onChange={(e) => onFiltersChange({ ...filters, action: e.currentTarget.value || undefined })}
                        >
                            <option value="">{t("metrics.auditLogs.allActions")}</option>
                            {ACTION_OPTIONS.map((action) => (
                                <option key={action} value={action}>{actionLabel(action)}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <NativeSelectRoot size="sm" minW="140px">
                        <NativeSelectField
                            value={filters.entityType || ""}
                            onChange={(e) => onFiltersChange({ ...filters, entityType: e.currentTarget.value || undefined })}
                        >
                            <option value="">{t("metrics.auditLogs.allEntities")}</option>
                            {ENTITY_OPTIONS.map((entity) => (
                                <option key={entity} value={entity}>{entityLabel(entity)}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <Input
                        size="sm"
                        minW="220px"
                        px={4}
                        flex={{ base: "1", md: "0 1 260px" }}
                        placeholder={t("metrics.auditLogs.searchPlaceholder")}
                        value={filters.search || ""}
                        onChange={(e) => onFiltersChange({ ...filters, search: e.currentTarget.value || undefined })}
                    />
                    <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => exportToCsv(rows, t)}>
                        {t("metrics.auditLogs.exportCsv")}
                    </Button>
                </Flex>
            </Flex>

            {loading ? (
                <Text fontSize="sm" color="fg.muted">{t("metrics.auditLogs.loading")}</Text>
            ) : rows.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">{t("metrics.auditLogs.empty")}</Text>
            ) : (
                <Flex direction="column" gap={2}>
                    {rows.map((row) => (
                        <Grid
                            key={row.id}
                            gap={3}
                            alignItems="center"
                            gridTemplateColumns={{ base: "1fr", lg: "1.1fr 1fr 1fr auto" }}
                            border="1px solid"
                            borderColor="border.default"
                            borderRadius="lg"
                            p={3}
                        >
                            <Flex direction="column" minW="180px">
                                <Text fontSize="xs" color="fg.muted">{formatDate(row.timestamp)}</Text>
                                <Text fontSize="sm" fontWeight="700">{actionLabel(row.action)}</Text>
                            </Flex>

                            <Flex direction="column" minW="160px">
                                <Text fontSize="xs" color="fg.muted">{t("metrics.auditLogs.entity")}</Text>
                                <Text fontSize="sm">{entityLabel(row.entityType)} · {row.entityName || notInformed}</Text>
                            </Flex>

                            <Flex direction="column" minW="140px">
                                <Text fontSize="xs" color="fg.muted">{t("metrics.auditLogs.user")}</Text>
                                <Text fontSize="sm">{row.userName || row.userId || notInformed}</Text>
                            </Flex>

                            {row.region ? (
                                <Flex justify={{ base: "start", lg: "end" }}>
                                    <Badge colorPalette="blue" borderRadius="full" px={2} py={1} fontSize="xs">
                                        {row.region}
                                    </Badge>
                                </Flex>
                            ) : null}
                        </Grid>
                    ))}
                </Flex>
            )}

            <Flex justify="center" mt={4}>
                <Button
                    size="sm"
                    variant="outline"
                    onClick={onLoadMore}
                    disabled={!hasMore}
                    loading={loadingMore}
                    px={4}
                    borderRadius="xl"
                >
                    {hasMore ? t("metrics.auditLogs.loadMore") : t("metrics.auditLogs.endOfResults")}
                </Button>
            </Flex>
        </Box>
    );
}
