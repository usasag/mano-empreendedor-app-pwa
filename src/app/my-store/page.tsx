"use client";

import { useEffect, useState } from "react";
import { useAuthStore } from "@/features/auth/store";
import { useMarketplaceStore } from "@/features/marketplace/store";
import {
    Box,
    Flex,
    Text,
    Button,
    Spinner,
    SimpleGrid,
    Icon,
    Container,
} from "@chakra-ui/react";
import { useRouter } from "next/navigation";
import { StoreForm } from "@/features/marketplace/components/StoreForm";
import { ProductCard } from "@/features/marketplace/components/ProductCard";
import { LuPlus, LuPencil, LuStore } from "react-icons/lu";
import Link from "next/link";

export default function MyStorePage() {
    const { user, loading: authLoading } = useAuthStore();
    const { userStore, userProducts, loadingUserStore, fetchUserStore } = useMarketplaceStore();
    const router = useRouter();
    const [activeTab, setActiveTab] = useState<"products" | "settings">("products");

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user) {
            fetchUserStore(user.uid);
        }
    }, [user, authLoading, router, fetchUserStore]);

    if (authLoading || loadingUserStore) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (!userStore) {
        return (
            <Container maxW="container.md" py={8}>
                <Box textAlign="center" mb={8}>
                    <Icon as={LuStore} boxSize="64px" color="fg.muted" mb={4} />
                    <Text fontSize="2xl" fontWeight="bold" color="fg.default">
                        Crie sua Loja
                    </Text>
                    <Text color="fg.muted">
                        Comece a vender seus produtos para a comunidade.
                    </Text>
                </Box>
                <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="sm">
                    <StoreForm />
                </Box>
            </Container>
        );
    }

    return (
        <Box pb="100px">
            {/* Header */}
            <Box bg="brand.primary" color="white" pt={8} pb={16} px={4}>
                <Container maxW="container.lg">
                    <Flex justify="space-between" align="center" mb={4}>
                        <Text fontSize="2xl" fontWeight="bold">
                            Minha Loja
                        </Text>
                        <Link href={`/marketplace/${userStore.id}`} passHref>
                            <Button
                                variant="outline"
                                colorPalette="whiteAlpha"
                                size="sm"
                            >
                                <Icon as={LuStore} mr={2} />
                                Ver Loja Pública
                            </Button>
                        </Link>
                    </Flex>
                    <Text opacity={0.9}>{userStore.name}</Text>
                </Container>
            </Box>

            <Container maxW="container.lg" mt="-40px">
                <Box bg="bg.surface" p={4} borderRadius="xl" boxShadow="sm">
                    {/* Tabs Header */}
                    <Flex borderBottom="1px solid" borderColor="border.default" mb={6}>
                        <Button
                            variant="ghost"
                            onClick={() => setActiveTab("products")}
                            color={activeTab === "products" ? "brand.primary" : "fg.muted"}
                            borderBottom={activeTab === "products" ? "2px solid" : "none"}
                            borderColor="brand.primary"
                            borderRadius="0"
                            px={6}
                            pb={4}
                            fontWeight="600"
                        >
                            Produtos
                        </Button>
                        <Button
                            variant="ghost"
                            onClick={() => setActiveTab("settings")}
                            color={activeTab === "settings" ? "brand.primary" : "fg.muted"}
                            borderBottom={activeTab === "settings" ? "2px solid" : "none"}
                            borderColor="brand.primary"
                            borderRadius="0"
                            px={6}
                            pb={4}
                            fontWeight="600"
                        >
                            Configurações
                        </Button>
                    </Flex>

                    {/* Tabs Content */}
                    <Box>
                        {activeTab === "products" && (
                            <Box>
                                <Flex justify="space-between" align="center" mb={6} mt={2}>
                                    <Text fontSize="lg" fontWeight="bold">
                                        Seus Produtos ({userProducts.length})
                                    </Text>
                                    <Link href="/my-store/products/new" passHref>
                                        <Button
                                            colorPalette="green"
                                            bg="brand.secondary"
                                            color="white"
                                            _hover={{ bg: "brand.secondary.dark" }}
                                            size="sm"
                                        >
                                            <Icon as={LuPlus} mr={2} />
                                            Adicionar Produto
                                        </Button>
                                    </Link>
                                </Flex>

                                {userProducts.length === 0 ? (
                                    <Flex
                                        direction="column"
                                        align="center"
                                        justify="center"
                                        p={10}
                                        bg="bg.panel"
                                        borderRadius="lg"
                                        border="2px dashed"
                                        borderColor="border.default"
                                    >
                                        <Text color="fg.muted" mb={4}>
                                            Você ainda não tem produtos cadastrados.
                                        </Text>
                                        <Link href="/my-store/products/new" passHref>
                                            <Button
                                                colorPalette="blue"
                                                variant="outline"
                                            >
                                                Cadastrar Primeiro Produto
                                            </Button>
                                        </Link>
                                    </Flex>
                                ) : (
                                    <SimpleGrid columns={{ base: 1, sm: 2, md: 3 }} gap={6}>
                                        {userProducts.map((product) => (
                                            <Box key={product.id} position="relative">
                                                <ProductCard product={product} />
                                                <Link href={`/my-store/products/${product.id}`} passHref>
                                                    <Button
                                                        position="absolute"
                                                        top={2}
                                                        right={2}
                                                        size="sm"
                                                        colorPalette="blue"
                                                    >
                                                        <Icon as={LuPencil} mr={2} />
                                                        Editar
                                                    </Button>
                                                </Link>
                                            </Box>
                                        ))}
                                    </SimpleGrid>
                                )}
                            </Box>
                        )}
                        {activeTab === "settings" && (
                            <Box>
                                <StoreForm initialData={userStore} />
                            </Box>
                        )}
                    </Box>
                </Box>
            </Container>
        </Box>
    );
}
