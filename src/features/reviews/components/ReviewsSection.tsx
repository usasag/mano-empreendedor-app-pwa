"use client";

import { useEffect } from "react";
import { Box, Flex, Text, Spinner, Button } from "@chakra-ui/react";
import { ReviewTargetType } from "@/types/review";
import type { OwnerRef } from "@/types/user";
import { useReviewsStore } from "../store";
import { ReviewSummary } from "./ReviewSummary";
import { ReviewList } from "./ReviewList";
import { ReviewForm } from "./ReviewForm";
import { toaster } from "@/components/ui/toaster";

interface ReviewsSectionProps {
    targetId: string;
    targetType: ReviewTargetType;
    currentUserId?: string;
    currentUser?: OwnerRef;
    parentDocId?: string;
    /**
     * Hides the rating form for someone who owns the thing being rated — an
     * instructor previewing their own course, for instance. They can still read
     * and reply to what students wrote; they just should not score their own work.
     */
    canReview?: boolean;
}

export function ReviewsSection({
    targetId,
    targetType,
    currentUserId,
    currentUser,
    parentDocId,
    canReview = true,
}: ReviewsSectionProps) {
    const {
        reviews,
        userReview,
        stats,
        loading,
        loadingUserReview,
        submitting,
        fetchReviews,
        fetchUserReview,
        fetchStats,
        createReview,
        deleteReview,
    } = useReviewsStore();

    useEffect(() => {
        fetchReviews(targetId, targetType);
        fetchStats(targetId, targetType);
        if (currentUserId) {
            fetchUserReview(currentUserId, targetId, targetType);
        }
    }, [targetId, targetType, currentUserId, fetchReviews, fetchStats, fetchUserReview]);

    const handleSubmit = async (rating: number, comment: string) => {
        if (!currentUserId || !currentUser) {
            toaster.error({ title: "Você precisa estar logado para avaliar." });
            return;
        }
        try {
            await createReview(targetId, targetType, currentUserId, currentUser, rating, comment, parentDocId);
            toaster.success({ title: "Avaliação enviada com sucesso!" });
        } catch (error) {
            toaster.error({ title: (error as Error).message });
        }
    };

    const handleDelete = async (reviewId: string) => {
        if (!confirm("Tem certeza que deseja excluir sua avaliação?")) return;
        try {
            await deleteReview(reviewId, parentDocId);
            toaster.success({ title: "Avaliação excluída." });
        } catch {
            toaster.error({ title: "Erro ao excluir avaliação." });
        }
    };

    if (loading || loadingUserReview) {
        return (
            <Flex justify="center" py="24px">
                <Spinner size="sm" color="brand.primary" />
            </Flex>
        );
    }

    return (
        <Box>
            <Text as="h3" fontSize="lg" fontWeight="700" color="fg.default" mb="16px">
                Avaliações
            </Text>

            <ReviewSummary stats={stats} />

            {currentUserId && currentUser && !userReview && canReview && (
                <Box mt="16px">
                    <ReviewForm onSubmit={handleSubmit} isSubmitting={submitting} />
                </Box>
            )}

            {userReview && (
                <Box
                    mt="16px"
                    p="16px"
                    bg="bg.panel"
                    borderRadius="16px"
                    border="1px solid"
                    borderColor="border.default"
                >
                    <Text fontWeight="600" fontSize="sm" color="fg.default" mb="8px">
                        Sua avaliação
                    </Text>
                    <Flex align="center" gap="8px">
                        <Text fontSize="sm" color="fg.muted">
                            Você avaliou com {userReview.rating} estrela{userReview.rating !== 1 ? "s" : ""}.
                        </Text>
                        <Button
                            size="xs"
                            variant="outline"
                            colorPalette="red"
                            onClick={() => handleDelete(userReview.id)}
                            loading={submitting}
                        >
                            Excluir
                        </Button>
                    </Flex>
                </Box>
            )}

            {!currentUserId && (
                <Box
                    mt="16px"
                    p="16px"
                    bg="bg.subtle"
                    borderRadius="16px"
                    textAlign="center"
                >
                    <Text fontSize="sm" color="fg.muted">
                        Faça login para deixar sua avaliação.
                    </Text>
                </Box>
            )}

            {reviews.length > 0 && (
                <Box mt="20px">
                    <Text fontWeight="600" fontSize="sm" color="fg.muted" mb="12px">
                        {stats?.rating_count || 0} avaliaç{(stats?.rating_count || 0) === 1 ? "ão" : "ões"}
                    </Text>
                    <ReviewList
                        reviews={reviews}
                        currentUserId={currentUserId}
                        onDelete={handleDelete}
                        deleting={submitting}
                    />
                </Box>
            )}
        </Box>
    );
}
