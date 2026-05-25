"use client";

import { useMemo, useState } from "react";
import { Badge, Box, Button, Flex, Icon, Separator, SimpleGrid, Text } from "@chakra-ui/react";
import { LuActivity, LuCheck, LuClock3, LuDownload, LuX } from "react-icons/lu";
import {
    DrawerBody,
    DrawerCloseTrigger,
    DrawerContent,
    DrawerHeader,
    DrawerRoot,
    DrawerTitle,
} from "@/components/ui/drawer";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { formatDateTime } from "./shared/format";

export interface AdminActivityItem {
    id: string;
    action: string;
    entityType: string;
    entityId: string;
    entityName?: string;
    status?: string;
    reason?: string;
    actor?: string;
    source?: string;
    timestamp?: Date | null;
    fromStatus?: string;
    toStatus?: string;
    rawMetadata?: Record<string, unknown>;
    rawContext?: Record<string, unknown>;
}

interface AdminRecentActivityTabProps {
    activities: AdminActivityItem[];
    approvalsAndRejections: AdminActivityItem[];
    periodDays: 7 | 30 | 90;
    actionFilter: string;
    entityFilter: string;
    approvalPage: number;
    activityPage: number;
    onPeriodDaysChange: (value: 7 | 30 | 90) => void;
    onActionFilterChange: (value: string) => void;
    onEntityFilterChange: (value: string) => void;
    onApprovalPageChange: (value: number) => void;
    onActivityPageChange: (value: number) => void;
}

const PAGE_SIZE = 12;

const ACTION_LABELS: Record<string, string> = {
    STORE_CREATED: "Cadastro de loja",
    STORE_APPROVED: "Aprovação de loja",
    STORE_REJECTED: "Rejeição de loja",
    STORE_REVISION_REQUESTED: "Solicitação de revisão de loja",
    STORE_STATUS_UPDATED: "Atualização de status da loja",
    COURSE_CREATED: "Cadastro de curso",
    COURSE_APPROVED: "Aprovação de curso",
    COURSE_REJECTED: "Rejeição de curso",
    COURSE_REVISION_REQUESTED: "Solicitação de revisão de curso",
    COURSE_STATUS_UPDATED: "Atualização de status do curso",
    PRODUCT_CREATED: "Cadastro de produto",
    PRODUCT_APPROVED: "Aprovação de produto",
    PRODUCT_REJECTED: "Rejeição de produto",
    PRODUCT_STATUS_UPDATED: "Atualização de status do produto",
    ENROLLMENT_CREATED: "Solicitação de matrícula",
    ENROLLMENT_APPROVED: "Matrícula aprovada",
    ENROLLMENT_REJECTED: "Matrícula rejeitada",
    MENTORSHIP_REQUEST_CREATED: "Solicitação de mentoria",
    MENTORSHIP_REQUEST_ACCEPTED: "Mentoria aceita",
    MENTORSHIP_REQUEST_REJECTED: "Mentoria rejeitada",
    TICKET_CREATED: "Abertura de ticket",
    TICKET_STATUS_UPDATED: "Atualização de ticket",
    TICKET_MESSAGE_CREATED: "Mensagem em ticket",
    EVENT_CREATED: "Cadastro de evento",
    EVENT_UPDATED: "Atualização de evento",
    EVENT_DELETED: "Remoção de evento",
    RESOURCE_CREATED: "Cadastro de recurso",
    RESOURCE_UPDATED: "Atualização de recurso",
    RESOURCE_DELETED: "Remoção de recurso",
    ROLE_CHANGED: "Mudança de função",
    NEW_REVIEW: "Nova avaliação",
    PURCHASE_INTENT: "Intenção de compra",
};

const ENTITY_LABELS: Record<string, string> = {
    store: "Loja",
    stores: "Lojas",
    product: "Produto",
    products: "Produtos",
    course: "Curso",
    courses: "Cursos",
    user: "Usuário",
    users: "Usuários",
    ticket: "Ticket",
    support_ticket: "Ticket de suporte",
    event: "Evento",
    events: "Eventos",
    resource: "Recurso",
    resources: "Recursos",
    mentor: "Mentor",
    mentors: "Mentores",
    mentorship_request: "Solicitação de mentoria",
    mentorship_requests: "Solicitações de mentoria",
    review: "Avaliação",
    reviews: "Avaliações",
    purchase: "Compra",
    purchases: "Compras",
    enrollment: "Matrícula",
    enrollments: "Matrículas",
};

