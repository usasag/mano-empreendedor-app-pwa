"use client";

import { Box, Flex, Text, Image, Icon } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ColorModeButton } from "@/components/ui/color-mode";
import { NotificationBell } from "@/components/notifications/NotificationBell";
import { LuShoppingCart } from "react-icons/lu";
import { useSyncExternalStore } from "react";
import { useCartCount } from "@/features/cart/store";
import { MobileMenu } from "./MobileMenu";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

import { LanguageToggle } from "./LanguageToggle";

export function TopBar() {
    const pathname = usePathname();
    const { t } = useLanguage();
    const itemCount = useCartCount();
    const hydrated = useSyncExternalStore(() => () => {}, () => true, () => false);
    const cartCount = hydrated ? itemCount : 0;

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
                                src="/pro-familia-logo-light.png"
                                alt="Mercado Pró-Familia"
                                w="32px"
                                h="32px"
                                objectFit="contain"
                                _dark={{ display: "none" }}
                            />
                            <Image
                                src="/pro-familia-logo-dark.png"
                                alt="Mercado Pró-Familia"
                                w="32px"
                                h="32px"
                                objectFit="contain"
                                display="none"
                                _dark={{ display: "block" }}
                            />
                            <Text fontSize="md" fontWeight="700" color="brand.primary">
                                {t("common.appName")}
                            </Text>
                        </Flex>
                    </Link>
                </Flex>

                {/* Right side: Notifications + Cart + Dark mode toggle */}
                <Flex align="center" gap="4px">
                    <NotificationBell />
                    <Link href="/cart">
                        <Box position="relative" p="10px" data-tour="mobile-cart" minW="44px" minH="44px" display="flex" alignItems="center" justifyContent="center">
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
                    <LanguageToggle />
                    <ColorModeButton size="md" />
                </Flex>
            </Flex>
        </Box>
    );
}
