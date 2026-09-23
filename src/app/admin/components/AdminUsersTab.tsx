"use client";

import { Badge, Box, Button, Flex, Separator, Text } from "@chakra-ui/react";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { UserProfile } from "@/types/user";

interface AdminUsersTabProps {
    users: UserProfile[];
    /**
     * Everyone in the database, not just the pages loaded so far. Left
     * undefined while a search is running: pairing matches-in-this-page with a
     * total that counts everyone would read as "2 de 131" and mean neither.
     */
    totalUsers?: number;
    hasMoreUsers: boolean;
    loadingMoreUsers: boolean;
    showLoadMore: boolean;
    onUserRole: (uid: string, role: string) => Promise<void>;
    onLoadMoreUsers: () => Promise<void>;
}

export function AdminUsersTab({
    users,
    totalUsers,
    hasMoreUsers,
    loadingMoreUsers,
    showLoadMore,
    onUserRole,
    onLoadMoreUsers,
}: AdminUsersTabProps) {
    const { t } = useLanguage();

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                {/* "20 de 131" rather than a bare 20 that climbs with each
                    "Carregar mais" and never says what it is climbing towards. */}
                <Text fontWeight="700">
                    {typeof totalUsers === "number" && totalUsers > users.length
                        ? t("admin.users.headingOfTotal", { count: users.length, total: totalUsers })
                        : t("admin.users.heading", { count: users.length })}
                </Text>
            </Box>
            {users.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{t("admin.users.empty")}</Text>
            ) : (
                users.map((user, idx) => (
                    <Box key={user.uid}>
                        <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                            <Box flex="1" minW="200px">
                                <Text fontWeight="600" fontSize="sm">{user.displayName || t("admin.users.noName")}</Text>
                                <Text fontSize="xs" color="fg.muted">{user.email} | {user.region || t("admin.users.noRegion")}</Text>
                            </Box>
                            <Flex gap={2} align="center">
                                <Badge p={1} colorPalette="blue" fontSize="xs" textTransform="capitalize">{user.role}</Badge>
                                <NativeSelectRoot size="sm" minW="160px">
                                    <NativeSelectField value={user.role} onChange={(e) => onUserRole(user.uid, e.currentTarget.value)}>
                                        <option value="membro">{t("admin.users.roles.membro")}</option>
                                        <option value="vendedor">{t("admin.users.roles.vendedor")}</option>
                                        <option value="instrutor">{t("admin.users.roles.instrutor")}</option>
                                        <option value="organizador">{t("admin.users.roles.organizador")}</option>
                                        <option value="moderador">{t("admin.users.roles.moderador")}</option>
                                        <option value="administrador">{t("admin.users.roles.administrador")}</option>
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
                    <Button variant="outline" size="sm" px={4} borderRadius="xl" onClick={onLoadMoreUsers} loading={loadingMoreUsers} loadingText={t("admin.users.loadingText")}>
                        {t("admin.users.loadMore")}
                    </Button>
                </Flex>
            )}
        </Box>
    );
}
