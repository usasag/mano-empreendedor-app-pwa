"use client";

import { Box, Flex, Text, Image } from "@chakra-ui/react";
import { Product } from "@/types/store";
import { motion } from "framer-motion";
import { LuShoppingCart } from "react-icons/lu";

const MotionBox = motion.create(Box);

interface ProductCardProps {
    product: Product;
    showStoreName?: boolean;
}

export function ProductCard({ product, showStoreName = false }: ProductCardProps) {
    return (
        <MotionBox
            whileHover={{ y: -4, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}
            transition={{ duration: 0.2 }}
            bg="bg.surface"
            borderRadius="20px"
            overflow="hidden"
            boxShadow="card"
            position="relative"
            cursor="pointer"
        >
            <Box h="140px" bg="bg.panel" position="relative">
                {product.images?.[0] ? (
                    <Image
                        src={product.images[0]}
                        alt={product.title}
                        w="100%"
                        h="100%"
                        objectFit="cover"
                    />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" color="fg.muted" fontSize="sm">
                        Sem Foto
                    </Flex>
                )}
            </Box>

            <Box p="14px">
                {showStoreName && (
                    <Text fontSize="xs" color="fg.muted" mb="2px">
                        {product.storeName}
                    </Text>
                )}
                <Text fontWeight="600" fontSize="sm" color="fg.default" lineClamp={2} lineHeight="1.3" mb="6px">
                    {product.title}
                </Text>

                <Flex align="center" justify="space-between" mt="auto">
                    <Text fontWeight="800" fontSize="md" color="brand.primary">
                        {new Intl.NumberFormat("pt-BR", {
                            style: "currency",
                            currency: "BRL",
                        }).format(product.price)}
                    </Text>
                    {/* Add to cart placeholder button */}
                    <Box
                        as="button"
                        w="32px"
                        h="32px"
                        borderRadius="10px"
                        bg="brand.primary/10"
                        color="brand.primary"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        _hover={{ bg: "brand.primary", color: "white" }}
                        transition="all 0.2s"
                    >
                        <LuShoppingCart size={16} />
                    </Box>
                </Flex>
            </Box>
        </MotionBox>
    );
}
