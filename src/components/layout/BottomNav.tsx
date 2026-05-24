"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    LuHouse,
    LuStore,
    LuUser,
    LuUsers,
    LuMessageCircle,
} from "react-icons/lu";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MotionBox = motion.create(Box);

interface NavItem {
    label: string;
    href: string;
    icon: React.ElementType;
}

const navItems: NavItem[] = [
    { label: "navigation.home", href: "/", icon: LuHouse },
    { label: "navigation.marketplace", href: "/marketplace", icon: LuStore },
    { label: "navigation.bazaar", href: "/desapega", icon: LuMessageCircle },
    { label: "navigation.mentorship", href: "/mentorship", icon: LuUsers },
    { label: "navigation.profile", href: "/profile", icon: LuUser },
];

export function BottomNav() {
    const pathname = usePathname();
    const { t } = useLanguage();

    // Hide on auth pages and complete-profile
    if (
        pathname.startsWith("/login") ||
        pathname.startsWith("/register") ||
        pathname.startsWith("/recovery") ||
        pathname.startsWith("/complete-profile")
    ) {
        return null;
    }

    return (
        <Box
            as="nav"
            aria-label={t("navigation.mainLabel")}
            position="fixed"
            bottom="0"
            left="0"
            right="0"
            zIndex="sticky"
            bg="bg.surface"
            borderTop="1px solid"
            borderColor="border.default"
            boxShadow="nav"
            pb="env(safe-area-inset-bottom)"
            display={{ base: "block", md: "none" }}
        >
            <Flex justify="space-around" align="center" h="64px" maxW="480px" mx="auto" role="list">
                {navItems.map((item) => {
                    const isActive =
                        item.href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.href);
                    return (
                        <Link key={item.href} href={item.href} style={{ flex: 1 }}>
                            <Flex
                                direction="column"
                                align="center"
                                justify="center"
                                gap="2px"
                                py="6px"
                                position="relative"
                                role="listitem"
                                aria-current={isActive ? "page" : undefined}
                                data-tour={
                                    item.href === "/marketplace" ? "mobile-marketplace"
                                    : item.href === "/mentorship" ? "mobile-mentorship"
                                    : item.href === "/profile" ? "mobile-profile"
                                    : undefined
                                }
                            >
                                <AnimatePresence>
                                    {isActive && (
                                        <MotionBox
                                            layoutId="nav-indicator"
                                            position="absolute"
                                            top="-1px"
                                            left="25%"
                                            right="25%"
                                            h="3px"
                                            bg="brand.primary"
                                            borderRadius="full"
                                            initial={{ opacity: 0 }}
                                            animate={{ opacity: 1 }}
                                            exit={{ opacity: 0 }}
                                            transition={{ type: "spring", stiffness: 400, damping: 30 } as never}
                                        />
                                    )}
                                </AnimatePresence>
                                <Box position="relative">
                                    <Icon
                                        as={item.icon}
                                        boxSize="24px"
                                        color={isActive ? "brand.primary" : "fg.muted"}
                                        transition="color 0.2s"
                                        aria-hidden="true"
                                    />
                                </Box>
                                <Text
                                    fontSize="12px"
                                    fontWeight={isActive ? "600" : "500"}
                                    color={isActive ? "brand.primary" : "fg.muted"}
                                    lineHeight="1"
                                    transition="color 0.2s"
                                >
                                    {t(item.label)}
                                </Text>
                            </Flex>
                        </Link>
                    );
                })}
            </Flex>
        </Box>
    );
}
