"use client";

import { Box, Flex, Icon } from "@chakra-ui/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { LuShoppingCart } from "react-icons/lu";
import { useEffect, useState } from "react";
import { useCartStore } from "@/features/cart/store";

export function FloatingCart() {
    const pathname = usePathname();
    const [mounted, setMounted] = useState(false);
    const getItemCount = useCartStore((s) => s.getItemCount);

    useEffect(() => {
        setMounted(true);
    }, []);

    const cartCount = mounted ? getItemCount() : 0;

    // Hide on auth pages, cart page itself, or when cart is empty
    if (
        pathname.startsWith("/login") ||
        pathname.startsWith("/register") ||
        pathname.startsWith("/recovery") ||
        pathname.startsWith("/complete-profile") ||
        pathname === "/cart" ||
        cartCount === 0
    ) {
        return null;
    }

    return (
        <Box
            position="fixed"
            top="16px"
            right="16px"
            zIndex="sticky"
            display={{ base: "none", md: "block" }}
        >
            <Link href="/cart">
                <Flex
                    align="center"
                    justify="center"
                    w="48px"
                    h="48px"
                    borderRadius="full"
                    bg="bg.surface"
                    boxShadow="lg"
                    border="1px solid"
                    borderColor="border.default"
                    position="relative"
                    _hover={{
                        bg: "bg.panel",
                        transform: "scale(1.05)",
                    }}
                    transition="all 0.2s"
                >
                    <Icon
                        as={LuShoppingCart}
                        boxSize="24px"
                        color="fg.default"
                    />
                    {cartCount > 0 && (
                        <Flex
                            position="absolute"
                            top="-4px"
                            right="-4px"
                            w="20px"
                            h="20px"
                            borderRadius="full"
                            bg="red.500"
                            color="white"
                            fontSize="11px"
                            fontWeight="700"
                            align="center"
                            justify="center"
                            border="2px solid"
                            borderColor="bg.surface"
                        >
                            {cartCount > 9 ? "9+" : cartCount}
                        </Flex>
                    )}
                </Flex>
            </Link>
        </Box>
    );
}
