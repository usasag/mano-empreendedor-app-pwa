"use client";

import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import {
    MdHome,
    MdStorefront,
    MdMenuBook,
    MdPerson,
} from "react-icons/md";

const sidebarItems = [
    { label: "Início", href: "/", icon: MdHome },
    { label: "Marketplace", href: "/marketplace", icon: MdStorefront },
    { label: "Aprender", href: "/learn", icon: MdMenuBook },
    { label: "Perfil", href: "/profile", icon: MdPerson },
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
            bg="white"
            borderRight="1px solid"
            borderColor="gray.100"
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
                <Text fontSize="xs" color="gray.500" mt="2px">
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
                                bg={isActive ? "blue.50" : "transparent"}
                                color={isActive ? "brand.primary" : "gray.600"}
                                fontWeight={isActive ? "600" : "500"}
                                fontSize="sm"
                                transition="all 0.15s"
                                _hover={{ bg: isActive ? "blue.50" : "gray.50" }}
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
