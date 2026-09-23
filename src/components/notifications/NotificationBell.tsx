"use client";

import { Box, Flex, Text, Icon, Button, Spinner } from "@chakra-ui/react";
import { LuBell, LuCheckCheck } from "react-icons/lu";
import Link from "next/link";
import { useNotificationStore } from "@/features/notifications/store";
import { useAuthStore } from "@/features/auth/store";
import { useSyncExternalStore } from "react";
import {
    PopoverRoot,
    PopoverTrigger,
    PopoverContent,
    PopoverHeader,
    PopoverBody,
} from "@/components/ui/popover";
import { NOTIFICATION_TYPE_LABELS, NOTIFICATION_TYPE_THEMES } from "@/types/notification";
import type { AppNotification } from "@/types/notification";

function formatRelativeTime(date: Date): string {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMin = Math.floor(diffMs / 60000);
    const diffHour = Math.floor(diffMs / 3600000);
    const diffDay = Math.floor(diffMs / 86400000);

    if (diffMin < 1) return "agora";
    if (diffMin < 60) return `${diffMin}min`;
    if (diffHour < 24) return `${diffHour}h`;
    if (diffDay < 7) return `${diffDay}d`;
    return date.toLocaleDateString("pt-BR", { day: "2-digit", month: "2-digit" });
}

function NotificationItem({
    notification,
    onRead,
}: {
    notification: AppNotification;
    onRead: (id: string) => void;
}) {
    const typeLabel = NOTIFICATION_TYPE_LABELS[notification.type] || notification.type;
    const theme = NOTIFICATION_TYPE_THEMES[notification.type];

    return (
        <Flex
            asChild
            px="4"
            py="3"
            gap="3"
            align="flex-start"
            cursor="pointer"
            bg={notification.read ? "transparent" : theme.softBg}
            _hover={{ bg: "bg.muted" }}
            borderBottom="1px solid"
            borderColor="border.default"
            onClick={() => !notification.read && onRead(notification.id)}
        >
            <Link href={notification.link || "/notifications"}>
                <Box
                    w="8px"
                    h="8px"
                    borderRadius="full"
                    bg={notification.read ? "transparent" : theme.dotBg}
                    mt="1.5"
                    flexShrink={0}
                />
                <Box flex="1" minW={0}>
                    <Text fontSize="xs" color={theme.accent} fontWeight="600" mb="0.5">
                        {typeLabel}
                    </Text>
                    <Text
                        fontSize="sm"
                        fontWeight={notification.read ? "400" : "600"}
                        color="fg.default"
                        lineClamp={2}
                    >
                        {notification.message}
                    </Text>
                    <Text fontSize="xs" color="fg.muted" mt="1">
                        {formatRelativeTime(notification.createdAt)}
                    </Text>
                </Box>
            </Link>
        </Flex>
    );
}

export function NotificationBell() {
    const user = useAuthStore((s) => s.user);
    const initialized = useAuthStore((s) => s.initialized);
    const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
    const unreadCount = useNotificationStore((s) => s.unreadCount);
    const notifications = useNotificationStore((s) => s.notifications);
    const loading = useNotificationStore((s) => s.loading);
    const markAsRead = useNotificationStore((s) => s.markAsRead);
    const markAllRead = useNotificationStore((s) => s.markAllRead);

    if (!initialized || !user) return null;
    if (!hydrated) {
        return (
            <Box p="8px">
                <Icon as={LuBell} boxSize="22px" color="fg.default" opacity={0.4} />
            </Box>
        );
    }

    const showUnread = unreadCount > 0;

    return (
        <PopoverRoot positioning={{ placement: "bottom-end" }}>
            <PopoverTrigger asChild>
                <Box
                    position="relative"
                    p="8px"
                    minW="44px"
                    minH="44px"
                    display="flex"
                    alignItems="center"
                    justifyContent="center"
                    cursor="pointer"
                    role="button"
                    tabIndex={0}
                    aria-label="Notificações"
                >
                    <Icon as={LuBell} boxSize="22px" color="fg.default" />
                    {showUnread && (
                        <Flex
                            position="absolute"
                            top="2px"
                            right="2px"
                            minW="16px"
                            h="16px"
                            borderRadius="full"
                            bg="red.500"
                            color="white"
                            fontSize="9px"
                            fontWeight="700"
                            align="center"
                            justify="center"
                            px="4px"
                        >
                            {unreadCount > 9 ? "9+" : unreadCount}
                        </Flex>
                    )}
                </Box>
            </PopoverTrigger>
            <PopoverContent w={{ base: "calc(100vw - 32px)", sm: "360px" }} maxH="480px" borderRadius="16px" overflow="hidden" bg="bg.surface" border="1px solid" borderColor="border.default" boxShadow="xl">
                <PopoverHeader borderBottom="1px solid" borderColor="border.default" bg="bg.panel" px="4" py="3">
                    <Flex align="center" justify="space-between">
                        <Text fontWeight="700" fontSize="md" color="fg.default">
                            Notificações
                        </Text>
                        {unreadCount > 0 && (
                            <Button
                                variant="ghost"
                                size="xs"
                                color="brand.primary"
                                onClick={() => markAllRead(user.uid)}
                            >
                                <LuCheckCheck size={14} />
                                Marcar todas como lidas
                            </Button>
                        )}
                    </Flex>
                </PopoverHeader>
                <PopoverBody p="0" maxH="380px" overflowY="auto">
                    {loading ? (
                        <Flex justify="center" py="8">
                            <Spinner size="sm" color="brand.primary" />
                        </Flex>
                    ) : notifications.length === 0 ? (
                        <Flex direction="column" align="center" py="8" color="fg.muted">
                            <Icon as={LuBell} boxSize="32px" mb="2" opacity={0.4} />
                            <Text fontSize="sm">Nenhuma notificação</Text>
                        </Flex>
                    ) : (
                        notifications.map((n) => (
                            <NotificationItem
                                key={n.id}
                                notification={n}
                                onRead={markAsRead}
                            />
                        ))
                    )}
                </PopoverBody>
                <Box borderTop="1px solid" borderColor="border.default" p="3" bg="bg.panel">
                    <Link href="/notifications">
                        <Text
                            fontSize="sm"
                            color="brand.primary"
                            fontWeight="600"
                            textAlign="center"
                            cursor="pointer"
                            _hover={{ textDecoration: "underline" }}
                        >
                            Ver todas
                        </Text>
                    </Link>
                </Box>
            </PopoverContent>
        </PopoverRoot>
    );
}
