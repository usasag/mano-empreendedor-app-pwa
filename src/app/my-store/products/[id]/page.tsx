"use client";

import { Box, Button, Container, Text, Flex, Spinner, Icon } from "@chakra-ui/react";
import { LuStore } from "react-icons/lu";
import { ProductForm } from "@/features/marketplace/components/ProductForm";
import { useMarketplaceStore } from "@/features/marketplace/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { MdArrowBack } from "react-icons/md";
import Link from "next/link";
import { getProduct } from "@/features/marketplace/services";
import { Product } from "@/types/store";
import { createLogger } from "@/lib/logger";

const log = createLogger("product-edit");

export default function EditProductPage() {
    const params = useParams();
    const id = params?.id as string;
    const { user, loading: authLoading } = useAuthStore();
    const { userStores, selectedStoreId, loadingUserStores, storesOwnerId, fetchUserStores } =
        useMarketplaceStore();
    const router = useRouter();
    const [product, setProduct] = useState<Product | null>(null);
    const [loadingProduct, setLoadingProduct] = useState(true);

    const selectedStore = userStores.find((s) => s.id === selectedStoreId);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user && storesOwnerId !== user.uid) {
            // Keyed on the account: an empty-array check would happily reuse
            // the previous member’s stores on a shared phone.
            fetchUserStores(user.uid);
        }
    }, [user, authLoading, storesOwnerId, fetchUserStores, router]);

    useEffect(() => {
        const loadProduct = async () => {
            if (!id || !selectedStore) return;
            try {
                const data = await getProduct(selectedStore.id, id);
                setProduct(data);
            } catch (error) {
                log.error("Failed to load product:", error);
            } finally {
                setLoadingProduct(false);
            }
        };
        if (id && selectedStore) {
            setLoadingProduct(true);
            loadProduct();
        } else if (!authLoading && !loadingUserStores) {
            // Nothing to look up: stop waiting instead of spinning forever.
            setLoadingProduct(false);
        }
    }, [id, selectedStore, authLoading, loadingUserStores]);

    if (authLoading || loadingUserStores || (user && storesOwnerId !== user.uid) || loadingProduct) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    // With more than one store, "a loja" is a choice the app cannot make on the
    // seller's behalf — guessing would file the product under the wrong shop.
    if (!selectedStore) {
        return (
            <Container px={4} maxW="container.md" py={12}>
                <Box textAlign="center" bg="bg.surface" p={{ base: 6, md: 8 }} borderRadius="xl" boxShadow="sm">
                    <Icon as={LuStore} boxSize="48px" color="fg.muted" mb={4} />
                    <Text fontSize="lg" fontWeight="600" color="fg.default" mb={2}>
                        Escolha a loja primeiro
                    </Text>
                    <Text color="fg.muted" mb={6}>
                        Abra a loja a que este produto ou serviço pertence e edite-o por lá.
                    </Text>
                    <Link href="/my-store">
                        <Button bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} minH="44px" px={4}>
                            Ir para Minhas Lojas
                        </Button>
                    </Link>
                </Box>
            </Container>
        );
    }

    if (!product) {
        return (
            <Container px={4} maxW="container.md" py={12}>
                <Box textAlign="center" bg="bg.surface" p={{ base: 6, md: 8 }} borderRadius="xl" boxShadow="sm">
                    <Text fontSize="lg" fontWeight="600" color="fg.default" mb={2}>
                        Produto não encontrado
                    </Text>
                    <Text color="fg.muted" mb={6}>
                        Ele pode ter sido removido, ou pertence a outra das suas lojas. Abra a loja certa e tente de novo.
                    </Text>
                    <Link href="/my-store">
                        <Button variant="outline" minH="44px" px={4}>
                            Ir para Minhas Lojas
                        </Button>
                    </Link>
                </Box>
            </Container>
        );
    }

    // Verify ownership (simplified check)
    if (product.storeId !== selectedStore.id) {
        return (
            <Container px={4} maxW="container.md" py={12}>
                <Box textAlign="center" bg="bg.surface" p={{ base: 6, md: 8 }} borderRadius="xl" boxShadow="sm">
                    <Text fontSize="lg" fontWeight="600" color="fg.default" mb={2}>
                        Este produto é de outra loja
                    </Text>
                    <Text color="fg.muted" mb={6}>
                        Abra a loja a que ele pertence em Minhas Lojas para editá-lo.
                    </Text>
                    <Link href="/my-store">
                        <Button variant="outline" minH="44px" px={4}>
                            Ir para Minhas Lojas
                        </Button>
                    </Link>
                </Box>
            </Container>
        );
    }

    return (
        <Container px={4} maxW="container.md" py={8} pb={24}>
            <Flex align="center" mb={6} gap={2}>
                <Link href="/my-store">
                    <Box p={2} borderRadius="md" _hover={{ bg: "bg.panel" }} cursor="pointer">
                        <MdArrowBack size={24} />
                    </Box>
                </Link>
                <Text fontSize="2xl" fontWeight="bold">
                    Editar Produto
                </Text>
            </Flex>

            <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="sm">
                <ProductForm
                    storeId={selectedStore.id}
                    storeName={selectedStore.name}
                    region={selectedStore.region}
                    initialData={product}
                />
            </Box>
        </Container>
    );
}
