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
    const { userStore, loadingUserStore, fetchUserStore } = useMarketplaceStore();
    const router = useRouter();

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        } else if (user && !userStore) {
            fetchUserStore(user.uid);
        }
    }, [user, authLoading, userStore, fetchUserStore, router]);

    if (authLoading || loadingUserStore) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (!userStore) {
        return (
            <Container py={8}>
                <Text>Você precisa criar uma loja antes de adicionar produtos.</Text>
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
                    Novo Produto
                </Text>
            </Flex>

            <Box bg="bg.surface" p={6} borderRadius="xl" boxShadow="sm">
                <ProductForm
                    storeId={userStore.id}
                    storeName={userStore.name}
                    region={userStore.region}
                />
            </Box>
        </Container>
    );
}
