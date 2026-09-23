"use client";

import { Box, Flex, Text, Badge, Icon } from "@chakra-ui/react";
import { FitImage } from "@/components/ui/fit-image";
import { Product } from "@/types/store";
import { motion } from "framer-motion";
import { LuShoppingCart, LuCheck, LuStar, LuSparkles } from "react-icons/lu";
import { useCartStore } from "@/features/cart/store";
import { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { formatProductPrice, isPriceOnRequest } from "@/features/marketplace/price";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MotionBox = motion.create(Box);

interface ProductCardProps {
    product: Product;
    showStoreName?: boolean;
}

function isProductNew(product: Product): boolean {
    if (!product.createdAt) return false;
    const createdDate = product.createdAt instanceof Date
        ? product.createdAt
        : new Date(product.createdAt as unknown as string);
    if (isNaN(createdDate.getTime())) return false;
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    return createdDate > oneMonthAgo;
}

function isProductFeatured(product: Product): boolean {
    if (!product.is_featured) return false;
    if (!product.featuredUntil) return true;
    const untilDate = product.featuredUntil instanceof Date
        ? product.featuredUntil
        : new Date(product.featuredUntil as unknown as string);
    if (isNaN(untilDate.getTime())) return true;
    return untilDate > new Date();
}

export function ProductCard({ product, showStoreName = false }: ProductCardProps) {
    const { locale } = useLanguage();
    const addItem = useCartStore((s) => s.addItem);
    const items = useCartStore((s) => s.items);
    const [justAdded, setJustAdded] = useState(false);
    const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
    const router = useRouter();

    const isNew = isProductNew(product) && (product.rating_count === 0 || !product.rating_count);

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
            <Box aspectRatio={1} bg="bg.panel" position="relative" overflow="hidden">
                {product.images?.[0] ? (
                    <FitImage src={product.images[0]} alt={product.title} kind="productPhoto" w="100%" h="100%" />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" color="fg.muted" fontSize="sm" bg="bg.panel" direction="column" gap="1">
                        <Icon as={LuShoppingCart} boxSize="24px" opacity={0.4} />
                    </Flex>
                )}

                {isNew && (
                    <Badge
                        position="absolute"
                        top="8px"
                        left="8px"
                        colorPalette="green"
                        variant="solid"
                        borderRadius="full"
                        px="8px"
                        py="2px"
                        fontSize="xs"
                        fontWeight="600"
                        display="flex"
                        alignItems="center"
                        gap="4px"
                    >
                        <Icon as={LuSparkles} boxSize="10px" />
                        Novo
                    </Badge>
                )}

                {!isNew && isProductFeatured(product) && (
                    <Badge
                        position="absolute"
                        top="8px"
                        left="8px"
                        colorPalette="yellow"
                        variant="solid"
                        borderRadius="full"
                        px="8px"
                        py="2px"
                        fontSize="xs"
                        fontWeight="600"
                        display="flex"
                        alignItems="center"
                        gap="4px"
                    >
                        <Icon as={LuStar} boxSize="10px" />
                        Destaque
                    </Badge>
                )}

                {product.rating_avg > 0 && (
                    <Flex
                        position="absolute"
                        top={isNew ? "8px" : "8px"}
                        right="8px"
                        align="center"
                        gap="2px"
                        bg="rgba(255,255,255,0.95)"
                        px="6px"
                        py="2px"
                        borderRadius="full"
                        boxShadow="sm"
                    >
                        <Icon as={LuStar} boxSize="12px" color="orange.400" />
                        <Text fontSize="xs" fontWeight="700" color="orange.600">
                            {product.rating_avg.toFixed(1)}
                        </Text>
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
                    <Text
                        fontWeight="800"
                        fontSize={isPriceOnRequest(product) ? "sm" : "md"}
                        color="brand.primary"
                        lineClamp={1}
                    >
                        {formatProductPrice(product, locale)}
                    </Text>
                    <Box
                        as="button"
                        onClick={handleAddToCart}
                        aria-label={isInCart ? "Produto no carrinho" : "Adicionar ao carrinho"}
                        w="44px"
                        h="44px"
                        borderRadius="12px"
                        bg={isInCart || justAdded ? "green.500" : "brand.primary/10"}
                        color={isInCart || justAdded ? "white" : "brand.primary"}
                        display="flex"
                        alignItems="center"
                        justifyContent="center"
                        _hover={{ bg: isInCart ? "green.600" : "brand.primary", color: "white" }}
                        transition="all 0.2s"
                    >
                        {justAdded || isInCart ? <LuCheck size={20} /> : <LuShoppingCart size={20} />}
                    </Box>
                </Flex>
            </Box>
        </MotionBox>
    );
}
