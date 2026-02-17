"use client";

import { Box, Flex, Text, Image } from "@chakra-ui/react";
import { Product } from "@/types/store";
import { motion } from "framer-motion";
import { LuShoppingCart, LuCheck } from "react-icons/lu";
import { useCartStore } from "@/features/cart/store";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";

const MotionBox = motion.create(Box);

interface ProductCardProps {
    product: Product;
    showStoreName?: boolean;
}

export function ProductCard({ product, showStoreName = false }: ProductCardProps) {
    const addItem = useCartStore((s) => s.addItem);
    const items = useCartStore((s) => s.items);
    const [justAdded, setJustAdded] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const router = useRouter();

    useEffect(() => {
        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, []);

    const isInCart = items.some((item) => item.product.id === product.id);

    const handleAddToCart = (e: React.MouseEvent) => {
        e.stopPropagation();
        addItem(product);
        setJustAdded(true);
        if (timerRef.current) clearTimeout(timerRef.current);
        timerRef.current = setTimeout(() => setJustAdded(false), 1500);
    };

    const handleCardClick = () => {
        router.push(`/marketplace/${product.storeId}/product/${product.id}`);
    };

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
            onClick={handleCardClick}
            role="link"
            tabIndex={0}
            onKeyDown={(e: React.KeyboardEvent) => {
                if (e.key === "Enter" || e.key === " ") {
                    e.preventDefault();
                    handleCardClick();
                }
            }}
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
                    <Box
                        as="button"
                        onClick={handleAddToCart}
                        aria-label={isInCart ? "Produto no carrinho" : "Adicionar ao carrinho"}
                        w="32px"
                        h="32px"
                        borderRadius="10px"
                        bg={isInCart || justAdded ? "green.500" : "brand.primary/10"}
                        color={isInCart || justAdded ? "white" : "brand.primary"}
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        _hover={{ bg: isInCart ? "green.600" : "brand.primary", color: "white" }}
                        transition="all 0.2s"
                    >
                        {justAdded || isInCart ? <LuCheck size={16} /> : <LuShoppingCart size={16} />}
                    </Box>
                </Flex>
            </Box>
        </MotionBox>
    );
}
