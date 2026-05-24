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
    LuFileText,
    LuMenu,
    LuLifeBuoy,
    LuChartNoAxesCombined,
    LuBell,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useCartCount } from "@/features/cart/store";
import { useState, useSyncExternalStore } from "react";
import { ColorModeButton } from "@/components/ui/color-mode";
import {
    DrawerRoot,
    DrawerContent,
    DrawerBody,
    DrawerCloseTrigger,
} from "@/components/ui/drawer";

const mainNavItems = [
    { label: "Início", href: "/", icon: LuHouse },
    { label: "Mercado", href: "/marketplace", icon: LuStore },
    { label: "Aprender", href: "/learn", icon: LuBookOpen },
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

export function MobileMenu() {
    const pathname = usePathname();
    const { profile } = useAuthStore();
    const itemCount = useCartCount();
    const [open, setOpen] = useState(false);
    const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
    const cartCount = hydrated ? itemCount : 0;

    const role = profile?.role;
    const showSeller = role === "vendedor" || role === "administrador" || profile?.interests?.includes("vendedor");
    const showInstructor = role === "instrutor" || role === "administrador" || profile?.interests?.includes("instrutor");
    const showAdmin = role === "administrador";

    const handleNavClick = () => {
        setOpen(false);
    };

    return (
        <DrawerRoot open={open} onOpenChange={(e) => setOpen(e.open)} placement="start">
            <Flex
                as="button"
                p="8px"
                gap="6px"
                align="center"
                onClick={() => setOpen(true)}
                aria-label="Abrir menu"
                cursor="pointer"
                minW="44px"
                minH="44px"
            >
                <Icon as={LuMenu} boxSize="24px" color="fg.default" />
            </Flex>

            <DrawerContent maxW="280px" bg="bg.surface">
                <DrawerCloseTrigger />
                <DrawerBody p="0" overflowY="auto">
                    <Flex direction="column" h="100%">
                        <Flex direction="column" align="center" px="16px" py="24px" borderBottom="1px solid" borderColor="border.default">
                            <Image
                                src="/pro-familia-logo-light.png"
                                alt="Mercado Pró-Familia"
                                w="80px"
                                h="auto"
                                objectFit="contain"
                                mb="8px"
                                _dark={{ display: "none" }}
                            />
                            <Image
                                src="/pro-familia-logo-dark.png"
                                alt="Mercado Pró-Familia"
                                w="80px"
                                h="auto"
                                objectFit="contain"
                                mb="8px"
                                display="none"
                                _dark={{ display: "block" }}
                            />
                            <Text fontSize="md" fontWeight="800" color="brand.primary">
                                Mercado Pró-Familia
                            </Text>
                            <Text fontSize="xs" color="fg.muted" mt="2px">
                                Impulsionando o Empreendedorismo
                            </Text>
                        </Flex>

                        <Flex direction="column" gap="2px" flex="1" py="12px" px="8px">
                            {mainNavItems.map((item) => {
                                const isActive =
                                    item.href === "/"
                                        ? pathname === "/"
                                        : pathname.startsWith(item.href);
                                return (
                                    <Link key={item.href} href={item.href} onClick={handleNavClick}>
                                        <Flex
                                            align="center"
                                            gap="12px"
                                            px="12px"
                                            py="10px"
                                            borderRadius="10px"
                                            bg={isActive ? "brand.primary/10" : "transparent"}
                                            color={isActive ? "brand.primary" : "fg.default"}
                                            fontWeight={isActive ? "600" : "500"}
                                            fontSize="sm"
                                            transition="all 0.15s"
                                            _hover={{ bg: isActive ? "brand.primary/15" : "bg.panel" }}
                                        >
                                            <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                            <Text>{item.label}</Text>
                                        </Flex>
                                    </Link>
                                );
                            })}

                            <Link href="/cart" onClick={handleNavClick}>
                                <Flex
                                    align="center"
                                    gap="12px"
                                    px="12px"
                                    py="10px"
                                    borderRadius="10px"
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
                                                fontSize="11px"
                                                fontWeight="700"
                                                align="center"
                                                justify="center"
                                            >
                                                {cartCount > 9 ? "9+" : cartCount}
                                            </Flex>
                                        )}
                                    </Box>
                                    <Text>Carrinho</Text>
                                </Flex>
                            </Link>

                            {showSeller && (
                                <>
                                    <Box h="1px" bg="border.default" my="8px" mx="8px" />
                                    <Text fontSize="11px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                                        Vendedor
                                    </Text>
                                    {sellerNavItems.map((item) => {
                                        const isActive = pathname.startsWith(item.href);
                                        return (
                                            <Link key={item.href} href={item.href} onClick={handleNavClick}>
                                                <Flex
                                                    align="center"
                                                    gap="12px"
                                                    px="12px"
                                                    py="10px"
                                                    borderRadius="10px"
                                                    bg={isActive ? "green.50" : "transparent"}
                                                    color={isActive ? "green.600" : "fg.default"}
                                                    fontWeight={isActive ? "600" : "500"}
                                                    fontSize="sm"
                                                    transition="all 0.15s"
                                                    _hover={{ bg: isActive ? "green.100" : "bg.panel" }}
                                                >
                                                    <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                                    <Text>{item.label}</Text>
                                                </Flex>
                                            </Link>
                                        );
                                    })}
                                </>
                            )}

                            {showInstructor && (
                                <>
                                    {!showSeller && <Box h="1px" bg="border.default" my="8px" mx="8px" />}
                                    <Text fontSize="11px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                                        Instrutor
                                    </Text>
                                    {instructorNavItems.map((item) => {
                                        const isActive = pathname.startsWith(item.href);
                                        return (
                                            <Link key={item.href} href={item.href} onClick={handleNavClick}>
                                                <Flex
                                                    align="center"
                                                    gap="12px"
                                                    px="12px"
                                                    py="10px"
                                                    borderRadius="10px"
                                                    bg={isActive ? "purple.50" : "transparent"}
                                                    color={isActive ? "purple.600" : "fg.default"}
                                                    fontWeight={isActive ? "600" : "500"}
                                                    fontSize="sm"
                                                    transition="all 0.15s"
                                                    _hover={{ bg: isActive ? "purple.100" : "bg.panel" }}
                                                >
                                                    <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                                    <Text>{item.label}</Text>
                                                </Flex>
                                            </Link>
                                        );
                                    })}
                                </>
                            )}

                            {showAdmin && (
                                <>
                                    <Box h="1px" bg="border.default" my="8px" mx="8px" />
                                    <Text fontSize="11px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                                        Administração
                                    </Text>
                                    {adminNavItems.map((item) => {
                                        const isActive = item.href === "/admin"
                                            ? pathname === "/admin"
                                            : pathname.startsWith(item.href);
                                        return (
                                            <Link key={item.href} href={item.href} onClick={handleNavClick}>
                                                <Flex
                                                    align="center"
                                                    gap="12px"
                                                    px="12px"
                                                    py="10px"
                                                    borderRadius="10px"
                                                    bg={isActive ? "red.50" : "transparent"}
                                                    color={isActive ? "red.600" : "fg.default"}
                                                    fontWeight={isActive ? "600" : "500"}
                                                    fontSize="sm"
                                                    transition="all 0.15s"
                                                    _hover={{ bg: isActive ? "red.100" : "bg.panel" }}
                                                >
                                                    <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                                    <Text>{item.label}</Text>
                                                </Flex>
                                            </Link>
                                        );
                                    })}
                                </>
                            )}
                        </Flex>

                        <Flex
                            align="center"
                            justify="space-between"
                            px="16px"
                            py="12px"
                            borderTop="1px solid"
                            borderColor="border.default"
                        >
                            <Text fontSize="sm" fontWeight="500" color="fg.default">
                                Modo escuro
                            </Text>
                            <ColorModeButton />
                        </Flex>
                    </Flex>
                </DrawerBody>
            </DrawerContent>
        </DrawerRoot>
    );
}
