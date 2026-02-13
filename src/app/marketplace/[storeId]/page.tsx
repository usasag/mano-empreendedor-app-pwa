"use client";

import {
    Box,
    Container,
    Text,
    Flex,
    Spinner,
    Image,
    Icon,
    SimpleGrid,
    Badge,
    Button,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { getStore, listStoreProducts } from "@/features/marketplace/services";
import { Store, Product } from "@/types/store";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
import { MdLocationOn, MdStar, MdArrowBack, MdStorefront } from "react-icons/md";
import Link from "next/link";

export default function StoreDetailsPage() {
    const params = useParams();
    const storeId = params?.storeId as string;
    const router = useRouter();
    const [store, setStore] = useState<Store | null>(null);
    const [products, setProducts] = useState<Product[]>([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            if (!storeId) return;
            try {
                const storeData = await getStore(storeId);
                if (!storeData) {
                    // Handle not found
                    return;
                }
                setStore(storeData);
                const productsData = await listStoreProducts(storeId);
                setProducts(productsData);
            } catch (error) {
                console.error("Failed to load store data", error);
            } finally {
                setLoading(false);
            }
        };
        if (storeId) {
            loadData();
        }
    }, [storeId]);

    if (loading) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (!store) {
        return (
            <Container py={8}>
                <Text>Loja não encontrada.</Text>
                <Link href="/marketplace">
                    <Button mt={4}>Voltar para o Marketplace</Button>
                </Link>
            </Container>
        );
    }

    return (
        <Box pb="100px">
            {/* Store Header / Cover */}
            <Box h="200px" bg={store.coverImage ? "transparent" : "gray.100"} position="relative">
                {store.coverImage ? (
                    <Image
                        src={store.coverImage}
                        alt={store.name}
                        w="100%"
                        h="100%"
                        objectFit="cover"
                    />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" bg="brand.primary">
                        <Icon as={MdStorefront} boxSize="64px" color="white" opacity={0.5} />
                    </Flex>
                )}

                <Link href="/marketplace" passHref>
                    <Box
                        as="a"
                        position="absolute"
                        top={4}
                        left={4}
                        bg="white"
                        p={2}
                        borderRadius="full"
                        boxShadow="md"
                        cursor="pointer"
                    >
                        <MdArrowBack size={24} />
                    </Box>
                </Link>
            </Box>

            <Container maxW="container.lg" mt="-40px" position="relative" zIndex={1}>
                {/* Store Info Card */}
                <Box bg="white" p={6} borderRadius="xl" boxShadow="md" mb={8}>
                    <Flex
                        direction={{ base: "column", sm: "row" }}
                        align={{ base: "start", sm: "center" }}
                        gap={4}
                    >
                        {/* Logo */}
                        <Box
                            w="80px"
                            h="80px"
                            borderRadius="xl"
                            overflow="hidden"
                            bg="gray.50"
                            border="2px solid white"
                            boxShadow="md"
                            mt={{ base: "-40px", sm: 0 }}
                        >
                            {store.logoImage ? (
                                <Image
                                    src={store.logoImage}
                                    alt={store.name}
                                    w="100%"
                                    h="100%"
                                    objectFit="cover"
                                />
                            ) : (
                                <Flex w="100%" h="100%" align="center" justify="center">
                                    <Icon as={MdStorefront} boxSize="40px" color="gray.400" />
                                </Flex>
                            )}
                        </Box>

                        <Box flex="1">
                            <Text fontSize="2xl" fontWeight="bold" color="gray.800">
                                {store.name}
                            </Text>
                            <Flex align="center" gap={4} mt={1} flexWrap="wrap">
                                <Flex align="center" gap={1}>
                                    <Icon as={MdLocationOn} color="gray.500" />
                                    <Text color="gray.600" fontSize="sm">
                                        {store.region}
                                    </Text>
                                </Flex>
                                {store.rating_avg > 0 && (
                                    <Flex align="center" gap={1}>
                                        <Icon as={MdStar} color="orange.400" />
                                        <Text color="gray.700" fontWeight="600" fontSize="sm">
                                            {store.rating_avg.toFixed(1)} ({store.rating_count} avaliações)
                                        </Text>
                                    </Flex>
                                )}
                            </Flex>
                            <Flex gap={2} mt={3} flexWrap="wrap">
                                {store.categories?.map((cat) => (
                                    <Badge key={cat} colorScheme="blue" borderRadius="full" px={3}>
                                        {cat}
                                    </Badge>
                                ))}
                            </Flex>
                        </Box>
                    </Flex>

                    <Text mt={4} color="gray.600" fontSize="sm" lineHeight="tall">
                        {store.description}
                    </Text>
                </Box>

                {/* Products Grid */}
                <Text fontSize="xl" fontWeight="bold" mb={4} color="gray.800">
                    Produtos ({products.length})
                </Text>

                {products.length > 0 ? (
                    <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={6}>
                        {products.map((product) => (
                            <Link key={product.id} href={`/marketplace/product/${product.id}`} passHref>
                                <Box>
                                    <ProductCard product={product} />
                                </Box>
                            </Link>
                        ))}
                    </SimpleGrid>
                ) : (
                    <Text color="gray.500">Esta loja ainda não tem produtos cadastrados.</Text>
                )}
            </Container>
        </Box>
    );
}
