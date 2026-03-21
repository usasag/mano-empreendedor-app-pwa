"use client";

import { useMemo, useState } from "react";
import { Badge, Box, Button, Flex, Icon, Separator, SimpleGrid, Text } from "@chakra-ui/react";
import { LuActivity, LuCheck, LuClock3, LuDownload, LuListFilter, LuX } from "react-icons/lu";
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
    if (!normalized) return "gray";
    if (normalized === "approved") return "green";
    if (normalized === "rejected") return "red";
    if (normalized === "revision") return "orange";
    return "gray";
}

function statusLabel(status?: string) {
    const normalized = normalizeStatus(status);
    if (!normalized) return "Sem status";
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
    const now = Date.now();
    const diff = now - date.getTime();
    return diff <= periodDays * 24 * 60 * 60 * 1000;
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
    if (!status) return "-";
    return statusLabel(status);
}

function buildExportRows(items: AdminActivityItem[]) {
    return [
        ["id", "acao", "entidade", "entidade_id", "entidade_nome", "status_anterior", "status_novo", "justificativa", "ator", "origem", "data_hora"],
        ...items.map((item) => [
            item.id,
            item.action,
            item.entityType,
            item.entityId,
            item.entityName || "",
            mapStatusLabel(item.fromStatus),
            mapStatusLabel(item.toStatus || item.status),
            item.reason || "",
            item.actor || "",
            item.source || "",
            formatDateTime(item.timestamp || null),
        ]),
    ];
}

