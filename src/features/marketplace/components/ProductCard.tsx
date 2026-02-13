"use client";

import { Box, Flex, Text, Image, Button } from "@chakra-ui/react";
import { Product } from "@/types/store";
import { motion } from "framer-motion";
import { MdAddShoppingCart } from "react-icons/md";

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
            bg="white"
            borderRadius="20px"
            overflow="hidden"
            boxShadow="0 2px 12px rgba(0,0,0,0.06)"
            position="relative"
            cursor="pointer"
        >
            <Box h="140px" bg="gray.100" position="relative">
                {product.images?.[0] ? (
                    <Image
                        src={product.images[0]}
                        alt={product.title}
                        w="100%"
                        h="100%"
                        objectFit="cover"
                    />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" color="gray.400" fontSize="sm">
                        Sem Foto
                    </Flex>
                )}
            </Box>

            <Box p="14px">
                {showStoreName && (
                    <Text fontSize="xs" color="gray.500" mb="2px">
                        {product.storeName}
                    </Text>
                )}
                <Text fontWeight="600" fontSize="sm" color="gray.800" lineClamp={2} lineHeight="1.3" mb="6px">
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
                        bg="blue.50"
                        color="brand.primary"
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        _hover={{ bg: "brand.primary", color: "white" }}
                        transition="all 0.2s"
                    >
                        <MdAddShoppingCart size={16} />
                    </Box>
                </Flex>
            </Box>
        </MotionBox>
    );
}
