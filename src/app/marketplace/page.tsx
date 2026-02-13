"use client";

import {
    Box,
    Container,
    Flex,
    Heading,
    Input,
    Icon,
    SimpleGrid,
    Text,
    Spinner,
    Button,
} from "@chakra-ui/react";
import { LuSearch, LuStore, LuShoppingBag } from "react-icons/lu";
import { useMarketplaceStore } from "@/features/marketplace/store";
import { useEffect, useState } from "react";
import { StoreCard } from "@/features/marketplace/components/StoreCard";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
import Link from "next/link";

export default function MarketplacePage() {
    const {
        marketStores,
        marketProducts,
        loadingMarket,
        fetchMarketData,
    } = useMarketplaceStore();
    const [activeTab, setActiveTab] = useState<"stores" | "products">("stores");

    useEffect(() => {
        fetchMarketData();
    }, [fetchMarketData]);

    return (
        <Box pb="100px">
            {/* Header */}
            <Box bg="brand.primary" pt="24px" pb="60px" px={{ base: "16px", md: "0" }} borderBottomRadius="30px">
                <Container maxW="container.lg">
                    <Flex justify="space-between" align="center" mb="16px">
                        <Heading color="white" fontSize="2xl">
                            Marketplace
                        </Heading>
                        <Link href="/my-store" passHref>
                            <Button
                                size="sm"
                                bg="whiteAlpha.200"
                                color="white"
                                _hover={{ bg: "whiteAlpha.300" }}
                            >
                                <Icon as={LuStore} mr={2} />
                                Minha Loja
                            </Button>
                        </Link>
                    </Flex>

                    <Flex bg="bg.surface" borderRadius="full" align="center" px={4} h="48px">
                        <Icon as={LuSearch} color="fg.muted" boxSize="20px" mr={2} />
                        <Input
                            placeholder="Buscar lojas ou produtos..."
                            variant="flushed"
                            h="100%"
                            border="none"
                            _focusVisible={{ outline: "none" }}
                            color="fg.default"
                        />
                    </Flex>
                </Container>
            </Box>

            <Container maxW="container.lg" mt="-40px">
                {loadingMarket ? (
                    <Flex justify="center" p={8}>
                        <Spinner color="brand.primary" size="xl" />
                    </Flex>
                ) : (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="card" overflow="hidden" minH="500px">
                        {/* Custom Tabs */}
                        <Flex borderBottom="1px solid" borderColor="border.default" p={2}>
                            <Button
                                flex={1}
                                variant="ghost"
                                color={activeTab === "stores" ? "brand.primary" : "fg.muted"}
                                bg={activeTab === "stores" ? "brand.primary/10" : "transparent"}
                                borderRadius="lg"
                                onClick={() => setActiveTab("stores")}
                            >
                                <Icon as={LuStore} mr={2} />
                                Lojas
                            </Button>
                            <Button
                                flex={1}
                                variant="ghost"
                                color={activeTab === "products" ? "brand.primary" : "fg.muted"}
                                bg={activeTab === "products" ? "brand.primary/10" : "transparent"}
                                borderRadius="lg"
                                onClick={() => setActiveTab("products")}
                            >
                                <Icon as={LuShoppingBag} mr={2} />
                                Produtos
                            </Button>
                        </Flex>

                        <Box p={4}>
                            {activeTab === "stores" ? (
                                <>
                                    {marketStores.length > 0 ? (
                                        <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={6}>
                                            {marketStores.map((store) => (
                                                <StoreCard key={store.id} store={store} />
                                            ))}
                                        </SimpleGrid>
                                    ) : (
                                        <Flex direction="column" align="center" py={10} color="fg.muted">
                                            <Icon as={LuStore} boxSize="48px" mb={4} opacity={0.5} />
                                            <Text>Nenhuma loja encontrada.</Text>
                                        </Flex>
                                    )}
                                </>
                            ) : (
                                <>
                                    {marketProducts.length > 0 ? (
                                        <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={6}>
                                            {marketProducts.map((product) => (
                                                <Link key={product.id} href={`/marketplace/product/${product.id}`}>
                                                    <Box h="100%">
                                                        <ProductCard product={product} showStoreName />
                                                    </Box>
                                                </Link>
                                            ))}
                                        </SimpleGrid>
                                    ) : (
                                        <Flex direction="column" align="center" py={10} color="fg.muted">
                                            <Icon as={LuShoppingBag} boxSize="48px" mb={4} opacity={0.5} />
                                            <Text>Nenhum produto encontrado.</Text>
                                        </Flex>
                                    )}
                                </>
                            )}
                        </Box>
                    </Box>
                )}
            </Container>
        </Box>
    );
}
