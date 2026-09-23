"use client";

import { Box, Button, Container, Text, Flex, Spinner, Icon } from "@chakra-ui/react";
import { LuStore } from "react-icons/lu";
import { ProductForm } from "@/features/marketplace/components/ProductForm";
import { useMarketplaceStore } from "@/features/marketplace/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { MdArrowBack } from "react-icons/md";
import Link from "next/link";

export default function NewProductPage() {
    const { user, loading: authLoading } = useAuthStore();
    const { userStores, selectedStoreId, loadingUserStores, storesOwnerId, fetchUserStores } =
        useMarketplaceStore();
    const router = useRouter();

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user && storesOwnerId !== user.uid) {
            // Keyed on the account: an empty-array check would happily reuse
            // the previous member’s stores on a shared phone.
            fetchUserStores(user.uid);
        }
    }, [user, authLoading, storesOwnerId, fetchUserStores, router]);

    if (authLoading || loadingUserStores || (user && storesOwnerId !== user.uid)) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    const selectedStore = userStores.find((s) => s.id === selectedStoreId);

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
                        Abra a loja onde este produto ou serviço deve aparecer e use o botão “Novo Produto ou Serviço” por lá.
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

    return (
        <Container maxW="container.md" py={8} pb={24}>
            <Flex align="center" mb={6} gap={2}>
                <Link href="/my-store">
                    <Box p={2} borderRadius="md" _hover={{ bg: "bg.panel" }} cursor="pointer">
                        <MdArrowBack size={24} />
                    </Box>
                </Link>
                <Text fontSize="2xl" fontWeight="bold">
                    Novo Produto ou Serviço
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
