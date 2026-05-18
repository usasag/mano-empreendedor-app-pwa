"use client";

import { Box, Flex, Text, Badge, Button, Input, Grid } from "@chakra-ui/react";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import type { AuditLogFilters, AuditLogRow } from "@/features/metrics/types";

const ACTION_LABELS: Record<string, string> = {
    USER_LOGIN: "Login de usuário",
    USER_LOGOUT: "Logout de usuário",
    USER_REGISTERED: "Cadastro de usuário",
    USER_PROFILE_COMPLETED: "Perfil concluído",
    USER_ROLE_CHANGED: "Papel de usuário alterado",
    STORE_CREATED: "Loja criada",
    STORE_SUBMITTED: "Loja enviada",
    STORE_STATUS_UPDATED: "Status da loja atualizado",
    STORE_APPROVED: "Loja aprovada",
    STORE_REJECTED: "Loja rejeitada",
    STORE_REVISION_REQUESTED: "Revisão solicitada para loja",
    COURSE_CREATED: "Curso criado",
    COURSE_SUBMITTED: "Curso enviado",
    COURSE_STATUS_UPDATED: "Status do curso atualizado",
    COURSE_APPROVED: "Curso aprovado",
    COURSE_REJECTED: "Curso rejeitado",
    COURSE_REVISION_REQUESTED: "Revisão solicitada para curso",
    PRODUCT_CREATED: "Produto criado",
    PRODUCT_UPDATED: "Produto atualizado",
    PRODUCT_DELETED: "Produto excluído",
    PRODUCT_VIEWED: "Produto visualizado",
    PURCHASE_INTENT: "Intenção de compra",
    COURSE_ENROLLED: "Matrícula em curso",
    LESSON_COMPLETED: "Aula concluída",
    MENTOR_REGISTERED: "Mentor cadastrado",
    MENTORSHIP_REQUESTED: "Mentoria solicitada",
    MENTORSHIP_ACCEPTED: "Mentoria aceita",
    EVENT_CREATED: "Evento criado",
    EVENT_REGISTERED: "Inscrição em evento",
    RESOURCE_CREATED: "Recurso criado",
    RESOURCE_DOWNLOADED: "Recurso baixado",
    SESSION_HEARTBEAT: "Heartbeat de sessão",
    SESSION_CLEANUP: "Limpeza de sessões",
    MARKETING_ATTRIBUTION_CAPTURED: "Atribuição de marketing capturada",
    ERROR: "Erro de sistema",
};

const ENTITY_LABELS: Record<string, string> = {
    user: "Usuário",
    store: "Loja",
    product: "Produto",
    course: "Curso",
    lesson: "Aula",
    enrollment: "Matrícula",
    mentor: "Mentor",
    mentorship: "Mentoria",
    event: "Evento",
    resource: "Recurso",
    session: "Sessão",
    system: "Sistema",
};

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

function exportToCsv(rows: AuditLogRow[]) {
    const headers = ["data_hora", "acao", "entidade", "nome_entidade", "usuario", "regiao"];
    const lines = rows.map((row) => [
        row.timestamp?.toISOString() || "",
        ACTION_LABELS[row.action] || row.action,
        ENTITY_LABELS[row.entityType] || row.entityType,
        row.entityName || "Não informado",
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
    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
            <Flex direction="column" gap={3} mb={3}>
                <Text fontWeight="700">Logs de auditoria ({total})</Text>
                <Flex gap={2} wrap="wrap" w="full">
                    <NativeSelectRoot size="sm" minW="150px">
                        <NativeSelectField
                            value={filters.action || ""}
                            onChange={(e) => onFiltersChange({ ...filters, action: e.currentTarget.value || undefined })}
                        >
                            <option value="">Todas as ações</option>
                            {ACTION_OPTIONS.map((action) => (
                                <option key={action} value={action}>{ACTION_LABELS[action] || action}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <NativeSelectRoot size="sm" minW="140px">
                        <NativeSelectField
                            value={filters.entityType || ""}
                            onChange={(e) => onFiltersChange({ ...filters, entityType: e.currentTarget.value || undefined })}
                        >
                            <option value="">Todas as entidades</option>
                            {ENTITY_OPTIONS.map((entity) => (
                                <option key={entity} value={entity}>{ENTITY_LABELS[entity] || entity}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <Input
                        size="sm"
                        minW="220px"
                        px={4}
                        flex={{ base: "1", md: "0 1 260px" }}
                        placeholder="Buscar"
                        value={filters.search || ""}
                        onChange={(e) => onFiltersChange({ ...filters, search: e.currentTarget.value || undefined })}
                    />
                    <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => exportToCsv(rows)}>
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
                                <Text fontSize="sm" fontWeight="700">{ACTION_LABELS[row.action] || row.action}</Text>
                            </Flex>

                            <Flex direction="column" minW="160px">
                                <Text fontSize="xs" color="fg.muted">Entidade</Text>
                                <Text fontSize="sm">{ENTITY_LABELS[row.entityType] || row.entityType} · {row.entityName || "Não informado"}</Text>
                            </Flex>

                            <Flex direction="column" minW="140px">
                                <Text fontSize="xs" color="fg.muted">Usuário</Text>
                                <Text fontSize="sm">{row.userName || row.userId || "Não informado"}</Text>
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
                    {hasMore ? "Carregar mais" : "Fim dos resultados"}
                </Button>
            </Flex>
        </Box>
    );
}
