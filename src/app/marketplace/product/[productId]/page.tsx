"use client";

import {
    Box,
    Container,
    Text,
    Flex,
    Spinner,
    Image,
    Button,
    Badge,
    Icon,
} from "@chakra-ui/react";
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { getProduct } from "@/features/marketplace/services";
import { Product } from "@/types/store";
import { MdArrowBack, MdLocationOn, MdStorefront } from "react-icons/md";
import Link from "next/link";
import { FaWhatsapp } from "react-icons/fa";

export default function ProductDetailsPage() {
    const params = useParams();
    const productId = params?.productId as string;
    const [product, setProduct] = useState<Product | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            if (!productId) return;
            try {
                const data = await getProduct(productId);
                setProduct(data);
            } catch (error) {
                console.error("Failed to load product", error);
            } finally {
                setLoading(false);
            }
        };
        if (productId) {
            loadData();
        }
    }, [productId]);

    if (loading) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (!product) {
        return (
            <Container py={8}>
                <Text>Produto não encontrado.</Text>
                <Link href="/marketplace">
                    <Button mt={4}>Voltar para o Marketplace</Button>
                </Link>
            </Container>
        );
    }

    return (
        <Box pb="100px" bg="white" minH="100vh">
            {/* Product Image */}
            <Box h={{ base: "300px", md: "400px" }} bg="gray.100" position="relative">
                {product.images?.[0] ? (
                    <Image
                        src={product.images[0]}
                        alt={product.title}
                        w="100%"
                        h="100%"
                        objectFit="cover"
                    />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" color="gray.400">
                        Sem Foto
                    </Flex>
                )}

                <Link href={`/marketplace/${product.storeId}`} passHref>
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

            <Container maxW="container.md" mt="-30px" position="relative" zIndex={1}>
                <Box bg="white" p={6} borderRadius="xl" boxShadow="lg">
                    {/* Store Link */}
                    <Link href={`/marketplace/${product.storeId}`}>
                        <Flex align="center" gap={2} mb={3} cursor="pointer">
                            <Icon as={MdStorefront} color="brand.primary" />
                            <Text fontSize="sm" fontWeight="600" color="brand.primary">
                                {product.storeName}
                            </Text>
                        </Flex>
                    </Link>

                    <Text fontSize="2xl" fontWeight="bold" color="gray.800" lineHeight="tight" mb={2}>
                        {product.title}
                    </Text>

                    <Flex align="center" justify="space-between" mb={4}>
                        <Text fontSize="3xl" fontWeight="800" color="brand.primary">
                            {new Intl.NumberFormat("pt-BR", {
                                style: "currency",
                                currency: "BRL",
                            }).format(product.price)}
                        </Text>
                        <Badge colorScheme="green" fontSize="sm" px={3} py={1} borderRadius="full">
                            Em Estoque
                        </Badge>
                    </Flex>

                    <Flex align="center" gap={2} mb={6} color="gray.600">
                        <Icon as={MdLocationOn} />
                        <Text fontSize="sm">{product.region}</Text>
                    </Flex>

                    <Text fontSize="lg" fontWeight="600" mb={2}>
                        Descrição
                    </Text>
                    <Text color="gray.600" lineHeight="tall" mb={8}>
                        {product.description}
                    </Text>

                    <Button
                        w="100%"
                        size="lg"
                        colorPalette="green"
                        onClick={() => {
                            // Placeholder WhatsApp link
                            window.open(
                                `https://wa.me/?text=Olá, tenho interesse no produto: ${product.title}`,
                                "_blank"
                            );
                        }}
                    >
                        <Icon as={FaWhatsapp} mr={2} />
                        Contatar Vendedor
                    </Button>
                </Box>
            </Container>
        </Box>
    );
}
