"use client";

import { useState } from "react";
import { Box, Flex, Text, Icon, Button, Spinner, Container, SimpleGrid } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuBell,
    LuCheckCheck,
    LuArrowLeft,
    LuStore,
    LuBookOpen,
    LuUsers,
    LuLifeBuoy,
    LuCalendar,
    LuFileText,
    LuStar,
    LuShieldCheck,
} from "react-icons/lu";
import Link from "next/link";
import { useNotificationStore } from "@/features/notifications/store";
import { useAuthStore } from "@/features/auth/store";
import { NOTIFICATION_TYPE_THEMES } from "@/types/notification";
import type { AppNotification, NotificationType } from "@/types/notification";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MotionBox = motion.create(Box);

const TYPE_ICONS: Record<string, typeof LuStore> = {
    store_registration_requested: LuStore,
    store_review_requested: LuStore,
    store_registration_approved: LuStore,
    store_approved: LuStore,
    store_revision_requested: LuStore,
    store_rejected: LuStore,
    product_approved: LuStore,
    product_rejected: LuStore,
    course_registration_requested: LuBookOpen,
    course_review_requested: LuBookOpen,
    course_registration_approved: LuBookOpen,
    course_revision_requested: LuBookOpen,
    course_approved: LuBookOpen,
    course_rejected: LuBookOpen,
    enrollment_created: LuBookOpen,
    enrollment_approved: LuBookOpen,
    enrollment_rejected: LuBookOpen,
    mentorship_request_received: LuUsers,
    mentorship_request_accepted: LuUsers,
    mentorship_request_rejected: LuUsers,
    ticket_created: LuLifeBuoy,
    ticket_message: LuLifeBuoy,
    ticket_status_changed: LuLifeBuoy,
    event_created: LuCalendar,
    resource_created: LuFileText,
    role_changed: LuShieldCheck,
    new_review: LuStar,
};

function NotificationCard({
    notification,
    onRead,
}: {
    notification: AppNotification;
    onRead: (id: string) => void;
}) {
    const { t } = useLanguage();
    const typeLabel = t(`notifications.${notification.type}`);
    const IconComp = TYPE_ICONS[notification.type] || LuBell;
    const theme = NOTIFICATION_TYPE_THEMES[notification.type as NotificationType];

    const formatDate = (date: Date): string => {
        const now = new Date();
        const diffMs = now.getTime() - date.getTime();
        const diffMin = Math.floor(diffMs / 60000);
        const diffHour = Math.floor(diffMs / 3600000);
        const diffDay = Math.floor(diffMs / 86400000);

        if (diffMin < 1) return t("notifications.now");
        if (diffMin < 60) return t("notifications.minutesAgo", { count: diffMin });
        if (diffHour < 24) return diffHour === 1 ? t("notifications.hoursAgo", { count: diffHour }) : t("notifications.hoursAgoPlural", { count: diffHour });
        if (diffDay < 7) return diffDay === 1 ? t("notifications.daysAgo", { count: diffDay }) : t("notifications.daysAgoPlural", { count: diffDay });
        return date.toLocaleDateString("pt-BR", {
            day: "2-digit",
            month: "long",
            year: date.getFullYear() !== now.getFullYear() ? "numeric" : undefined,
        });
    };

    return (
        <MotionBox
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            asChild
        >
            <Link href={notification.link || "/notifications"} onClick={() => !notification.read && onRead(notification.id)}>
                <Flex
                    bg="bg.surface"
                    borderRadius="16px"
                    p="4"
                    gap="3"
                    align="flex-start"
                    boxShadow="card"
                    _hover={{ boxShadow: "elevated" }}
                    transition="box-shadow 0.2s"
                    cursor="pointer"
                    borderLeft="4px solid"
                    borderLeftColor={notification.read ? "transparent" : theme.dotBg}
                >
                    <Flex
                        w="40px"
                        h="40px"
                        borderRadius="12px"
                        bg={notification.read ? "bg.panel" : theme.softBg}
                        align="center"
                        justify="center"
                        flexShrink={0}
                    >
                        <Icon
                            as={IconComp}
                            boxSize="20px"
                            color={notification.read ? "fg.muted" : theme.accent}
                        />
                    </Flex>
                    <Box flex="1" minW={0}>
                        <Flex align="center" gap="2" mb="1">
                            <Text fontSize="xs" color={theme.accent} fontWeight="600">
                                {typeLabel}
                            </Text>
                            <Text fontSize="xs" color="fg.muted">
                                {formatDate(notification.createdAt)}
                            </Text>
                        </Flex>
                        <Text
                            fontSize="sm"
                            fontWeight={notification.read ? "400" : "600"}
                            color="fg.default"
                        >
                            {notification.message}
                        </Text>
                    </Box>
                    {!notification.read && (
                        <Box
                            w="8px"
                            h="8px"
                            borderRadius="full"
                            bg={theme.dotBg}
                            flexShrink={0}
                            mt="2"
                        />
                    )}
                </Flex>
            </Link>
        </MotionBox>
    );
}

