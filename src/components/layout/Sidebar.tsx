"use client";

import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
    LuHouse,
    LuStore,
    LuBookOpen,
    LuUser,
    LuUsers,
} from "react-icons/lu";

const sidebarItems = [
    { label: "Início", href: "/", icon: LuHouse },
    { label: "Marketplace", href: "/marketplace", icon: LuStore },
    { label: "Aprender", href: "/learn", icon: LuBookOpen },
    { label: "Mentorias", href: "/mentorship", icon: LuUsers },
    { label: "Perfil", href: "/profile", icon: LuUser },
];

export function Sidebar() {
    const pathname = usePathname();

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
            <Box px="12px" mb="32px">
                <Text fontSize="xl" fontWeight="800" color="brand.primary">
                    Casa da União
                </Text>
                <Text fontSize="xs" color="fg.muted" mt="2px">
                    Empreendedorismo & Educação
                </Text>
            </Box>

            {/* Nav Items */}
            <Flex direction="column" gap="4px" flex="1">
                {sidebarItems.map((item) => {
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
            </Flex>
        </Box>
    );
}
