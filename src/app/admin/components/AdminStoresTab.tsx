"use client";

import { Box, Button, Flex, Icon, Text, Badge, Separator } from "@chakra-ui/react";
import Link from "next/link";
import { LuCheck, LuMapPin, LuStore, LuX } from "react-icons/lu";
import { Store, StoreStatus } from "@/types/store";
import { OwnerInfo } from "./shared/OwnerInfo";

const storeStatusLabels: Record<StoreStatus, string> = {
    pending_registration: "Aguardando aprovação",
    draft: "Rascunho",
    pending_review: "Em revisão",
    approved: "Aprovado",
    revision: "Revisão solicitada",
    rejected: "Rejeitado",
};

const storeStatusColors: Record<StoreStatus, string> = {
    pending_registration: "yellow",
    draft: "gray",
    pending_review: "orange",
    approved: "green",
    revision: "blue",
    rejected: "red",
};

interface AdminStoresTabProps {
    stores: Store[];
    onStoreAction: (storeId: string, status: StoreStatus, comment?: string) => Promise<void>;
    onRequestRejection: (id: string, type: "store" | "course" | "product", name: string) => void;
}

export function AdminStoresTab({ stores, onStoreAction, onRequestRejection }: AdminStoresTabProps) {
    if (stores.length === 0) {
        return <Text p={8} textAlign="center" color="fg.muted">Nenhuma loja encontrada.</Text>;
    }

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700">Lojas ({stores.length})</Text>
            </Box>
            {stores.map((store, idx) => (
                <Box key={store.id}>
                    <Box px={5} py={4}>
                        <Flex align="center" gap={2} mb={3} wrap="wrap">
                            <Icon as={LuStore} boxSize="18px" color="brand.primary" />
                            <Text fontWeight="700" fontSize="sm">{store.name}</Text>
                            <Badge colorPalette={storeStatusColors[store.status]} borderRadius="full" px={2} py={1} fontSize="xs">
                                {storeStatusLabels[store.status]}
                            </Badge>
                            {store.region && (
                                <Badge variant="outline" borderRadius="full" px={2} py={1} fontSize="xs">
                                    <Icon as={LuMapPin} /> {store.region}
                                </Badge>
                            )}
                        </Flex>

                        <OwnerInfo owner={store.owner} />

                        <Box mt={3} p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>Descrição:</Text>
                            <Text fontSize="sm" mb={2}>{store.description || "Não preenchida"}</Text>
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>Categorias:</Text>
                            <Flex gap={1} flexWrap="wrap">
                                {(store.categories || []).map((cat) => (
                                    <Badge key={cat} fontSize="xs" px={2} py={1} borderRadius="full" colorPalette="gray">{cat}</Badge>
                                ))}
                            </Flex>
                        </Box>

                        <Flex gap={2} mt={3} flexWrap="wrap">
                            <Link href={`/marketplace/${store.id}`}>
                                <Button size="sm" variant="outline" px={4} borderRadius="xl">
                                    Ver loja pública
                                </Button>
                            </Link>

                            {store.status !== "approved" && (
                                <Button
                                    size="sm"
                                    bg="green.500"
                                    color="white"
                                    px={4}
                                    borderRadius="xl"
                                    _hover={{ bg: "green.600" }}
                                    onClick={() => onStoreAction(store.id, "approved")}
                                >
                                    <Icon as={LuCheck} mr={2} /> Aprovar
                                </Button>
                            )}

                            {store.status !== "rejected" && (
                                <Button
                                    size="sm"
                                    bg="red.500"
                                    color="white"
                                    px={4}
                                    borderRadius="xl"
                                    _hover={{ bg: "red.600" }}
                                    onClick={() => onRequestRejection(store.id, "store", store.name)}
                                >
                                    <Icon as={LuX} mr={2} /> Rejeitar
                                </Button>
                            )}
                        </Flex>
                    </Box>
                    {idx < stores.length - 1 && <Separator />}
                </Box>
            ))}
        </Box>
    );
}
