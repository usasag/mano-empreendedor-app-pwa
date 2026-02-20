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
    LuMessageCircle,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useCartStore } from "@/features/cart/store";
import { useEffect, useState } from "react";
import { ColorModeButton } from "@/components/ui/color-mode";

const mainNavItems = [
    { label: "Inicio", href: "/", icon: LuHouse },
    { label: "Mano Empreendedor", href: "/marketplace", icon: LuStore },
    { label: "Bazar do Desapego", href: "/desapega", icon: LuMessageCircle },
    { label: "Aprender", href: "/learn", icon: LuBookOpen },
    { label: "Eventos", href: "/events", icon: LuCalendar },
    { label: "Recursos", href: "/resources", icon: LuFileText },
    { label: "Mentorias", href: "/mentorship", icon: LuUsers },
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
];

export function Sidebar() {
    const pathname = usePathname();
    const { profile } = useAuthStore();
    const getItemCount = useCartStore((s) => s.getItemCount);
    const [mounted, setMounted] = useState(false);

    useEffect(() => {
        setMounted(true);
    }, []);

    const cartCount = mounted ? getItemCount() : 0;
    const role = mounted ? profile?.role : null;
    const showSeller = role === "vendedor" || role === "administrador" || (mounted && profile?.interests?.includes("vendedor"));
    const showInstructor = role === "instrutor" || role === "administrador";
    const showAdmin = role === "administrador";

    return (
        <Box
            as="aside"
            aria-label="Menu lateral"
            display={{ base: "none", md: "flex" }}
            flexDirection="column"
            w="240px"
            minH="100dvh"
            bg="bg.surface"
            borderRight="1px solid"
            borderColor="border.default"
            position="fixed"
            left="0"
            top="0"
            pt="24px"
            px="12px"
            zIndex="sticky"
        >
            {/* Logo / Brand */}
            <Flex direction="column" align="center" px="12px" mb="32px">
                <Image
                    src="/casa_da_uniao_logo.png"
                    alt="Casa da União"
                    w="120px"
                    h="auto"
                    objectFit="contain"
                    mb="8px"
                />
                <Text fontSize="lg" fontWeight="800" color="brand.primary">
                    Casa da União
                </Text>
                <Text fontSize="xs" color="fg.muted" mt="2px">
                    Empreendedorismo & Educação
                </Text>
            </Flex>

            {/* Main Nav Items */}
            <Flex direction="column" gap="4px" flex="1">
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
                            >
                                <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                <Text>{item.label}</Text>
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
                        <Text>Carrinho</Text>
                    </Flex>
                </Link>

                {/* Seller Section */}
                {showSeller && (
                    <>
                        <Box h="1px" bg="border.default" my="8px" mx="12px" />
                        <Text fontSize="10px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                            Vendedor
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
                                    >
                                        <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                        <Text>{item.label}</Text>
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
                            Instrutor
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
                                    >
                                        <Icon as={item.icon} boxSize="20px" aria-hidden="true" />
                                        <Text>{item.label}</Text>
                                    </Flex>
                                </Link>
                            );
                        })}
                    </>
                )}

                {/* Admin Section */}
                {showAdmin && (
                    <>
                        <Box h="1px" bg="border.default" my="8px" mx="12px" />
                        <Text fontSize="10px" fontWeight="600" color="fg.muted" textTransform="uppercase" px="12px" mb="4px">
                            Administracao
                        </Text>
                        {adminNavItems.map((item) => {
                            const isActive = pathname.startsWith(item.href);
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
                                        <Text>{item.label}</Text>
                                    </Flex>
                                </Link>
                            );
                        })}
                    </>
                )}
            </Flex>

            {/* Dark/Light Mode Toggle */}
            <Flex
                align="center"
                justify="space-between"
                px="12px"
                py="12px"
                borderTop="1px solid"
                borderColor="border.default"
                mt="8px"
            >
                <Text fontSize="sm" fontWeight="500" color="fg.default">
                    Modo escuro
                </Text>
                <ColorModeButton />
            </Flex>
        </Box>
    );
}
