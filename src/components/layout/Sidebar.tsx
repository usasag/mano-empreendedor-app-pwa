"use client";

import { Box, Flex, Text, Icon, Image } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
    LuHouse,
    LuStore,
    LuBookOpen,
    LuUser,
    LuUsers,
    LuShoppingCart,
    LuShieldCheck,
    LuGraduationCap,
    LuCalendar,
    LuCalendarDays,
    LuFileText,
    LuMessageCircle,
    LuLifeBuoy,
    LuChartNoAxesCombined,
    LuBell,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useCartCount } from "@/features/cart/store";
import { useNotificationStore } from "@/features/notifications/store";
import { useSyncExternalStore } from "react";
import { ColorModeButton } from "@/components/ui/color-mode";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const mainNavItems = [
    { label: "Início", href: "/", icon: LuHouse },
    { label: "Mercado", href: "/marketplace", icon: LuStore },
    { label: "Bazar do Desapego", href: "/desapega", icon: LuMessageCircle },
    { label: "Cursos", href: "/learn", icon: LuBookOpen },
    { label: "Eventos", href: "/events", icon: LuCalendar },
    { label: "Recursos e Tutoriais", href: "/resources", icon: LuFileText },
    { label: "Mentorias", href: "/mentorship", icon: LuUsers },
    { label: "Tickets", href: "/tickets", icon: LuLifeBuoy },
    { label: "Notificações", href: "/notifications", icon: LuBell },
    { label: "Perfil", href: "/profile", icon: LuUser },
];

const sellerNavItems = [
    { label: "Minhas Lojas", href: "/my-store", icon: LuStore },
];

const instructorNavItems = [
    { label: "Meus Cursos", href: "/my-courses", icon: LuGraduationCap },
];

const adminNavItems = [
    { label: "Painel Admin", href: "/admin", icon: LuShieldCheck },
    { label: "Métricas", href: "/admin/metrics", icon: LuChartNoAxesCombined },
];

import { LanguageToggle } from "./LanguageToggle";

