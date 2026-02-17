"use client";

import { Box, Container, Text, Flex, Spinner } from "@chakra-ui/react";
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
    const { userStore, loadingUserStore, fetchUserStore } = useMarketplaceStore();
    const router = useRouter();
    const [product, setProduct] = useState<Product | null>(null);
    const [loadingProduct, setLoadingProduct] = useState(true);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user && !userStore) {
            fetchUserStore(user.uid);
        }
    }, [user, authLoading, userStore, fetchUserStore, router]);

    useEffect(() => {
        const loadProduct = async () => {
            if (!id || !userStore) return;
            try {
                const data = await getProduct(userStore.id, id);
                setProduct(data);
            } catch (error) {
                log.error("Failed to load product:", error);
            } finally {
                setLoadingProduct(false);
            }
        };
        if (id && userStore) {
            loadProduct();
        }
    }, [id, userStore]);

    if (authLoading || loadingUserStore || loadingProduct) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (!userStore || !product) {
        return (
            <Container py={8}>
                <Text>Produto não encontrado ou você não tem permissão para editá-lo.</Text>
            </Container>
        );
    }

    // Verify ownership (simplified check)
    if (product.storeId !== userStore.id) {
        return (
            <Container py={8}>
                <Text>Você não tem permissão para editar este produto.</Text>
            </Container>
        );
    }

    return (
        <Container maxW="container.md" py={8} pb={24}>
            <Flex align="center" mb={6} gap={2}>
                <Link href="/my-store" passHref>
                    <Box as="a" p={2} borderRadius="md" _hover={{ bg: "bg.panel" }}>
                        <MdArrowBack size={24} />
                    </Box>
                </Link>
                <Text fontSize="2xl" fontWeight="bold">
                    Editar Produto
                </Text>
            </Flex>

            <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="sm">
                <ProductForm
                    storeId={userStore.id}
                    storeName={userStore.name}
                    region={userStore.region}
                    initialData={product}
                />
            </Box>
        </Container>
    );
}
