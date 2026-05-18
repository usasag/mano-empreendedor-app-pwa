"use client";

import { Badge, Box, Button, Flex, Separator, Text } from "@chakra-ui/react";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import type { UserProfile } from "@/types/user";

interface AdminUsersTabProps {
    users: UserProfile[];
    hasMoreUsers: boolean;
    loadingMoreUsers: boolean;
    showLoadMore: boolean;
    onUserRole: (uid: string, role: string) => Promise<void>;
    onLoadMoreUsers: () => Promise<void>;
}

export function AdminUsersTab({
    users,
    hasMoreUsers,
    loadingMoreUsers,
    showLoadMore,
    onUserRole,
    onLoadMoreUsers,
}: AdminUsersTabProps) {
    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700">Usuários ({users.length})</Text>
            </Box>
            {users.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">Nenhum usuário encontrado.</Text>
            ) : (
                users.map((user, idx) => (
                    <Box key={user.uid}>
                        <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                            <Box flex="1" minW="200px">
                                <Text fontWeight="600" fontSize="sm">{user.displayName || "Sem nome"}</Text>
                                <Text fontSize="xs" color="fg.muted">{user.email} | {user.region || "Sem região"}</Text>
                            </Box>
                            <Flex gap={2} align="center">
                                <Badge p={1} colorPalette="blue" fontSize="xs" textTransform="capitalize">{user.role}</Badge>
                                <NativeSelectRoot size="sm" minW="160px">
                                    <NativeSelectField value={user.role} onChange={(e) => onUserRole(user.uid, e.currentTarget.value)}>
                                        <option value="membro">Membro</option>
                                        <option value="vendedor">Vendedor</option>
                                        <option value="instrutor">Instrutor</option>
                                        <option value="moderador">Moderador</option>
                                        <option value="administrador">Administrador</option>
                                    </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Flex>
                        {idx < users.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            {hasMoreUsers && showLoadMore && (
                <Flex justify="center" py={4} borderTop="1px solid" borderColor="border.default">
                    <Button variant="outline" size="sm" px={4} borderRadius="xl" onClick={onLoadMoreUsers} loading={loadingMoreUsers} loadingText="Carregando...">
                        Carregar mais
                    </Button>
                </Flex>
            )}
        </Box>
    );
}
