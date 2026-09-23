"use client";

import { Box, Flex, Icon, Image, Text } from "@chakra-ui/react";
import { LuMail, LuPhone, LuUser } from "react-icons/lu";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface OwnerInfoProps {
    owner?: {
        displayName?: string;
        email?: string;
        phone?: string;
        photoURL?: string;
    };
}

export function OwnerInfo({ owner }: OwnerInfoProps) {
    const { t } = useLanguage();
    return (
        <Flex
            bg="bg.panel"
            p={3}
            borderRadius="lg"
            gap={3}
            align="center"
            border="1px solid"
            borderColor="border.default"
        >
            {owner?.photoURL ? (
                <Image
                    src={owner.photoURL}
                    alt={owner.displayName || ""}
                    boxSize="40px"
                    borderRadius="full"
                    objectFit="cover"
                />
            ) : (
                <Flex boxSize="40px" borderRadius="full" bg="bg.surface" align="center" justify="center">
                    <Icon as={LuUser} color="fg.muted" boxSize="20px" />
                </Flex>
            )}
            <Box flex="1">
                <Text fontSize="sm" fontWeight="600">{owner?.displayName || t("admin.owner.noName")}</Text>
                <Flex gap={3} flexWrap="wrap">
                    {owner?.email && (
                        <Flex align="center" gap={1}>
                            <Icon as={LuMail} boxSize="12px" color="fg.muted" />
                            <Text fontSize="xs" color="fg.muted">{owner.email}</Text>
                        </Flex>
                    )}
                    {owner?.phone && (
                        <Flex align="center" gap={1}>
                            <Icon as={LuPhone} boxSize="12px" color="fg.muted" />
                            <Text fontSize="xs" color="fg.muted">{owner.phone}</Text>
                        </Flex>
                    )}
                </Flex>
            </Box>
        </Flex>
    );
}