function ActivityList({
    title,
    icon,
    items,
    emptyLabel,
    selectedItem,
    onOpenDetails,
    page,
    onPageChange,
}: {
    title: string;
    icon: typeof LuActivity;
    items: AdminActivityItem[];
    emptyLabel: string;
    selectedItem: AdminActivityItem | null;
    onOpenDetails: (item: AdminActivityItem) => void;
    page: number;
    onPageChange: (page: number) => void;
}) {
    const totalPages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
    const currentPage = Math.min(page, totalPages);
    const paginated = items.slice((currentPage - 1) * PAGE_SIZE, currentPage * PAGE_SIZE);

    return (
        <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" overflow="hidden">
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Flex align="center" gap={2}>
                    <Icon as={icon} color="brand.primary" />
                    <Text fontWeight="700">{title} ({items.length})</Text>
                </Flex>
            </Box>

            {items.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{emptyLabel}</Text>
            ) : (
                paginated.map((item, idx) => (
                    <Box key={item.id}>
                        <Box px={5} py={4}>
                            <Flex justify="space-between" gap={3} wrap="wrap" mb={1}>
                                <Text fontWeight="700" fontSize="sm">{item.entityName || item.entityId}</Text>
                                {item.status && (
                                    <Badge colorPalette={statusColor(item.status)} borderRadius="full" px={2} py={1} fontSize="xs">
                                        <Icon as={statusIcon(item.status)} /> {statusLabel(item.status)}
                                    </Badge>
                                )}
                            </Flex>
                            <Text fontSize="xs" color="fg.muted" mb={1}>Ação: {item.action} | Entidade: {item.entityType}</Text>
                            <Text fontSize="xs" color="fg.muted" mb={1}>Por: {item.actor || "Sistema"} | Origem: {item.source || "-"}</Text>
                            <Text fontSize="xs" color="fg.muted" mb={item.reason ? 1 : 0}>Data/hora: {formatDateTime(item.timestamp || null)}</Text>
                            {item.reason && <Text fontSize="sm" color="red.600">Justificativa: {item.reason}</Text>}
                            {(item.fromStatus || item.toStatus) && (
                                <Text fontSize="xs" color="fg.muted" mt={1}>
                                    Alteração de status: {mapStatusLabel(item.fromStatus)} → {mapStatusLabel(item.toStatus || item.status)}
                                </Text>
                            )}
                            <Flex mt={2}>
                                <Button size="sm" variant={selectedItem?.id === item.id ? "solid" : "outline"} px={4} borderRadius="xl" onClick={() => onOpenDetails(item)}>
                                    Ver detalhes
                                </Button>
                            </Flex>
                        </Box>
                        {idx < paginated.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            {items.length > PAGE_SIZE && (
                <Flex justify="space-between" align="center" px={5} py={3} borderTop="1px solid" borderColor="border.default" bg="bg.panel">
                    <Text fontSize="xs" color="fg.muted">Página {currentPage} de {totalPages}</Text>
                    <Flex gap={2}>
                        <Button size="sm" variant="outline" px={4} borderRadius="xl" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
                            Anterior
                        </Button>
                        <Button size="sm" variant="outline" px={4} borderRadius="xl" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}>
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

    const recent24h = useMemo(() => {
        const last24h = (item: AdminActivityItem) => {
            const date = normalizeDate(item.timestamp);
            return withinPeriod(date, 1);
        };

        const approvals24h = approvalsAndRejections.filter((item) => last24h(item) && normalizeStatus(item.status) === "approved").length;
        const rejections24h = approvalsAndRejections.filter((item) => last24h(item) && normalizeStatus(item.status) === "rejected").length;
        const revisions24h = approvalsAndRejections.filter((item) => last24h(item) && normalizeStatus(item.status) === "revision").length;
        const registrations24h = activities.filter(last24h).length;

        return { approvals24h, rejections24h, revisions24h, registrations24h };
    }, [approvalsAndRejections, activities]);

    return (
        <Flex direction="column" gap={4}>
            <SimpleGrid columns={{ base: 2, lg: 4 }} gap={3}>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}><Text fontSize="xs" color="fg.muted">Aprovações (24h)</Text><Text fontSize="2xl" fontWeight="800" color="green.500">{recent24h.approvals24h}</Text></Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}><Text fontSize="xs" color="fg.muted">Rejeições (24h)</Text><Text fontSize="2xl" fontWeight="800" color="red.500">{recent24h.rejections24h}</Text></Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}><Text fontSize="xs" color="fg.muted">Revisões (24h)</Text><Text fontSize="2xl" fontWeight="800" color="orange.500">{recent24h.revisions24h}</Text></Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}><Text fontSize="xs" color="fg.muted">Solicitações/Cadastros (24h)</Text><Text fontSize="2xl" fontWeight="800">{recent24h.registrations24h}</Text></Box>
            </SimpleGrid>

            <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                <Flex direction={{ base: "column", xl: "row" }} gap={3} justify="space-between">
                    <Flex direction={{ base: "column", md: "row" }} gap={3}>
                        <Box minW={{ md: "180px" }}>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField value={String(periodDays)} onChange={(e) => onPeriodDaysChange(Number(e.currentTarget.value) as 7 | 30 | 90)}>
                                    <option value="7">Últimos 7 dias</option>
                                    <option value="30">Últimos 30 dias</option>
                                    <option value="90">Últimos 90 dias</option>
                                </NativeSelectField>
                            </NativeSelectRoot>
                        </Box>
                        <Box minW={{ md: "280px" }}>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField value={actionFilter} onChange={(e) => onActionFilterChange(e.currentTarget.value)}>
                                    <option value="">Todas as ações</option>
                                    {actionOptions.map((action) => (
                                        <option key={action} value={action}>{action}</option>
                                    ))}
                                </NativeSelectField>
                            </NativeSelectRoot>
                        </Box>
                        <Box minW={{ md: "220px" }}>
                            <NativeSelectRoot size="sm">
                                <NativeSelectField value={entityFilter} onChange={(e) => onEntityFilterChange(e.currentTarget.value)}>
                                    <option value="">Todas as entidades</option>
                                    {entityOptions.map((entity) => (
                                        <option key={entity} value={entity}>{entity}</option>
                                    ))}
                                </NativeSelectField>
                            </NativeSelectRoot>
                        </Box>
                    </Flex>

                    <Flex gap={2}>
                        <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => downloadCsv(`atividade-recente-aprovacoes-${Date.now()}.csv`, buildExportRows(filteredApprovals))}>
                            <Icon as={LuDownload} mr={2} /> Exportar aprovações
                        </Button>
                        <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => downloadCsv(`atividade-recente-geral-${Date.now()}.csv`, buildExportRows(filteredActivities))}>
                            <Icon as={LuListFilter} mr={2} /> Exportar geral
                        </Button>
                    </Flex>
                </Flex>
            </Box>

            <ActivityList
                title="Aprovações e rejeições"
                icon={LuCheck}
                items={filteredApprovals}
                emptyLabel="Nenhuma aprovação ou rejeição encontrada."
                selectedItem={selectedItem}
                onOpenDetails={setSelectedItem}
                page={approvalPage}
                onPageChange={onApprovalPageChange}
            />

            <ActivityList
                title="Atividades de solicitação e cadastro"
                icon={LuActivity}
                items={filteredActivities}
                emptyLabel="Nenhuma atividade recente encontrada."
                selectedItem={selectedItem}
                onOpenDetails={setSelectedItem}
                page={activityPage}
                onPageChange={onActivityPageChange}
            />

            <DrawerRoot open={!!selectedItem} onOpenChange={(e) => { if (!e.open) setSelectedItem(null); }} placement="end">
                <DrawerContent maxW="640px" borderRadius={{ base: "0", md: "xl" }}>
                    <DrawerHeader p={6} pb={2}>
                        <DrawerTitle fontSize="lg" fontWeight="700">Detalhes da atividade</DrawerTitle>
                    </DrawerHeader>
                    <DrawerBody px={6} py={4}>
                        {!selectedItem ? null : (
                            <Flex direction="column" gap={3}>
                                <Text fontSize="sm"><strong>Ação:</strong> {selectedItem.action}</Text>
                                <Text fontSize="sm"><strong>Entidade:</strong> {selectedItem.entityType}</Text>
                                <Text fontSize="sm"><strong>ID:</strong> {selectedItem.entityId}</Text>
                                <Text fontSize="sm"><strong>Nome:</strong> {selectedItem.entityName || "-"}</Text>
                                <Text fontSize="sm"><strong>Status:</strong> {mapStatusLabel(selectedItem.toStatus || selectedItem.status)}</Text>
                                <Text fontSize="sm"><strong>Status anterior:</strong> {mapStatusLabel(selectedItem.fromStatus)}</Text>
                                <Text fontSize="sm"><strong>Justificativa:</strong> {selectedItem.reason || "-"}</Text>
                                <Text fontSize="sm"><strong>Por:</strong> {selectedItem.actor || "Sistema"}</Text>
                                <Text fontSize="sm"><strong>Origem:</strong> {selectedItem.source || "-"}</Text>
                                <Text fontSize="sm"><strong>Data/hora:</strong> {formatDateTime(selectedItem.timestamp || null)}</Text>
                                <Box>
                                    <Text fontSize="sm" fontWeight="700" mb={1}>Metadata (payload bruto)</Text>
                                    <Box as="pre" fontSize="xs" p={3} borderRadius="lg" bg="bg.panel" border="1px solid" borderColor="border.default" overflow="auto">
                                        {JSON.stringify(selectedItem.rawMetadata || {}, null, 2)}
                                    </Box>
                                </Box>
                                <Box>
                                    <Text fontSize="sm" fontWeight="700" mb={1}>Contexto técnico</Text>
                                    <Box as="pre" fontSize="xs" p={3} borderRadius="lg" bg="bg.panel" border="1px solid" borderColor="border.default" overflow="auto">
                                        {JSON.stringify(selectedItem.rawContext || {}, null, 2)}
                                    </Box>
                                </Box>
                            </Flex>
                        )}
                    </DrawerBody>
                    <DrawerCloseTrigger />
                </DrawerContent>
            </DrawerRoot>
        </Flex>
    );
}
