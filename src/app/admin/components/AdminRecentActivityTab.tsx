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
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatDateTime } from "./shared/format";

type Translate = (key: string, values?: Record<string, string | number>) => string;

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

const ACTION_KEYS = new Set<string>([
    "STORE_CREATED",
    "STORE_APPROVED",
    "STORE_REJECTED",
    "STORE_REVISION_REQUESTED",
    "STORE_STATUS_UPDATED",
    "COURSE_CREATED",
    "COURSE_APPROVED",
    "COURSE_REJECTED",
    "COURSE_REVISION_REQUESTED",
    "COURSE_STATUS_UPDATED",
    "PRODUCT_CREATED",
    "PRODUCT_APPROVED",
    "PRODUCT_REJECTED",
    "PRODUCT_STATUS_UPDATED",
    "ENROLLMENT_CREATED",
    "ENROLLMENT_APPROVED",
    "ENROLLMENT_REJECTED",
    "MENTORSHIP_REQUEST_CREATED",
    "MENTORSHIP_REQUEST_ACCEPTED",
    "MENTORSHIP_REQUEST_REJECTED",
    "TICKET_CREATED",
    "TICKET_STATUS_UPDATED",
    "TICKET_MESSAGE_CREATED",
    "EVENT_CREATED",
    "EVENT_UPDATED",
    "EVENT_DELETED",
    "RESOURCE_CREATED",
    "RESOURCE_UPDATED",
    "RESOURCE_DELETED",
    "ROLE_CHANGED",
    "NEW_REVIEW",
    "PURCHASE_INTENT",
]);

const ENTITY_KEYS = new Set<string>([
    "store",
    "stores",
    "product",
    "products",
    "course",
    "courses",
    "user",
    "users",
    "ticket",
    "support_ticket",
    "event",
    "events",
    "resource",
    "resources",
    "mentor",
    "mentors",
    "mentorship_request",
    "mentorship_requests",
    "review",
    "reviews",
    "purchase",
    "purchases",
    "enrollment",
    "enrollments",
]);

const SOURCE_KEYS: Record<string, string> = {
    admin: "admin",
    system: "system",
    app: "app",
    web: "web",
    mobile: "mobile",
    "marketplace.register": "marketplaceRegister",
    "marketplace.review": "marketplaceReview",
    "marketplace.product": "marketplaceProduct",
    "course.register": "courseRegister",
    "course.review": "courseReview",
    "mentorship.request": "mentorshipRequest",
    "support.ticket": "supportTicket",
};

function toTitleCase(raw: string): string {
    const spaced = raw.replace(/([a-z])([A-Z])/g, "$1 $2").replace(/[._-]+/g, " ").trim().toLowerCase();
    if (!spaced) return "-";
    return spaced.replace(/\b\w/g, (char) => char.toUpperCase());
}

function actionLabel(t: Translate, action: string): string {
    if (!action) return "-";
    return ACTION_KEYS.has(action) ? t(`admin.activity.actions.${action}`) : toTitleCase(action);
}

function entityLabel(t: Translate, entity: string): string {
    if (!entity) return "-";
    return ENTITY_KEYS.has(entity) ? t(`admin.activity.entities.${entity}`) : toTitleCase(entity);
}

function sourceLabel(t: Translate, source?: string): string {
    if (!source) return "-";
    const safeKey = SOURCE_KEYS[source];
    return safeKey ? t(`admin.activity.sources.${safeKey}`) : toTitleCase(source);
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

function statusLabel(t: Translate, status?: string) {
    const normalized = normalizeStatus(status);
    if (normalized === "approved") return t("admin.activity.status.approved");
    if (normalized === "rejected") return t("admin.activity.status.rejected");
    if (normalized === "revision") return t("admin.activity.status.revision");
    if (normalized === "pending_review") return t("admin.activity.status.pendingReview");
    if (normalized === "pending_registration") return t("admin.activity.status.pendingRegistration");
    return status || t("admin.activity.status.none");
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

function mapStatusLabel(t: Translate, status?: string) {
    return status ? statusLabel(t, status) : "-";
}

function buildExportRows(t: Translate, items: AdminActivityItem[]) {
    return [
        [
            t("admin.activity.csv.id"),
            t("admin.activity.csv.action"),
            t("admin.activity.csv.entity"),
            t("admin.activity.csv.entityId"),
            t("admin.activity.csv.entityName"),
            t("admin.activity.csv.fromStatus"),
            t("admin.activity.csv.toStatus"),
            t("admin.activity.csv.reason"),
            t("admin.activity.csv.actor"),
            t("admin.activity.csv.source"),
            t("admin.activity.csv.dateTime"),
        ],
        ...items.map((item) => [
            item.id,
            actionLabel(t, item.action),
            entityLabel(t, item.entityType),
            item.entityId,
            item.entityName || "",
            mapStatusLabel(t, item.fromStatus),
            mapStatusLabel(t, item.toStatus || item.status),
            item.reason || "",
            item.actor || "",
            sourceLabel(t, item.source),
            formatDateTime(item.timestamp || null),
        ]),
    ];
}

function relativeTime(t: Translate, date: Date | null): string {
    if (!date) return "";
    const diff = Date.now() - date.getTime();
    const minutes = Math.floor(diff / 60000);
    if (minutes < 1) return t("admin.activity.timeNow");
    if (minutes < 60) return t("admin.activity.minutesAgo", { minutes });
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return t("admin.activity.hoursAgo", { hours });
    const days = Math.floor(hours / 24);
    if (days < 7) return t("admin.activity.daysAgo", { days });
    return formatDateTime(date);
}

function ActivityRow({ t, item, onOpenDetails }: { t: Translate; item: AdminActivityItem; onOpenDetails: (item: AdminActivityItem) => void }) {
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
                            {statusLabel(t, effectiveStatus)}
                        </Badge>
                    )}
                </Flex>
                <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                    {actionLabel(t, item.action)} · {entityLabel(t, item.entityType)} · {item.actor || t("admin.activity.systemActor")}
                </Text>
            </Box>

            {/* Timestamp */}
            <Text fontSize="xs" color="fg.muted" flexShrink={0} textAlign="right">
                {relativeTime(t, date)}
            </Text>
        </Flex>
    );
}

