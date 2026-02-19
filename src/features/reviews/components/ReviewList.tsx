"use client";

import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { LuStar, LuTrash2 } from "react-icons/lu";
import { Review } from "@/types/review";
import { Avatar } from "@/components/ui/avatar";

interface ReviewListProps {
    reviews: Review[];
    currentUserId?: string;
    onDelete?: (reviewId: string) => void;
    deleting?: boolean;
}

function formatDate(date: Date | unknown): string {
    if (!date) return "";
    const d = date instanceof Date ? date : new Date(date as string);
    if (isNaN(d.getTime())) return "";
    return d.toLocaleDateString("pt-BR", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });
}

export function ReviewList({ reviews, currentUserId, onDelete, deleting }: ReviewListProps) {
    if (reviews.length === 0) {
        return null;
    }

    return (
        <Box>
            {reviews.map((review) => {
                const isOwner = currentUserId === review.authorId;
                return (
                    <Box
                        key={review.id}
                        p="16px"
                        bg="bg.surface"
                        borderRadius="16px"
                        border="1px solid"
                        borderColor="border.default"
                        mb="12px"
                    >
                        <Flex justify="space-between" align="start" mb="8px">
                            <Flex align="center" gap="12px">
                                <Avatar
                                    size="sm"
                                    src={review.author.photoURL}
                                    name={review.author.displayName}
                                />
                                <Box>
                                    <Text fontWeight="600" fontSize="sm" color="fg.default">
                                        {review.author.displayName}
                                    </Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {formatDate(review.createdAt)}
                                    </Text>
                                </Box>
                            </Flex>
                            <Flex align="center" gap="8px">
                                <Flex align="center" gap="2px">
                                    <Icon as={LuStar} boxSize="14px" color="orange.400" />
                                    <Text fontSize="sm" fontWeight="600" color="orange.600">
                                        {review.rating}
                                    </Text>
                                </Flex>
                                {isOwner && onDelete && (
                                    <Box
                                        as="button"
                                        p="4px"
                                        borderRadius="6px"
                                        color="fg.muted"
                                        cursor="pointer"
                                        opacity={deleting ? 0.5 : 1}
                                        _hover={{ bg: "red.50", color: "red.500" }}
                                        onClick={() => onDelete(review.id)}
                                        _disabled={{ opacity: 0.5, cursor: "not-allowed" }}
                                        aria-disabled={deleting}
                                    >
                                        <Icon as={LuTrash2} boxSize="14px" />
                                    </Box>
                                )}
                            </Flex>
                        </Flex>
                        {review.comment && (
                            <Text fontSize="sm" color="fg.default" lineHeight="1.6" mt="8px">
                                {review.comment}
                            </Text>
                        )}
                    </Box>
                );
            })}
        </Box>
    );
}