const SOURCE_LABELS: Record<string, string> = {
    admin: "Painel administrativo",
    system: "Sistema",
    app: "Aplicativo",
    web: "Web",
    mobile: "Mobile",
    "marketplace.register": "Registro em marketplace",
    "marketplace.review": "Revisão em marketplace",
    "marketplace.product": "Gestão de produto no marketplace",
    "course.register": "Registro de curso",
    "course.review": "Revisão de curso",
    "mentorship.request": "Solicitação de mentoria",
    "support.ticket": "Atendimento de suporte",
};

function toTitlePtBr(raw: string): string {
    const spaced = raw.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[._-]+/g, " ").trim().toLowerCase();
    if (!spaced) return "-";
    return spaced.replace(/\b\w/g, (char) => char.toUpperCase());
}

function actionLabel(action: string): string {
    return action ? (ACTION_LABELS[action] || toTitlePtBr(action)) : "-";
}

function entityLabel(entity: string): string {
    return entity ? (ENTITY_LABELS[entity] || toTitlePtBr(entity)) : "-";
}

function sourceLabel(source?: string): string {
    if (!source) return "-";
    if (SOURCE_LABELS[source]) return SOURCE_LABELS[source];
    return toTitlePtBr(source);
}

function normalizeStatus(raw?: string) {
    if (!raw) return undefined;
    const value = raw.toLowerCase();
    if (value === "approved" || value === "aprovado") return "approved";
    if (value === "rejected" || value === "rejeitado") return "rejected";
    if (value === "revision" || value === "revisao" || value === "revisão") return "revision";
    if (value === "pending_review") return "pending_review";
    if (value === "pending_registration") return "pending_registration";
    return raw;
}

function statusColor(status?: string) {
    const normalized = normalizeStatus(status);
    if (normalized === "approved") return "green";
    if (normalized === "rejected") return "red";
    if (normalized === "revision") return "orange";
    return "gray";
}

function statusLabel(status?: string) {
    const normalized = normalizeStatus(status);
    if (normalized === "approved") return "Aprovado";
    if (normalized === "rejected") return "Rejeitado";
    if (normalized === "revision") return "Revisão";
    if (normalized === "pending_review") return "Em revisão";
    if (normalized === "pending_registration") return "Aguardando aprovação";
    return status || "Sem status";
}

function statusIcon(status?: string) {
    const normalized = normalizeStatus(status);
    if (normalized === "approved") return LuCheck;
    if (normalized === "rejected") return LuX;
    return LuClock3;
}

function normalizeDate(value?: Date | null): Date | null {
    if (!value) return null;
    return value instanceof Date ? value : new Date(value);
}

function withinPeriod(date: Date | null, periodDays: number) {
    if (!date) return false;
    return (Date.now() - date.getTime()) <= periodDays * 24 * 60 * 60 * 1000;
}

function isApprovalLike(item: AdminActivityItem) {
    const action = item.action || "";
    const status = normalizeStatus(item.toStatus || item.status);
    if (action.includes("APPROVED") || status === "approved") return "approved" as const;
    if (action.includes("REJECTED") || status === "rejected") return "rejected" as const;
    if (action.includes("REVISION") || status === "revision") return "revision" as const;
    return null;
}

function csvEscape(value: unknown) {
    const text = String(value ?? "");
    return `"${text.replace(/"/g, '""')}"`;
}

function downloadCsv(fileName: string, rows: string[][]) {
    const csv = rows.map((row) => row.map(csvEscape).join(",")).join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = fileName;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
}

function mapStatusLabel(status?: string) {
    return status ? statusLabel(status) : "-";
}

function buildExportRows(items: AdminActivityItem[]) {
    return [
        ["id", "acao", "entidade", "entidade_id", "entidade_nome", "status_anterior", "status_novo", "justificativa", "ator", "origem", "data_hora"],
        ...items.map((item) => [
            item.id,
            actionLabel(item.action),
            entityLabel(item.entityType),
            item.entityId,
            item.entityName || "",
            mapStatusLabel(item.fromStatus),
            mapStatusLabel(item.toStatus || item.status),
            item.reason || "",
            item.actor || "",
            sourceLabel(item.source),
            formatDateTime(item.timestamp || null),
        ]),
    ];
}