function ActivityList({
    t,
    title,
    icon,
    items,
    emptyLabel,
    onOpenDetails,
    page,
    onPageChange,
}: {
    t: Translate;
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
                        <ActivityRow t={t} item={item} onOpenDetails={onOpenDetails} />
                        {idx < paginated.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            {items.length > PAGE_SIZE && (
                <Flex justify="space-between" align="center" px={5} py={3} borderTop="1px solid" borderColor="border.default" bg="bg.panel">
                    <Text fontSize="xs" color="fg.muted">{currentPage} / {totalPages}</Text>
                    <Flex gap={2}>
                        <Button size="xs" variant="outline" borderRadius="lg" disabled={currentPage <= 1} onClick={() => onPageChange(currentPage - 1)}>
                            {t("admin.activity.prev")}
                        </Button>
                        <Button size="xs" variant="outline" borderRadius="lg" disabled={currentPage >= totalPages} onClick={() => onPageChange(currentPage + 1)}>
                            {t("admin.activity.next")}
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
    const { t } = useLanguage();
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
                    <Text fontSize="xs" color="fg.muted">{t("admin.activity.approvalsCard", { period: periodLabel })}</Text>
                    <Text fontSize="2xl" fontWeight="800" color="green.500">{periodSummary.approvalsCount}</Text>
                </Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                    <Text fontSize="xs" color="fg.muted">{t("admin.activity.rejectionsCard", { period: periodLabel })}</Text>
                    <Text fontSize="2xl" fontWeight="800" color="red.500">{periodSummary.rejectionsCount}</Text>
                </Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                    <Text fontSize="xs" color="fg.muted">{t("admin.activity.revisionsCard", { period: periodLabel })}</Text>
                    <Text fontSize="2xl" fontWeight="800" color="orange.500">{periodSummary.revisionsCount}</Text>
                </Box>
                <Box bg="bg.surface" border="1px solid" borderColor="border.default" borderRadius="xl" p={4}>
                    <Text fontSize="xs" color="fg.muted">{t("admin.activity.registrationsCard", { period: periodLabel })}</Text>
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
                            <option value="7">{t("admin.activity.last7Days")}</option>
                            <option value="30">{t("admin.activity.last30Days")}</option>
                            <option value="90">{t("admin.activity.last90Days")}</option>
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField value={actionFilter} onChange={(e) => onActionFilterChange(e.currentTarget.value)}>
                            <option value="">{t("admin.activity.allActions")}</option>
                            {actionOptions.map((action) => (
                                <option key={action} value={action}>{actionLabel(t, action)}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                    <NativeSelectRoot size="sm">
                        <NativeSelectField value={entityFilter} onChange={(e) => onEntityFilterChange(e.currentTarget.value)}>
                            <option value="">{t("admin.activity.allEntities")}</option>
                            {entityOptions.map((entity) => (
                                <option key={entity} value={entity}>{entityLabel(t, entity)}</option>
                            ))}
                        </NativeSelectField>
                    </NativeSelectRoot>
                </Flex>
                <Flex direction="column" gap={2} flexShrink={0} borderLeft={{ lg: "1px solid" }} borderColor={{ lg: "border.default" }} pl={{ lg: 3 }}>
                    <Text fontSize="2xs" fontWeight="600" color="fg.muted" textTransform="uppercase">{t("admin.activity.exportCsv")}</Text>
                    <Button size="xs" variant="outline" borderRadius="lg" onClick={() => downloadCsv(`${t("admin.activity.exportApprovalsFile")}-${Date.now()}.csv`, buildExportRows(t, approvalsAndRejections))}>
                        <Icon as={LuDownload} /> {t("admin.activity.exportApprovals")}
                    </Button>
                    <Button size="xs" variant="outline" borderRadius="lg" onClick={() => downloadCsv(`${t("admin.activity.exportActivitiesFile")}-${Date.now()}.csv`, buildExportRows(t, activities))}>
                        <Icon as={LuDownload} /> {t("admin.activity.exportActivities")}
                    </Button>
                </Flex>
            </Flex>

            {/* Activity lists */}
            <ActivityList
                t={t}
                title={t("admin.activity.approvalsListTitle")}
                icon={LuCheck}
                items={filteredApprovals}
                emptyLabel={t("admin.activity.emptyApprovals")}
                onOpenDetails={setSelectedItem}
                page={approvalPage}
                onPageChange={onApprovalPageChange}
            />

            <ActivityList
                t={t}
                title={t("admin.activity.activitiesListTitle")}
                icon={LuActivity}
                items={filteredActivities}
                emptyLabel={t("admin.activity.emptyActivities")}
                onOpenDetails={setSelectedItem}
                page={activityPage}
                onPageChange={onActivityPageChange}
            />

            {/* Detail drawer */}
            <DrawerRoot open={!!selectedItem} onOpenChange={(e) => { if (!e.open) setSelectedItem(null); }} placement="end">
                <DrawerContent maxW="560px" borderRadius={{ base: "0", md: "xl" }}>
                    <DrawerHeader p={5} pb={3}>
                        <DrawerTitle fontSize="md" fontWeight="700">{t("admin.activity.detailsTitle")}</DrawerTitle>
                    </DrawerHeader>
                    <DrawerBody px={5} py={3}>
                        {selectedItem && (
                            <Flex direction="column" gap={4}>
                                {/* Header info */}
                                <Box bg="bg.panel" borderRadius="lg" p={4}>
                                    <Text fontWeight="700" mb={2}>{selectedItem.entityName || selectedItem.entityId}</Text>
                                    <SimpleGrid columns={2} gap={2} fontSize="sm">
                                        <Text color="fg.muted">{t("admin.activity.fieldAction")}</Text>
                                        <Text>{actionLabel(t, selectedItem.action)}</Text>
                                        <Text color="fg.muted">{t("admin.activity.fieldEntity")}</Text>
                                        <Text>{entityLabel(t, selectedItem.entityType)}</Text>
                                        <Text color="fg.muted">{t("admin.activity.fieldStatus")}</Text>
                                        <Badge colorPalette={statusColor(selectedItem.toStatus || selectedItem.status)} borderRadius="full" px={2} w="fit-content">
                                            {mapStatusLabel(t, selectedItem.toStatus || selectedItem.status)}
                                        </Badge>
                                        {selectedItem.fromStatus && (
                                            <>
                                                <Text color="fg.muted">{t("admin.activity.fieldFromStatus")}</Text>
                                                <Text>{mapStatusLabel(t, selectedItem.fromStatus)}</Text>
                                            </>
                                        )}
                                        <Text color="fg.muted">{t("admin.activity.fieldActor")}</Text>
                                        <Text>{selectedItem.actor || t("admin.activity.systemActor")}</Text>
                                        <Text color="fg.muted">{t("admin.activity.fieldSource")}</Text>
                                        <Text>{sourceLabel(t, selectedItem.source)}</Text>
                                        <Text color="fg.muted">{t("admin.activity.fieldDateTime")}</Text>
                                        <Text>{formatDateTime(selectedItem.timestamp || null)}</Text>
                                    </SimpleGrid>
                                </Box>

                                {selectedItem.reason && (
                                    <Box bg="red.500/10" border="1px solid" borderColor="red.500/20" borderRadius="lg" p={3}>
                                        <Text fontSize="xs" fontWeight="600" color="red.500" mb={1}>{t("admin.activity.reasonTitle")}</Text>
                                        <Text fontSize="sm">{selectedItem.reason}</Text>
                                    </Box>
                                )}

                                {/* Raw data */}
                                {(selectedItem.rawMetadata && Object.keys(selectedItem.rawMetadata).length > 0) && (
                                    <Box>
                                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={2}>{t("admin.activity.metadataTitle")}</Text>
                                        <Box as="pre" fontSize="xs" p={3} borderRadius="lg" bg="bg.panel" border="1px solid" borderColor="border.default" overflow="auto" maxH="200px">
                                            {JSON.stringify(selectedItem.rawMetadata, null, 2)}
                                        </Box>
                                    </Box>
                                )}
                                {(selectedItem.rawContext && Object.keys(selectedItem.rawContext).length > 0) && (
                                    <Box>
                                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={2}>{t("admin.activity.contextTitle")}</Text>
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
