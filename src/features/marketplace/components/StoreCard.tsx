"use client";

import { Box, Flex, Text, Icon, Badge } from "@chakra-ui/react";
import Image from "next/image";
import { LuStore, LuMapPin, LuStar } from "react-icons/lu";
import { Store } from "@/types/store";
import { formatStoreLocation } from "@/features/marketplace/utils/formatStoreLocation";
import Link from "next/link";
import { motion } from "framer-motion";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const MotionBox = motion.create(Box);

interface StoreCardProps {
    store: Store;
}

export function StoreCard({ store }: StoreCardProps) {
    const prefersReduced = useReducedMotion();

    const hoverEffect = prefersReduced
        ? {}
        : { y: -4, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" };

    return (
        <Link href={`/marketplace/${store.id}`}>
            <MotionBox
                whileHover={hoverEffect}
                transition={prefersReduced ? { duration: 0 } : { duration: 0.2 }}
                bg="bg.surface"
                borderRadius="20px"
                overflow="hidden"
                boxShadow="card"
                cursor="pointer"
                position="relative"
            >
                {/* Store Cover */}
                <Box h="100px" bg={store.coverImage ? "transparent" : "bg.panel"} position="relative" overflow="hidden">
                    {store.coverImage ? (
                        <Image
                            src={store.coverImage}
                            alt={store.name}
                            fill
                            sizes="(max-width: 768px) 50vw, 280px"
                            loading="lazy"
                            style={{ objectFit: "cover" }}
                        />
                    ) : (
                        <Flex w="100%" h="100%" align="center" justify="center" bg="brand.primary">
                            <Icon as={LuStore} boxSize="40px" color="white" opacity={0.5} />
                        </Flex>
                    )}

                    {/* Logo Overlay */}
                    <Box
                        position="absolute"
                        bottom="-20px"
                        left="16px"
                        w="56px"
                        h="56px"
                        borderRadius="16px"
                        bg="bg.surface"
                        p="3px"
                        boxShadow="0 2px 8px rgba(0,0,0,0.15)"
                    >
                        <Box w="100%" h="100%" borderRadius="13px" overflow="hidden" bg="bg.panel" position="relative">
                            {store.logoImage ? (
                                <Image
                                    src={store.logoImage}
                                    alt={store.name}
                                    fill
                                    sizes="56px"
                                    loading="lazy"
                                    style={{ objectFit: "cover" }}
                                />
                            ) : (
                                <Flex w="100%" h="100%" align="center" justify="center">
                                    <Icon as={LuStore} boxSize="24px" color="fg.muted" />
                                </Flex>
                            )}
                        </Box>
                    </Box>
                </Box>

                <Box p="16px" pt="28px">
                    <Flex justify="space-between" align="start" gap="16px">
                        <Box flex="1" minW={0}>
                            <Text fontWeight="700" fontSize="md" color="fg.default">
                                {store.name}
                            </Text>
                            <Flex align="center" gap="4px" mt="2px">
                                <Icon as={LuMapPin} boxSize="14px" color="fg.muted" />
                                <Text fontSize="xs" color="fg.muted">
                                    {formatStoreLocation(store)}
                                </Text>
                            </Flex>
                        </Box>
                        {store.rating_avg > 0 && (
                            <Flex align="center" gap="2px" bg="bg.panel" px="6px" py="2px" borderRadius="lg" flexShrink={0}>
                                <Icon as={LuStar} boxSize="14px" color="orange.400" />
                                <Text fontSize="xs" fontWeight="700" color="fg.default">
                                    {store.rating_avg.toFixed(1)}
                                </Text>
                            </Flex>
                        )}
                    </Flex>

                    {store.categories && store.categories.length > 0 && (
                        <Flex mt="12px" gap="6px" flexWrap="wrap">
                            {store.categories.map((cat) => (
                                <Badge key={cat} colorPalette="blue" variant="subtle" borderRadius="full" px="8px">
                                    {cat}
                                </Badge>
                            ))}
                        </Flex>
                    )}
                </Box>
            </MotionBox>
        </Link>
    );
}