function relativeTime(date: Date | null): string {
    if (!date) return "";
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return "agora";
    if (minutes < 60) return `${minutes}min atrás`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h atrás`;
    const days = Math.floor(hours / 24);
    if (days < 7) return `${days}d atrás`;
    return formatDateTime(date);
}

function ActivityRow({ item, onOpenDetails }: { item: AdminActivityItem; onOpenDetails: (item: AdminActivityItem) => void }) {
    const date = normalizeDate(item.timestamp);
    const effectiveStatus = item.toStatus || item.status;

    return (
        <Flex
            px={5}
            py={3}
            gap={3}
            align="center"
            cursor="pointer"
            _hover={{ bg: "bg.panel" }}
            transition="background 0.1s"
            onClick={() => onOpenDetails(item)}
        >
            {/* Status indicator */}
            <Flex
                w="36px"
                h="36px"
                borderRadius="10px"
                bg={`${statusColor(effectiveStatus)}.500/10`}
                align="center"
                justify="center"
                flexShrink={0}
            >
                <Icon as={statusIcon(effectiveStatus)} boxSize="16px" color={`${statusColor(effectiveStatus)}.500`} />
            </Flex>

            {/* Main content */}
            <Box flex="1" minW={0}>
                <Flex align="center" gap={2} mb="2px">
                    <Text fontWeight="600" fontSize="sm" lineClamp={1}>
                        {item.entityName || item.entityId}
                    </Text>
                    {effectiveStatus && (
                        <Badge colorPalette={statusColor(effectiveStatus)} borderRadius="full" px={2} fontSize="2xs" flexShrink={0}>
                            {statusLabel(effectiveStatus)}
                        </Badge>
                    )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                    {actionLabel(item.action)} · {entityLabel(item.entityType)} · {item.actor || "Sistema"}
                </Text>
            </Box>

            {/* Timestamp */}
            <Text fontSize="xs" color="fg.muted" flexShrink={0} textAlign="right">
                {relativeTime(date)}
            </Text>
        </Flex>
    );
}

function ActivityList({
    title,
    icon,
    items,
    emptyLabel,
    onOpenDetails,
    page,
    onPageChange,
}: {
    title: string;
    icon: typeof LuActivity;
    items: AdminActivityItem[];
    emptyLabel: string;
    onOpenDetails: (item: AdminActivityItem) => void;
    page: number;
    onPageChange: (page: number) => void;
}) {
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const paginated = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" overflow="hidden">
            <Flex px={5} py={3} bg="bg.panel" borderBottom="1px solid" borderColor="border.default" borderTopRadius="xl" align="center" gap={2}>
                <Icon as={icon} color="brand.primary" boxSize="16px" />
                <Text fontWeight="700" fontSize="sm">{title}</Text>
                <Badge colorPalette="gray" borderRadius="full" ml={1} fontSize="2xs">{items.length}</Badge>
            </Flex>

            {items.length === 0 ? (
                <Text p={6} textAlign="center" color="fg.muted" fontSize="sm">{emptyLabel}</Text>
            ) : (
                paginated.map((item, idx) => (
                    <Box key={item.id}>
                        <ActivityRow item={item} onOpenDetails={onOpenDetails} />
                        {idx < paginated.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            {items.length > PAGE_SIZE && (
                <Flex justify="space-between" align="center" px={5} py={3} borderTop="1px solid" borderColor="border.default" bg="bg.panel">
                    <Text fontSize="xs" color="fg.muted">{currentPage} / {totalPages}</Text>
                    <Flex gap={2}>
                        <Button size="xs" variant="outline" borderRadius="lg" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
                            Anterior
                        </Button>
                        <Button size="xs" variant="outline" borderRadius="lg" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}>
                            Próxima
                        </Button>
                    </Flex>
                </Flex>
            )}
        </Box>
    );
}

export function AdminRecentActivityTab({
    activities,
    approvalsAndRejections,
    periodDays,
    actionFilter,
    entityFilter,
    approvalPage,
    activityPage,
    onPeriodDaysChange,
    onActionFilterChange,
    onEntityFilterChange,
    onApprovalPageChange,
    onActivityPageChange,
}: AdminRecentActivityTabProps) {
    const [selectedItem, setSelectedItem] = useState<AdminActivityItem | null>(null);

    const allItems = useMemo(() => [...approvalsAndRejections, ...activities], [approvalsAndRejections, activities]);
    const actionOptions = useMemo(() => Array.from(new Set(allItems.map((item) => item.action))).sort(), [allItems]);
    const entityOptions = useMemo(() => Array.from(new Set(allItems.map((item) => item.entityType))).sort(), [allItems]);

    const filteredApprovals = useMemo(
        () => approvalsAndRejections.filter((item) => {
            const date = normalizeDate(item.timestamp);
            if (!withinPeriod(date, periodDays)) return false;
            if (actionFilter && item.action !== actionFilter) return false;
            if (entityFilter && item.entityType !== entityFilter) return false;
            return true;
        }),
        [approvalsAndRejections, periodDays, actionFilter, entityFilter]
    );

    const filteredActivities = useMemo(
        () => activities.filter((item) => {
            const date = normalizeDate(item.timestamp);
            if (!withinPeriod(date, periodDays)) return false;
            if (actionFilter && item.action !== actionFilter) return false;
            if (entityFilter && item.entityType !== entityFilter) return false;
            return true;
        }),
        [activities, periodDays, actionFilter, entityFilter]
    );

    const periodSummary = useMemo(() => {
        const inPeriod = (item: AdminActivityItem) => withinPeriod(normalizeDate(item.timestamp), periodDays);
        return {
            approvalsCount: approvalsAndRejections.filter((item) => inPeriod(item) && isApprovalLike(item) === "approved").length,
            rejectionsCount: approvalsAndRejections.filter((item) => inPeriod(item) && isApprovalLike(item) === "rejected").length,
            revisionsCount: approvalsAndRejections.filter((item) => inPeriod(item) && isApprovalLike(item) === "revision").length,
            registrationsCount: activities.filter(inPeriod).length,
        };
    }, [approvalsAndRejections, activities, periodDays]);

    const periodLabel = periodDays === 7 ? "7d" : periodDays === 30 ? "30d" : "90d";

    return (
        <Flex direction="column" gap={4}>
            {/* Summary cards */}
            <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3}>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                    <Text fontSize="xs" color="fg.muted">Aprovações ({periodLabel})</Text>
                    <Text fontSize="2xl" fontWeight="800" color="green.500">{periodSummary.approvalsCount}</Text>
                </Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                    <Text fontSize="xs" color="fg.muted">Rejeições ({periodLabel})</Text>
                    <Text fontSize="2xl" fontWeight="800" color="red.500">{periodSummary.rejectionsCount}</Text>
                </Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                    <Text fontSize="xs" color="fg.muted">Revisões ({periodLabel})</Text>
                    <Text fontSize="2xl" fontWeight="800" color="orange.500">{periodSummary.revisionsCount}</Text>
                </Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                    <Text fontSize="xs" color="fg.muted">Cadastros ({periodLabel})</Text>
                    <Text fontSize="2xl" fontWeight="800">{periodSummary.registrationsCount}</Text>
                </Box>
            </SimpleGrid>

            {/* Filters + Export */}
            <Flex
                direction={{ base: "column", lg: "row" }}
                gap={3}
                align={{ base: "stretch", lg: "stretch" }}
                bg="bg.surface"
                border="1px solid"
                borderColor="border.default"
                borderRadius="xl"
                p={3}
            >
                <Flex flex="1" gap={2} direction={{ base: "column", md: "row" }}>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField value={String(periodDays)} onChange={(e) => onPeriodDaysChange(Number(e.currentTarget.value) as 7 | 30 | 90)}>
                            <option value="7">Últimos 7 dias</option>
                            <option value="30">Últimos 30 dias</option>
                            <option value="90">Últimos 90 dias</option>
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField value={actionFilter} onChange={(e) => onActionFilterChange(e.currentTarget.value)}>
                            <option value="">Todas as ações</option>
                            {actionOptions.map((action) => (
                                <option key={action} value={action}>{actionLabel(action)}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField value={entityFilter} onChange={(e) => onEntityFilterChange(e.currentTarget.value)}>
                            <option value="">Todas as entidades</option>
                            {entityOptions.map((entity) => (
                                <option key={entity} value={entity}>{entityLabel(entity)}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                </Flex>
                <Flex direction="column" gap={2} flexShrink={0} borderLeft={{ lg: "1px solid" }} borderColor={{ lg: "border.default" }} pl={{ lg: 3 }}>
                    <Text fontSize="2xs" fontWeight="600" color="fg.muted" textTransform="uppercase">Exportar CSV</Text>
                    <Button size="xs" variant="outline" borderRadius="lg" onClick={() => downloadCsv(`exportar-aprovacoes-${Date.now()}.csv`, buildExportRows(approvalsAndRejections))}>
                        <Icon as={LuDownload} mr={1} /> Exportar aprovações/rejeições
                    </Button>
                    <Button size="xs" variant="outline" borderRadius="lg" onClick={() => downloadCsv(`exportar-atividades-${Date.now()}.csv`, buildExportRows(activities))}>
                        <Icon as={LuDownload} mr={1} /> Exportar todas atividades
                    </Button>
                </Flex>
            </Flex>

            {/* Activity lists */}
            <ActivityList
                title="Aprovações e rejeições"
                icon={LuCheck}
                items={filteredApprovals}
                emptyLabel="Nenhuma aprovação ou rejeição encontrada."
                onOpenDetails={setSelectedItem}
                page={approvalPage}
                onPageChange={onApprovalPageChange}
            />

            <ActivityList
                title="Atividades de solicitação e cadastro"
                icon={LuActivity}
                items={filteredActivities}
                emptyLabel="Nenhuma atividade recente encontrada."
                onOpenDetails={setSelectedItem}
                page={activityPage}
                onPageChange={onActivityPageChange}
            />

            {/* Detail drawer */}
            <DrawerRoot open={!!selectedItem} onOpenChange={(e) => { if (!e.open) setSelectedItem(null); }} placement="end">
                <DrawerContent maxW="560px" borderRadius={{ base: "0", md: "xl" }}>
                    <DrawerHeader p={5} pb={3}>
                        <DrawerTitle fontSize="md" fontWeight="700">Detalhes da atividade</DrawerTitle>
                    </DrawerHeader>
                    <DrawerBody px={5} py={3}>
                        {selectedItem && (
                            <Flex direction="column" gap={4}>
                                {/* Header info */}
                                <Box bg="bg.panel" borderRadius="lg" p={4}>
                                    <Text fontWeight="700" mb={2}>{selectedItem.entityName || selectedItem.entityId}</Text>
                                    <SimpleGrid columns={2} gap={2} fontSize="sm">
                                        <Text color="fg.muted">Ação</Text>
                                        <Text>{actionLabel(selectedItem.action)}</Text>
                                        <Text color="fg.muted">Entidade</Text>
                                        <Text>{entityLabel(selectedItem.entityType)}</Text>
                                        <Text color="fg.muted">Status</Text>
                                        <Badge colorPalette={statusColor(selectedItem.toStatus || selectedItem.status)} borderRadius="full" px={2} w="fit-content">
                                            {mapStatusLabel(selectedItem.toStatus || selectedItem.status)}
                                        </Badge>
                                        {selectedItem.fromStatus && (
                                            <>
                                                <Text color="fg.muted">Status anterior</Text>
                                                <Text>{mapStatusLabel(selectedItem.fromStatus)}</Text>
                                            </>
                                        )}
                                        <Text color="fg.muted">Por</Text>
                                        <Text>{selectedItem.actor || "Sistema"}</Text>
                                        <Text color="fg.muted">Origem</Text>
                                        <Text>{sourceLabel(selectedItem.source)}</Text>
                                        <Text color="fg.muted">Data/hora</Text>
                                        <Text>{formatDateTime(selectedItem.timestamp || null)}</Text>
                                    </SimpleGrid>
                                </Box>

                                {selectedItem.reason && (
                                    <Box bg="red.500/10" border="1px solid" borderColor="red.500/20" borderRadius="lg" p={3}>
                                        <Text fontSize="xs" fontWeight="600" color="red.500" mb={1}>Justificativa</Text>
                                        <Text fontSize="sm">{selectedItem.reason}</Text>
                                    </Box>
                                )}

                                {/* Raw data */}
                                {(selectedItem.rawMetadata && Object.keys(selectedItem.rawMetadata).length > 0) && (
                                    <Box>
                                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={2}>Metadata</Text>
                                        <Box as="pre" fontSize="xs" p={3} borderRadius="lg" bg="bg.panel" border="1px solid" borderColor="border.default" overflow="auto" maxH="200px">
                                            {JSON.stringify(selectedItem.rawMetadata, null, 2)}
                                        </Box>
                                    </Box>
                                )}
                                {(selectedItem.rawContext && Object.keys(selectedItem.rawContext).length > 0) && (
                                    <Box>
                                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={2}>Contexto técnico</Text>
                                        <Box as="pre" fontSize="xs" p={3} borderRadius="lg" bg="bg.panel" border="1px solid" borderColor="border.default" overflow="auto" maxH="200px">
                                            {JSON.stringify(selectedItem.rawContext, null, 2)}
                                        </Box>
                                    </Box>
                                )}
                            </Flex>
                        )}
                    </DrawerBody>
                    <DrawerCloseTrigger />
                </DrawerContent>
            </DrawerRoot>
        </Flex>
    );
}
