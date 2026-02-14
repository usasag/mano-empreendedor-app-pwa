"use client";

import { useEffect, useState } from "react";
import { Box, Flex, Text, Icon, Input, SimpleGrid, Spinner } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuStore,
    LuSearch,
    LuShoppingCart,
} from "react-icons/lu";
import { useMarketplaceStore } from "@/features/marketplace/store";
import { useCartStore } from "@/features/cart/store";
import { StoreCard } from "@/features/marketplace/components/StoreCard";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
import { REGIONS, CATEGORIES } from "@/lib/constants";
import Link from "next/link";

const MotionBox = motion.create(Box);

export default function MarketplacePage() {
    const {
        marketStores,
        marketProducts,
        loadingMarket,
        fetchMarketData,
        regionFilter,
        categoryFilter,
        setRegionFilter,
        setCategoryFilter,
        searchFilter,
        setSearchFilter,
    } = useMarketplaceStore();

    const cartItemCount = useCartStore((s) => s.getItemCount());

    const [searchInput, setSearchInput] = useState("");
    const [activeTab, setActiveTab] = useState<"products" | "stores">("products");

    useEffect(() => {
        fetchMarketData();
    }, [fetchMarketData]);

    useEffect(() => {
        const timeout = setTimeout(() => {
            setSearchFilter(searchInput);
            fetchMarketData({ search: searchInput, region: regionFilter, category: categoryFilter });
        }, 400);
        return () => clearTimeout(timeout);
    }, [searchInput, regionFilter, categoryFilter, fetchMarketData, setSearchFilter]);

    return (
        <Box as="main" aria-label="Marketplace">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb={{ base: "60px", md: "56px" }}
                borderRadius={{ base: "0 0 28px 28px", md: "20px" }}
                position="relative"
            >
                <Flex justify="space-between" align="center" mb="16px">
                    <Box>
                        <Text as="h1" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="900">
                            Marketplace
                        </Text>
                        <Text fontSize="sm" opacity={0.85}>
                            Explore produtos e lojas da comunidade
                        </Text>
                    </Box>
                    <Link href="/cart">
                        <Box position="relative" p="8px" borderRadius="12px" bg="rgba(255,255,255,0.15)" cursor="pointer">
                            <Icon as={LuShoppingCart} boxSize="24px" />
                            {cartItemCount > 0 && (
                                <Flex
                                    position="absolute"
                                    top="-4px"
                                    right="-4px"
                                    bg="red.500"
                                    borderRadius="full"
                                    w="20px"
                                    h="20px"
                                    align="center"
                                    justify="center"
                                    fontSize="xs"
                                    fontWeight="700"
                                >
                                    {cartItemCount}
                                </Flex>
                            )}
                        </Box>
                    </Link>
                </Flex>

                {/* Search Bar */}
                <Flex
                    bg="rgba(255,255,255,0.15)"
                    borderRadius="16px"
                    px="14px"
                    align="center"
                    gap="10px"
                >
                    <Icon as={LuSearch} boxSize="20px" opacity={0.7} />
                    <Input
                        value={searchInput}
                        onChange={(e) => setSearchInput(e.target.value)}
                        placeholder="Buscar produtos, lojas..."
                        border="none"
                        bg="transparent"
                        py="14px"
                        px="0"
                        color="white"
                        _focus={{ outline: "none", boxShadow: "none" }}
                        _placeholder={{ color: "rgba(255,255,255,0.6)" }}
                    />
                </Flex>
            </MotionBox>

            {/* Filters */}
            <Box px={{ base: "16px", md: "0" }} mt="-24px" position="relative" zIndex={1}>
                <Box bg="bg.surface" borderRadius="20px" p="16px" boxShadow="card">
                    <Flex gap="8px" overflowX="auto" pb="8px" css={{ "&::-webkit-scrollbar": { display: "none" } }}>
                        <Box
                            as="button"
                            onClick={() => { setRegionFilter(""); }}
                            px="14px"
                            py="6px"
                            borderRadius="full"
                            bg={!regionFilter ? "brand.primary" : "bg.panel"}
                            color={!regionFilter ? "white" : "fg.muted"}
                            fontSize="xs"
                            fontWeight="600"
                            whiteSpace="nowrap"
                            cursor="pointer"
                            transition="all 0.2s"
                        >
                            Todas
                        </Box>
                        {REGIONS.map((r) => (
                            <Box
                                key={r}
                                as="button"
                                onClick={() => { setRegionFilter(regionFilter === r ? "" : r); }}
                                px="14px"
                                py="6px"
                                borderRadius="full"
                                bg={regionFilter === r ? "brand.primary" : "bg.panel"}
                                color={regionFilter === r ? "white" : "fg.muted"}
                                fontSize="xs"
                                fontWeight="600"
                                whiteSpace="nowrap"
                                cursor="pointer"
                                transition="all 0.2s"
                            >
                                {r}
                            </Box>
                        ))}
                    </Flex>

                    <Flex gap="8px" overflowX="auto" mt="8px" css={{ "&::-webkit-scrollbar": { display: "none" } }}>
                        {CATEGORIES.map((c) => (
                            <Box
                                key={c}
                                as="button"
                                onClick={() => { setCategoryFilter(categoryFilter === c ? "" : c); }}
                                px="12px"
                                py="4px"
                                borderRadius="full"
                                border="1px solid"
                                borderColor={categoryFilter === c ? "brand.primary" : "border.default"}
                                bg={categoryFilter === c ? "brand.primary/10" : "transparent"}
                                color={categoryFilter === c ? "brand.primary" : "fg.muted"}
                                fontSize="xs"
                                fontWeight="500"
                                whiteSpace="nowrap"
                                cursor="pointer"
                                transition="all 0.2s"
                            >
                                {c}
                            </Box>
                        ))}
                    </Flex>
                </Box>
            </Box>

            {/* Tab Selector */}
            <Box px={{ base: "16px", md: "0" }} mt="20px">
                <Flex gap="0" bg="bg.panel" borderRadius="14px" p="4px">
                    <Box
                        as="button"
                        flex="1"
                        py="10px"
                        borderRadius="12px"
                        bg={activeTab === "products" ? "bg.surface" : "transparent"}
                        boxShadow={activeTab === "products" ? "sm" : "none"}
                        fontWeight="600"
                        fontSize="sm"
                        color={activeTab === "products" ? "fg.default" : "fg.muted"}
                        cursor="pointer"
                        transition="all 0.2s"
                        onClick={() => setActiveTab("products")}
                    >
                        Produtos
                    </Box>
                    <Box
                        as="button"
                        flex="1"
                        py="10px"
                        borderRadius="12px"
                        bg={activeTab === "stores" ? "bg.surface" : "transparent"}
                        boxShadow={activeTab === "stores" ? "sm" : "none"}
                        fontWeight="600"
                        fontSize="sm"
                        color={activeTab === "stores" ? "fg.default" : "fg.muted"}
                        cursor="pointer"
                        transition="all 0.2s"
                        onClick={() => setActiveTab("stores")}
                    >
                        Lojas
                    </Box>
                </Flex>
            </Box>

            {/* Content */}
            <Box px={{ base: "16px", md: "0" }} mt="20px" pb="32px">
                {loadingMarket ? (
                    <Flex justify="center" py="60px">
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : activeTab === "products" ? (
                    <>
                        <Text fontSize="sm" color="fg.muted" mb="16px">
                            {marketProducts.length} produto{marketProducts.length !== 1 ? "s" : ""} encontrado{marketProducts.length !== 1 ? "s" : ""}
                        </Text>
                        {marketProducts.length === 0 ? (
                            <Flex direction="column" align="center" py="60px" gap="12px" color="fg.muted">
                                <Icon as={LuStore} boxSize="48px" opacity={0.3} />
                                <Text fontWeight="600">Nenhum produto encontrado</Text>
                                <Text fontSize="sm">Tente outros filtros ou termos de busca</Text>
                            </Flex>
                        ) : (
                            <SimpleGrid columns={{ base: 2, md: 3, lg: 4, xl: 5 }} gap="14px">
                                {marketProducts.map((product) => (
                                    <ProductCard key={product.id} product={product} showStoreName />
                                ))}
                            </SimpleGrid>
                        )}
                    </>
                ) : (
                    <>
                        <Text fontSize="sm" color="fg.muted" mb="16px">
                            {marketStores.length} loja{marketStores.length !== 1 ? "s" : ""} encontrada{marketStores.length !== 1 ? "s" : ""}
                        </Text>
                        {marketStores.length === 0 ? (
                            <Flex direction="column" align="center" py="60px" gap="12px" color="fg.muted">
                                <Icon as={LuStore} boxSize="48px" opacity={0.3} />
                                <Text fontWeight="600">Nenhuma loja encontrada</Text>
                                <Text fontSize="sm">Tente outros filtros</Text>
                            </Flex>
                        ) : (
                            <SimpleGrid columns={{ base: 1, md: 2, lg: 3, xl: 4 }} gap="14px">
                                {marketStores.map((store) => (
                                    <StoreCard key={store.id} store={store} />
                                ))}
                            </SimpleGrid>
                        )}
                    </>
                )}
            </Box>
        </Box>
    );
}