export default function NotificationsPage() {
    const { t } = useLanguage();
    const user = useAuthStore((s) => s.user);
    const unreadCount = useNotificationStore((s) => s.unreadCount);
    const notifications = useNotificationStore((s) => s.notifications);
    const loading = useNotificationStore((s) => s.loading);
    const markAsRead = useNotificationStore((s) => s.markAsRead);
    const markAllRead = useNotificationStore((s) => s.markAllRead);

    const [filter, setFilter] = useState<"all" | "unread">("all");

    const filtered = filter === "unread"
        ? notifications.filter((n) => !n.read)
        : notifications;

    return (
        <Box minH="100dvh" bg="bg.canvas" pb="80px">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                color="white"
                px={{ base: "20px", md: "32px" }}
                pt={{ base: "48px", md: "32px" }}
                pb="60px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex align="center" gap={3} mb={2}>
                    <Link href="/">
                        <Button
                            variant="ghost"
                            size="sm"
                            color="whiteAlpha.800"
                            _hover={{ bg: "whiteAlpha.200" }}
                            p={2}
                            minW="44px"
                            minH="44px"
                            aria-label="Voltar"
                        >
                            <Icon as={LuArrowLeft} boxSize="20px" />
                        </Button>
                    </Link>
                    <Text fontSize="2xl" fontWeight="800">
                        {t("notifications.title")}
                    </Text>
                </Flex>
                <Text fontSize="sm" opacity={0.85}>
                    {unreadCount > 0
                        ? unreadCount === 1
                            ? t("notifications.unreadCountSingle")
                            : t("notifications.unreadCountPlural", { count: unreadCount })
                        : t("notifications.unreadEmpty")}
                </Text>
            </MotionBox>

            <Container maxW="container.md" mt="-30px" position="relative" zIndex={1} px={{ base: "16px", md: "24px" }}>
                {/* Filters */}
                <Flex gap="2" mb="4" align="center" justify="space-between">
                    <Flex gap="2" flexWrap="wrap" mt="48px">
                        <Button
                            size="sm"
                            bg={filter === "all" ? "brand.primary" : "bg.surface"}
                            color={filter === "all" ? "white" : "fg.default"}
                            borderRadius="full"
                            onClick={() => setFilter("all")}
                            fontWeight="600"
                            boxShadow="card"
                            px={4}
                        >
                            {t("notifications.allFilter")}
                        </Button>
                        <Button
                            size="sm"
                            bg={filter === "unread" ? "brand.primary" : "bg.surface"}
                            color={filter === "unread" ? "white" : "fg.default"}
                            borderRadius="full"
                            onClick={() => setFilter("unread")}
                            fontWeight="600"
                            boxShadow="card"
                            px={4}
                        >
                            {t("notifications.unreadFilter")} {unreadCount > 0 && `(${unreadCount})`}
                        </Button>
                    </Flex>
                    {unreadCount > 0 && user && (
                        <Button
                            variant="ghost"
                            size="sm"
                            color="brand.primary"
                            onClick={() => markAllRead(user.uid)}
                        >
                            <LuCheckCheck size={14} />
                            {t("notifications.markAllReadBtn")}
                        </Button>
                    )}
                </Flex>

                {/* Notifications List */}
                {loading ? (
                    <Flex justify="center" py="12">
                        <Spinner size="lg" color="brand.primary" />
                    </Flex>
                ) : filtered.length === 0 ? (
                    <Flex
                        direction="column"
                        align="center"
                        justify="center"
                        py="16"
                        bg="bg.surface"
                        borderRadius="20px"
                        boxShadow="card"
                    >
                        <Icon as={LuBell} boxSize="48px" color="fg.muted" mb="4" opacity={0.4} />
                        <Text fontSize="lg" fontWeight="600" color="fg.default">
                            {filter === "unread" ? t("notifications.emptyUnreadTitle") : t("notifications.emptyTitle")}
                        </Text>
                        <Text fontSize="sm" color="fg.muted" mt="1">
                            {t("notifications.emptyDesc")}
                        </Text>
                    </Flex>
                ) : (
                    <SimpleGrid columns={1} gap="3">
                        {filtered.map((n) => (
                            <NotificationCard
                                key={n.id}
                                notification={n}
                                onRead={markAsRead}
                            />
                        ))}
                    </SimpleGrid>
                )}
            </Container>
        </Box>
    );
}
