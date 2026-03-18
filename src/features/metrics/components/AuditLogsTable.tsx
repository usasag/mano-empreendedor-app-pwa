"use client";

import { Box, Flex, Text, Badge, Button, Input } from "@chakra-ui/react";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import type { AuditLogFilters, AuditLogRow } from "@/features/metrics/types";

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

function exportToCsv(rows: AuditLogRow[]) {
    const headers = ["timestamp", "action", "entityType", "entityId", "entityName", "userId", "region"];
    const lines = rows.map((row) => [
        row.timestamp?.toISOString() || "",
        row.action,
        row.entityType,
        row.entityId,
        row.entityName || "",
        row.userId || "",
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
    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Flex justify="space-between" align="center" gap={3} wrap="wrap" mb={3}>
                <Text fontWeight="700">Logs de auditoria ({total})</Text>
                <Flex gap={2} wrap="wrap">
                    <NativeSelectRoot size="sm" minW="150px">
                        <NativeSelectField
                            value={filters.action || ""}
                            onChange={(e) => onFiltersChange({ ...filters, action: e.currentTarget.value || undefined })}
                        >
                            <option value="">Todas as acoes</option>
                            <option value="USER_LOGIN">USER_LOGIN</option>
                            <option value="USER_REGISTERED">USER_REGISTERED</option>
                            <option value="PURCHASE_INTENT">PURCHASE_INTENT</option>
                            <option value="PRODUCT_VIEWED">PRODUCT_VIEWED</option>
                            <option value="COURSE_ENROLLED">COURSE_ENROLLED</option>
                            <option value="LESSON_COMPLETED">LESSON_COMPLETED</option>
                            <option value="STORE_STATUS_UPDATED">STORE_STATUS_UPDATED</option>
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <NativeSelectRoot size="sm" minW="140px">
                        <NativeSelectField
                            value={filters.entityType || ""}
                            onChange={(e) => onFiltersChange({ ...filters, entityType: e.currentTarget.value || undefined })}
                        >
                            <option value="">Todas entidades</option>
                            <option value="user">user</option>
                            <option value="store">store</option>
                            <option value="product">product</option>
                            <option value="course">course</option>
                            <option value="lesson">lesson</option>
                            <option value="system">system</option>
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <Input
                        size="sm"
                        minW="220px"
                        placeholder="Buscar"
                        value={filters.search || ""}
                        onChange={(e) => onFiltersChange({ ...filters, search: e.currentTarget.value || undefined })}
                    />
                    <Button size="sm" variant="outline" onClick={() => exportToCsv(rows)}>
                        Exportar CSV
                    </Button>
                </Flex>
            </Flex>

            {loading ? (
                <Text fontSize="sm" color="fg.muted">Carregando logs...</Text>
            ) : rows.length === 0 ? (
                <Text fontSize="sm" color="fg.muted">Sem logs para os filtros atuais.</Text>
            ) : (
                <Flex direction="column" gap={2}>
                    {rows.map((row) => (
                        <Flex
                            key={row.id}
                            gap={3}
                            align="center"
                            justify="space-between"
                            border="1px solid"
                            borderColor="border.default"
                            borderRadius="lg"
                            p={3}
                            wrap="wrap"
                        >
                            <Flex direction="column" minW="180px">
                                <Text fontSize="xs" color="fg.muted">{formatDate(row.timestamp)}</Text>
                                <Text fontSize="sm" fontWeight="700">{row.action}</Text>
                            </Flex>

                            <Flex direction="column" minW="160px">
                                <Text fontSize="xs" color="fg.muted">Entidade</Text>
                                <Text fontSize="sm">{row.entityType} · {row.entityId}</Text>
                            </Flex>

                            <Flex direction="column" minW="140px">
                                <Text fontSize="xs" color="fg.muted">Usuário</Text>
                                <Text fontSize="sm">{row.userId || "-"}</Text>
                            </Flex>

                            <Badge colorPalette="blue" borderRadius="full">
                                {row.region || "Sem região"}
                            </Badge>
                        </Flex>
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
                >
                    {hasMore ? "Carregar mais" : "Fim dos resultados"}
                </Button>
            </Flex>
        </Box>
    );
}
