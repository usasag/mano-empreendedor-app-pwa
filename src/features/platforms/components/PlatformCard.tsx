"use client";

import { Box, Flex, Text, Icon, Badge, Button } from "@chakra-ui/react";
import { LuExternalLink } from "react-icons/lu";
import { Platform } from "@/types/platform";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

interface PlatformCardProps {
    platform: Platform;
}

export function PlatformCard({ platform }: PlatformCardProps) {
    const { t } = useLanguage();

    return (
        <Box
            bg="bg.surface"
            borderRadius="16px"
            p="16px"
            boxShadow="card"
        >
            <Flex gap="12px">
                {/* Logo / Fallback */}
                {platform.logoUrl ? (
                    <Box w="40px" h="40px" borderRadius="lg" overflow="hidden" flexShrink={0} bg="bg.panel">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                            src={platform.logoUrl}
                            alt={platform.name}
                            style={{ width: "40px", height: "40px", objectFit: "contain" }}
                        />
                    </Box>
                ) : (
                    <Flex
                        w="40px"
                        h="40px"
                        borderRadius="lg"
                        bg="brand.primary/10"
                        align="center"
                        justify="center"
                        flexShrink={0}
                        color="brand.primary"
                        fontWeight="700"
                        fontSize="lg"
                    >
                        {platform.name.charAt(0).toUpperCase()}
                    </Flex>
                )}

                {/* Content */}
                <Box flex="1" minW="0">
                    <Text fontWeight="700" fontSize="md" mb="4px" wordBreak="break-word">
                        {platform.name}
                    </Text>
                    <Text fontSize="sm" color="fg.muted" mb="10px" wordBreak="break-word">
                        {platform.description}
                    </Text>
                    <Flex align="center" justify="space-between" gap="8px">
                        <Badge colorPalette="blue" variant="solid" borderRadius="full" px="8px" fontSize="xs">
                            {platform.category}
                        </Badge>
                        <a href={platform.url} target="_blank" rel="noopener noreferrer">
                            <Button
                                size="xs"
                                variant="outline"
                                colorPalette="blue"
                            >
                                <Icon as={LuExternalLink} mr="4px" />
                                {t("resources.accessPlatform")}
                            </Button>
                        </a>
                    </Flex>
                </Box>
            </Flex>
        </Box>
    );
}
