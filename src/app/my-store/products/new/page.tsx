"use client";

import { Box, Container, Text, Flex, Spinner } from "@chakra-ui/react";
import { ProductForm } from "@/features/marketplace/components/ProductForm";
import { useMarketplaceStore } from "@/features/marketplace/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { MdArrowBack } from "react-icons/md";
import Link from "next/link";

export default function NewProductPage() {
    const { user, loading: authLoading } = useAuthStore();
    const { userStores, selectedStoreId, loadingUserStores, fetchUserStores } = useMarketplaceStore();
    const router = useRouter();

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user && userStores.length === 0) {
            fetchUserStores(user.uid);
        }
    }, [user, authLoading, userStores.length, fetchUserStores, router]);

    if (authLoading || loadingUserStores) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    const selectedStore = userStores.find((s) => s.id === selectedStoreId);

    if (!selectedStore) {
        return (
            <Container py={8}>
                <Text>Você precisa selecionar uma loja antes de adicionar produtos.</Text>
            </Container>
        );
    }

    return (
        <Container maxW="container.md" py={8} pb={24}>
            <Flex align="center" mb={6} gap={2}>
                <Link href="/my-store">
                    <Box p={2} borderRadius="md" _hover={{ bg: "bg.panel" }} cursor="pointer">
                        <MdArrowBack size={24} />
                    </Box>
                </Link>
                <Text fontSize="2xl" fontWeight="bold">
                    Novo Produto
                </Text>
            </Flex>

            <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="sm">
                <ProductForm
                    storeId={selectedStore.id}
                    storeName={selectedStore.name}
                    region={selectedStore.region}
                />
            </Box>
        </Container>
    );
}
