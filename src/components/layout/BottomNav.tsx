"use client";

import { usePathname } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { motion, AnimatePresence } from "framer-motion";
import {
    LuHouse,
    LuStore,
    LuBookOpen,
    LuUser,
    LuShoppingCart,
    LuUsers,
} from "react-icons/lu";
import { useEffect, useState } from "react";
import { useCartStore } from "@/features/cart/store";

const MotionBox = motion.create(Box);

interface NavItem {
    label: string;
    href: string;
    icon: React.ElementType;
}

const navItems: NavItem[] = [
    { label: "Inicio", href: "/", icon: LuHouse },
    { label: "Marketplace", href: "/marketplace", icon: LuStore },
    { label: "Carrinho", href: "/cart", icon: LuShoppingCart },
    { label: "Aprender", href: "/learn", icon: LuBookOpen },
    { label: "Mentorias", href: "/mentorship", icon: LuUsers },
    { label: "Perfil", href: "/profile", icon: LuUser },
];

export function BottomNav() {
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);
    const getItemCount = useCartStore((s) => s.getItemCount);

    useEffect(() => {
        setMounted(true);
    }, []);

    const cartCount = mounted ? getItemCount() : 0;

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
            aria-label="Navegacao principal"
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
            <Flex justify="space-around" align="center" h="60px" maxW="480px" mx="auto" role="list">
                {navItems.map((item) => {
                    const isActive =
                        item.href === "/"
                            ? pathname === "/"
                            : pathname.startsWith(item.href);
                    const isCart = item.href === "/cart";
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
                            >
                                {mounted && (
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
                                )}
                                <Box position="relative">
                                    <Icon
                                        as={item.icon}
                                        boxSize="24px"
                                        color={isActive ? "brand.primary" : "fg.muted"}
                                        transition="color 0.2s"
                                        aria-hidden="true"
                                    />
                                    {isCart && cartCount > 0 && (
                                        <Flex
                                            position="absolute"
                                            top="-5px"
                                            right="-8px"
                                            w="16px"
                                            h="16px"
                                            borderRadius="full"
                                            bg="red.500"
                                            color="white"
                                            fontSize="9px"
                                            fontWeight="700"
                                            align="center"
                                            justify="center"
                                        >
                                            {cartCount > 9 ? "9+" : cartCount}
                                        </Flex>
                                    )}
                                </Box>
                                <Text
                                    fontSize="11px"
                                    fontWeight={isActive ? "600" : "500"}
                                    color={isActive ? "brand.primary" : "fg.muted"}
                                    lineHeight="1"
                                    transition="color 0.2s"
                                >
                                    {item.label}
                                </Text>
                            </Flex>
                        </Link>
                    );
                })}
            </Flex>
        </Box>
    );
}
