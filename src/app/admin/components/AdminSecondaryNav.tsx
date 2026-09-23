"use client";

import { Badge, Box, Flex, Icon, Text } from "@chakra-ui/react";
import type { IconType } from "react-icons/lib";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

export interface AdminNavItem {
    key: string;
    label: string;
    icon: IconType;
    count?: number;
    pending?: number;
}

interface AdminSecondaryNavProps {
    title?: string;
    items: AdminNavItem[];
    activeKey: string;
    notificationCount: number;
    onSelect: (key: string) => void;
}

export function AdminSecondaryNav({
    title,
    items,
    activeKey,
    notificationCount,
    onSelect,
}: AdminSecondaryNavProps) {
    const { t } = useLanguage();
    const displayTitle = title ?? t("admin.nav.title");
    return (
        <Box
            bg="bg.surface"
            borderRadius="xl"
            border="1px solid"
            borderColor="border.default"
            boxShadow="sm"
            p={3}
        >
            <Flex align="center" justify="space-between" mb={3} px={2}>
                <Text fontSize="sm" fontWeight="700">{displayTitle}</Text>
                <Badge colorPalette={notificationCount > 0 ? "red" : "gray"} borderRadius="full" px={2} py={1} fontSize="xs">
                    {notificationCount > 0 ? t("admin.nav.newCount", { count: notificationCount }) : t("admin.nav.noNew")}
                </Badge>
            </Flex>

            <Flex direction="column" gap={1}>
                {items.map((item) => {
                    const active = item.key === activeKey;
                    return (
                        <Flex
                            key={item.key}
                            as="button"
                            align="center"
                            justify="space-between"
                            gap={2}
                            p={3}
                            borderRadius="lg"
                            bg={active ? "brand.primary/10" : "transparent"}
                            border={active ? "1px solid" : "1px solid transparent"}
                            borderColor={active ? "brand.primary/30" : "transparent"}
                            _hover={{ bg: active ? "brand.primary/10" : "bg.panel" }}
                            onClick={() => onSelect(item.key)}
                        >
                            <Flex align="center" gap={2}>
                                <Icon as={item.icon} color={active ? "brand.primary" : "fg.muted"} />
                                <Text fontSize="sm" fontWeight={active ? "700" : "500"}>{item.label}</Text>
                            </Flex>
                            <Flex align="center" gap={1}>
                                {typeof item.count === "number" && (
                                    <Badge variant="subtle" borderRadius="full" px={2} py={1} fontSize="xs">{item.count}</Badge>
                                )}
                                {(item.pending || 0) > 0 && (
                                    <Badge colorPalette="yellow" borderRadius="full" px={2} py={1} fontSize="xs">{item.pending}</Badge>
                                )}
                            </Flex>
                        </Flex>
                    );
                })}
            </Flex>
        </Box>
    );
}
