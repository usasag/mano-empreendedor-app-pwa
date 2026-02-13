"use client";

import { Box, Flex, Text, Icon, Image, Badge } from "@chakra-ui/react";
import { MdStorefront, MdLocationOn, MdStar } from "react-icons/md";
import { Store } from "@/types/store";
import Link from "next/link";
import { motion } from "framer-motion";

const MotionBox = motion.create(Box);

interface StoreCardProps {
    store: Store;
}

export function StoreCard({ store }: StoreCardProps) {
    return (
        <Link href={`/marketplace/${store.id}`}>
            <MotionBox
                whileHover={{ y: -4, boxShadow: "0 8px 24px rgba(0,0,0,0.12)" }}
                transition={{ duration: 0.2 }}
                bg="white"
                borderRadius="20px"
                overflow="hidden"
                boxShadow="0 2px 12px rgba(0,0,0,0.06)"
                cursor="pointer"
                position="relative"
            >
                {/* Store Cover */}
                <Box h="100px" bg={store.coverImage ? "transparent" : "gray.100"} position="relative">
                    {store.coverImage ? (
                        <Image
                            src={store.coverImage}
                            alt={store.name}
                            w="100%"
                            h="100%"
                            objectFit="cover"
                        />
                    ) : (
                        <Flex w="100%" h="100%" align="center" justify="center" bg="brand.primary">
                            <Icon as={MdStorefront} boxSize="40px" color="white" opacity={0.5} />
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
                        bg="white"
                        p="3px"
                        boxShadow="0 2px 8px rgba(0,0,0,0.15)"
                    >
                        <Box w="100%" h="100%" borderRadius="13px" overflow="hidden" bg="gray.50">
                            {store.logoImage ? (
                                <Image src={store.logoImage} alt={store.name} w="100%" h="100%" objectFit="cover" />
                            ) : (
                                <Flex w="100%" h="100%" align="center" justify="center">
                                    <Icon as={MdStorefront} boxSize="24px" color="gray.400" />
                                </Flex>
                            )}
                        </Box>
                    </Box>
                </Box>

                <Box p="16px" pt="28px">
                    <Flex justify="space-between" align="start">
                        <Box>
                            <Text fontWeight="700" fontSize="md" color="gray.800" lineClamp={1}>
                                {store.name}
                            </Text>
                            <Flex align="center" gap="4px" mt="2px">
                                <Icon as={MdLocationOn} boxSize="14px" color="gray.400" />
                                <Text fontSize="xs" color="gray.500">
                                    {store.region}
                                </Text>
                            </Flex>
                        </Box>
                        {store.rating_avg > 0 && (
                            <Flex align="center" gap="2px" bg="orange.50" px="6px" py="2px" borderRadius="lg">
                                <Icon as={MdStar} boxSize="14px" color="orange.400" />
                                <Text fontSize="xs" fontWeight="700" color="orange.600">
                                    {store.rating_avg.toFixed(1)}
                                </Text>
                            </Flex>
                        )}
                    </Flex>

                    {store.categories?.[0] && (
                        <Badge mt="12px" colorScheme="blue" variant="subtle" borderRadius="full" px="8px">
                            {store.categories[0]}
                        </Badge>
                    )}
                </Box>
            </MotionBox>
        </Link>
    );
}
