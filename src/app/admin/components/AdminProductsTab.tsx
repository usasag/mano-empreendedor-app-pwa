"use client";

import { Badge, Box, Button, Flex, Icon, Separator, Text } from "@chakra-ui/react";
import { LuCheck, LuX } from "react-icons/lu";
import type { Product } from "@/types/store";

const productStatusLabels: Record<string, string> = {
    pending: "Pendente",
    approved: "Aprovado",
    rejected: "Rejeitado",
};

const productStatusColors: Record<string, string> = {
    pending: "yellow",
    approved: "green",
    rejected: "red",
};

interface AdminProductsTabProps {
    products: Product[];
    onProductStatus: (storeId: string, productId: string, status: Product["status"]) => Promise<void>;
}

export function AdminProductsTab({ products, onProductStatus }: AdminProductsTabProps) {
    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700">Produtos ({products.length})</Text>
            </Box>
            {products.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">Nenhum produto encontrado.</Text>
            ) : (
                products.map((product, idx) => (
                    <Box key={product.id}>
                        <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                            <Box flex="1" minW="200px">
                                <Flex align="center" gap={2}>
                                    <Text fontWeight="600" fontSize="sm">{product.title}</Text>
                                    <Badge p={1} colorPalette={productStatusColors[product.status]} fontSize="xs">
                                        {productStatusLabels[product.status]}
                                    </Badge>
                                </Flex>
                                <Text fontSize="xs" color="fg.muted">Loja: {product.storeName} | R$ {product.price?.toFixed(2)}</Text>
                            </Box>
                            <Flex gap={2}>
                                {product.status !== "approved" && (
                                    <Button
                                        size="sm"
                                        bg="green.500"
                                        color="white"
                                        px={4}
                                        borderRadius="xl"
                                        _hover={{ bg: "green.600" }}
                                        onClick={() => onProductStatus(product.storeId, product.id, "approved")}
                                    >
                                        <Icon as={LuCheck} mr={2} /> Aprovar
                                    </Button>
                                )}
                                {product.status !== "rejected" && (
                                    <Button
                                        size="sm"
                                        bg="red.500"
                                        color="white"
                                        px={4}
                                        borderRadius="xl"
                                        _hover={{ bg: "red.600" }}
                                        onClick={() => onProductStatus(product.storeId, product.id, "rejected")}
                                    >
                                        <Icon as={LuX} mr={2} /> Rejeitar
                                    </Button>
                                )}
                            </Flex>
                        </Flex>
                        {idx < products.length - 1 && <Separator />}
                    </Box>
                ))
            )}
        </Box>
    );
}
