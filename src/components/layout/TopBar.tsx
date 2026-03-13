"use client";

import { Box, Flex, Text, Image, Icon } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ColorModeButton } from "@/components/ui/color-mode";
import { LuShoppingCart } from "react-icons/lu";
import { useCartStore } from "@/features/cart/store";
import { MobileMenu } from "./MobileMenu";
import { useColorModeValue } from "@/components/ui/color-mode";

export function TopBar() {
    const pathname = usePathname();
    const getItemCount = useCartStore((s) => s.getItemCount);
    const cartCount = getItemCount();
    const logoSrc = useColorModeValue("/pro-familia-logo-light.png", "/pro-familia-logo-dark.png");

    // Hide on auth pages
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
            as="header"
            position="sticky"
            top="0"
            left="0"
            right="0"
            zIndex="sticky"
            bg="bg.surface"
            borderBottom="1px solid"
            borderColor="border.default"
            display={{ base: "block", md: "none" }}
        >
            <Flex
                align="center"
                justify="space-between"
                h="56px"
                px="16px"
                pt="env(safe-area-inset-top)"
            >
                {/* Left side: Hamburger menu + Logo */}
                <Flex align="center" gap="8px">
                    <MobileMenu />
                    <Link href="/">
                        <Flex align="center" gap="8px">
                            <Image
                                src={logoSrc}
                                alt="Mercado LPA"
                                w="32px"
                                h="32px"
                                objectFit="contain"
                            />
                            <Text fontSize="md" fontWeight="700" color="brand.primary">
                                Mercado LPA
                            </Text>
                        </Flex>
                    </Link>
                </Flex>

                {/* Right side: Cart + Dark mode toggle */}
                <Flex align="center" gap="4px">
                    <Link href="/cart">
                        <Box position="relative" p="8px" opacity={cartCount === 0 ? 0.4 : 1}>
                            <Icon
                                as={LuShoppingCart}
                                boxSize="22px"
                                color="fg.default"
                            />
                            {cartCount > 0 && (
                                <Flex
                                    position="absolute"
                                    top="2px"
                                    right="2px"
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
                    </Link>
                    <ColorModeButton />
                </Flex>
            </Flex>
        </Box>
    );
}
