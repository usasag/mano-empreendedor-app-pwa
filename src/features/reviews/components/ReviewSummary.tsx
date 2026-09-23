"use client";

import { Flex, Text, Icon, Box, Progress } from "@chakra-ui/react";
import { LuStar } from "react-icons/lu";
import { ReviewStats } from "@/types/review";

interface ReviewSummaryProps {
    stats: ReviewStats | null;
    compact?: boolean;
}

export function ReviewSummary({ stats, compact = false }: ReviewSummaryProps) {
    if (!stats || stats.rating_count === 0) {
        if (compact) {
            return (
                <Flex align="center" gap="4px" color="fg.muted" fontSize="sm">
                    <Icon as={LuStar} boxSize="14px" />
                    <Text>Sem avaliações</Text>
                </Flex>
            );
        }
        return (
            <Box p="16px" bg="bg.surface" borderRadius="16px" border="1px solid" borderColor="border.default">
                <Text color="fg.muted" fontSize="sm">
                    Ainda não há avaliações. Seja o primeiro a avaliar!
                </Text>
            </Box>
        );
    }

    if (compact) {
        return (
            <Flex align="center" gap="4px" colorPalette="orange" bg="colorPalette.subtle" px="8px" py="3px" borderRadius="lg">
                <Icon as={LuStar} boxSize="14px" color="orange.400" />
                <Text fontSize="sm" fontWeight="700" color="orange.600">
                    {stats.rating_avg.toFixed(1)}
                </Text>
                <Text fontSize="xs" color="orange.500">
                    ({stats.rating_count})
                </Text>
            </Flex>
        );
    }

    const maxCount = Math.max(
        stats.rating_distribution[5],
        stats.rating_distribution[4],
        stats.rating_distribution[3],
        stats.rating_distribution[2],
        stats.rating_distribution[1]
    );

    return (
        <Box p="20px" bg="bg.surface" borderRadius="16px" border="1px solid" borderColor="border.default">
            <Flex gap="24px" align="center" mb="16px">
                <Box textAlign="center">
                    <Text fontSize="48px" fontWeight="800" color="fg.default" lineHeight="1">
                        {stats.rating_avg.toFixed(1)}
                    </Text>
                    <Flex justify="center" gap="2px" mt="4px">
                        {[1, 2, 3, 4, 5].map((star) => (
                            <Icon
                                key={star}
                                as={LuStar}
                                boxSize="16px"
                                color={star <= Math.round(stats.rating_avg) ? "orange.400" : "gray.200"}
                            />
                        ))}
                    </Flex>
                    <Text fontSize="sm" color="fg.muted" mt="4px">
                        {stats.rating_count} avaliaç{stats.rating_count === 1 ? "ão" : "ões"}
                    </Text>
                </Box>

                <Box flex="1">
                    {[5, 4, 3, 2, 1].map((rating) => {
                        const count = stats.rating_distribution[rating as 1 | 2 | 3 | 4 | 5];
                        const percentage = maxCount > 0 ? (count / maxCount) * 100 : 0;
                        return (
                            <Flex key={rating} align="center" gap="8px" mb="4px">
                                <Text fontSize="sm" color="fg.muted" w="12px" textAlign="right">
                                    {rating}
                                </Text>
                                <Icon as={LuStar} boxSize="12px" color="fg.muted" />
                                <Box flex="1" h="8px" colorPalette="gray" bg="colorPalette.subtle" borderRadius="full" overflow="hidden">
                                    <Box
                                        h="100%"
                                        w={`${percentage}%`}
                                        bg="orange.400"
                                        borderRadius="full"
                                        transition="width 0.3s"
                                    />
                                </Box>
                                <Text fontSize="xs" color="fg.muted" w="24px">
                                    {count}
                                </Text>
                            </Flex>
                        );
                    })}
                </Box>
            </Flex>
        </Box>
    );
}