export function Sidebar() {
    const pathname = usePathname();
    const { t } = useLanguage();
    const { profile } = useAuthStore();
    const itemCount = useCartCount();
    const unreadCount = useNotificationStore((s) => s.unreadCount);
    const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
    const cartCount = hydrated ? itemCount : 0;
    const role = profile?.role;
    const showSeller = role === "vendedor" || role === "administrador" || profile?.interests?.includes("vendedor");
    const showInstructor = role === "instrutor" || role === "administrador" || profile?.interests?.includes("instrutor");
    const showAdmin = role === "administrador";
    // Organisers get the events area; admins already reach it from the panel,
    // but the shortcut costs nothing and keeps the two paths identical.
    const showEventManager = role === "organizador" || role === "administrador";

    return (
        <Box
            as="aside"
            aria-label={t("navigation.sidebarLabel")}
            display={{ base: "none", md: "flex" }}
            flexDirection="column"
            w="240px"
            h="100dvh"
            bg="bg.surface"
            borderRight="1px solid"
            borderColor="border.default"
            position="fixed"
            left="0"
            top="0"
            pt="24px"
            px="12px"
            zIndex="sticky"
            overflow="hidden"
        >
            {/* Logo / Brand */}
            <Flex direction="column" align="center" px="12px" mb="32px">
                <Image
                    src="/pro-familia-wordmark-light.png"
                    alt={t("common.appName")}
                    w="180px"
                    h="auto"
                    objectFit="contain"
                    mb="10px"
                    _dark={{ display: "none" }}
                />
                <Image
                    src="/pro-familia-wordmark-dark.png"
                    alt={t("common.appName")}
                    w="180px"
                    h="auto"
                    objectFit="contain"
                    mb="10px"
                    display="none"
                    _dark={{ display: "block" }}
                />
                <Text fontSize="xs" color="fg.muted" textAlign="center">
                    {t("login.subtitle")}
                </Text>
            </Flex>

            {/* Main Nav Items */}
            <Flex direction="column" gap="4px" flex="1" minH={0} overflowY="auto" pr="4px" pb="8px">
                {mainNavItems.map((item) => {
                    const isActive =
                        item.href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.href);
                    return (
                        <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined}>
                            <Flex
                                align="center"
                                gap="12px"
                                px="12px"
                                py="10px"
                                borderRadius="12px"
                                bg={isActive ? "brand.primary/10" : "transparent"}
                                color={isActive ? "brand.primary" : "fg.default"}
                                fontWeight={isActive ? "600" : "500"}
                                fontSize="sm"
                                transition="all 0.15s"
                                _hover={{ bg: isActive ? "brand.primary/15" : "bg.panel" }}
                                data-tour={
                                    item.href === "/marketplace" ? "sidebar-marketplace"
                                    : item.href === "/learn" ? "sidebar-learn"
                                    : undefined
                                }
                            >
                                <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                <Text>{
                                    item.href === "/" ? t("navigation.home")
                                    : item.href === "/marketplace" ? t("navigation.marketplace")
                                    : item.href === "/desapega" ? t("navigation.bazaar")
                                    : item.href === "/learn" ? t("navigation.learn")
                                    : item.href === "/events" ? t("navigation.events")
                                    : item.href === "/resources" ? t("navigation.resources")
                                    : item.href === "/mentorship" ? t("navigation.mentorship")
                                    : item.href === "/tickets" ? t("navigation.tickets")
                                    : item.href === "/notifications" ? t("navigation.notifications")
                                    : item.href === "/profile" ? t("navigation.profile")
                                    : item.label
                                }</Text>
                                {item.href === "/notifications" && unreadCount > 0 && (
                                    <Flex
                                        ml="auto"
                                        minW="18px"
                                        h="18px"
                                        px="6px"
                                        borderRadius="full"
                                        bg="red.500"
                                        color="white"
                                        fontSize="10px"
                                        fontWeight="700"
                                        align="center"
                                        justify="center"
                                    >
                                        {unreadCount > 9 ? "9+" : unreadCount}
                                    </Flex>
                                )}
                            </Flex>
                        </Link>
                    );
                })}

                {/* Cart Link */}
                <Link href="/cart" aria-current={pathname === "/cart" ? "page" : undefined}>
                    <Flex
                        align="center"
                        gap="12px"
                        px="12px"
                        py="10px"
                        data-tour="sidebar-cart"
                        borderRadius="12px"
                        bg={pathname === "/cart" ? "brand.primary/10" : "transparent"}
                        color={pathname === "/cart" ? "brand.primary" : "fg.default"}
                        fontWeight={pathname === "/cart" ? "600" : "500"}
                        fontSize="sm"
                        transition="all 0.15s"
                        _hover={{ bg: pathname === "/cart" ? "brand.primary/15" : "bg.panel" }}
                        opacity={cartCount === 0 ? 0.4 : 1}
                    >
                        <Box position="relative">
                            <Icon as={LuShoppingCart} boxSize="20px" aria-hidden="true" />
                            {cartCount > 0 && (
                                <Flex
                                    position="absolute"
                                    top="-6px"
                                    right="-8px"
                                    w="16px"
                                    h="16px"
                                    borderRadius="full"
                                    bg="red.500"
                                    color="white"
                                    fontSize="10px"
                                    fontWeight="700"
                                    align="center"
                                    justify="center"
                                >
                                    {cartCount > 9 ? "9+" : cartCount}
                                </Flex>
                            )}
                        </Box>
                        <Text>{t("navigation.cart")}</Text>
                    </Flex>
                </Link>

                {/* Seller Section */}
                {showSeller && (
                    <>
                        <Box h="1px" bg="border.default" my="8px" mx="12px" />
                        <Text fontSize="10px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                            {t("navigation.seller")}
                        </Text>
                        {sellerNavItems.map((item) => {
                            const isActive = pathname.startsWith(item.href);
                            return (
                                <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined}>
                                    <Flex
                                        align="center"
                                        gap="12px"
                                        px="12px"
                                        py="10px"
                                        borderRadius="12px"
                                        bg={isActive ? "green.50" : "transparent"}
                                        color={isActive ? "green.600" : "fg.default"}
                                        fontWeight={isActive ? "600" : "500"}
                                        fontSize="sm"
                                        transition="all 0.15s"
                                        _hover={{ bg: isActive ? "green.100" : "bg.panel" }}
                                        data-tour={item.href === "/my-store" ? "sidebar-my-store" : undefined}
                                    >
                                        <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                        <Text>{item.href === "/my-store" ? t("navigation.myStores") : item.label}</Text>
                                    </Flex>
                                </Link>
                            );
                        })}
                    </>
                )}

                {/* Instructor Section */}
                {showInstructor && (
                    <>
                        {!showSeller && <Box h="1px" bg="border.default" my="8px" mx="12px" />}
                        <Text fontSize="10px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                            {t("navigation.instructor")}
                        </Text>
                        {instructorNavItems.map((item) => {
                            const isActive = pathname.startsWith(item.href);
                            return (
                                <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined}>
                                    <Flex
                                        align="center"
                                        gap="12px"
                                        px="12px"
                                        py="10px"
                                        borderRadius="12px"
                                        bg={isActive ? "purple.50" : "transparent"}
                                        color={isActive ? "purple.600" : "fg.default"}
                                        fontWeight={isActive ? "600" : "500"}
                                        fontSize="sm"
                                        transition="all 0.15s"
                                        _hover={{ bg: isActive ? "purple.100" : "bg.panel" }}
                                        data-tour={item.href === "/my-courses" ? "sidebar-my-courses" : undefined}
                                    >
                                        <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                        <Text>{item.href === "/my-courses" ? t("navigation.myCourses") : item.label}</Text>
                                    </Flex>
                                </Link>
                            );
                        })}
                    </>
                )}

                {/* Event organiser section */}
                {showEventManager && (
                    <>
                        <Box h="1px" bg="border.default" my="8px" mx="12px" />
                        <Text fontSize="10px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                            {t("navigation.events")}
                        </Text>
                        <Link href="/manage-events" aria-current={pathname.startsWith("/manage-events") ? "page" : undefined}>
                            <Flex
                                align="center"
                                gap="12px"
                                px="12px"
                                py="10px"
                                borderRadius="12px"
                                bg={pathname.startsWith("/manage-events") ? "blue.50" : "transparent"}
                                color={pathname.startsWith("/manage-events") ? "blue.600" : "fg.default"}
                                fontWeight={pathname.startsWith("/manage-events") ? "600" : "500"}
                                fontSize="sm"
                                transition="all 0.15s"
                                _hover={{ bg: pathname.startsWith("/manage-events") ? "blue.100" : "bg.panel" }}
                            >
                                <Icon as={LuCalendarDays} boxSize="20px" aria-hidden="true" />
                                <Text>{t("navigation.manageEvents")}</Text>
                            </Flex>
                        </Link>
                    </>
                )}

                {/* Admin Section */}
                {showAdmin && (
                    <>
                        <Box h="1px" bg="border.default" my="8px" mx="12px" />
                        <Text fontSize="10px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                            {t("navigation.administration")}
                        </Text>
                        {adminNavItems.map((item) => {
                            const isActive = item.href === "/admin"
                                ? pathname === "/admin"
                                : pathname.startsWith(item.href);
                            return (
                                <Link key={item.href} href={item.href} aria-current={isActive ? "page" : undefined}>
                                    <Flex
                                        align="center"
                                        gap="12px"
                                        px="12px"
                                        py="10px"
                                        borderRadius="12px"
                                        bg={isActive ? "red.50" : "transparent"}
                                        color={isActive ? "red.600" : "fg.default"}
                                        fontWeight={isActive ? "600" : "500"}
                                        fontSize="sm"
                                        transition="all 0.15s"
                                        _hover={{ bg: isActive ? "red.100" : "bg.panel" }}
                                    >
                                        <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                        <Text>{item.href === "/admin" ? t("navigation.adminPanel") : item.href === "/admin/metrics" ? t("navigation.metrics") : item.label}</Text>
                                    </Flex>
                                </Link>
                            );
                        })}
                    </>
                )}
            </Flex>

            {/* Language Toggle */}
            <Flex
                flexShrink={0}
                align="center"
                justify="space-between"
                px="12px"
                py="12px"
                borderTop="1px solid"
                borderColor="border.default"
            >
                <Text fontSize="sm" fontWeight="500" color="fg.default">
                    {t("navigation.language")}
                </Text>
                <LanguageToggle />
            </Flex>

            {/* Dark/Light Mode Toggle */}
            <Flex
                flexShrink={0}
                align="center"
                justify="space-between"
                px="12px"
                py="12px"
                borderTop="1px solid"
                borderColor="border.default"
                mt="0"
            >
                <Text fontSize="sm" fontWeight="500" color="fg.default">
                    {t("navigation.darkMode")}
                </Text>
                <ColorModeButton size="md" />
            </Flex>
        </Box>
    );
}
