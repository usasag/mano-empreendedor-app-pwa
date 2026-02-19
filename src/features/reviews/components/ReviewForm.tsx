"use client";

import { useState } from "react";
import { Box, Flex, Text, Button, Textarea } from "@chakra-ui/react";
import { LuStar } from "react-icons/lu";
import { Rating } from "@/components/ui/rating";
import { toaster } from "@/components/ui/toaster";

interface ReviewFormProps {
    onSubmit: (rating: number, comment: string) => Promise<void>;
    initialRating?: number;
    initialComment?: string;
    submitLabel?: string;
    isSubmitting?: boolean;
}

export function ReviewForm({
    onSubmit,
    initialRating = 0,
    initialComment = "",
    submitLabel = "Enviar Avaliação",
    isSubmitting = false,
}: ReviewFormProps) {
    const [rating, setRating] = useState(initialRating);
    const [comment, setComment] = useState(initialComment);
    const [hoveredRating, setHoveredRating] = useState(0);

    const handleSubmit = async () => {
        if (rating === 0) {
            toaster.error({ title: "Por favor, selecione uma classificação." });
            return;
        }
        await onSubmit(rating, comment);
    };

    return (
        <Box p="20px" bg="bg.surface" borderRadius="16px" border="1px solid" borderColor="border.default">
            <Text fontWeight="600" fontSize="md" color="fg.default" mb="12px">
                Sua Avaliação
            </Text>

            <Flex gap="4px" mb="16px">
                {[1, 2, 3, 4, 5].map((star) => (
                    <Box
                        key={star}
                        as="button"
                        onClick={() => setRating(star)}
                        onMouseEnter={() => setHoveredRating(star)}
                        onMouseLeave={() => setHoveredRating(0)}
                        p="4px"
                        cursor="pointer"
                        transition="transform 0.15s"
                        _hover={{ transform: "scale(1.1)" }}
                    >
                        <LuStar
                            size={28}
                            color={star <= (hoveredRating || rating) ? "#F59E0B" : "#E2E8F0"}
                            fill={star <= (hoveredRating || rating) ? "#F59E0B" : "transparent"}
                        />
                    </Box>
                ))}
            </Flex>

            <Textarea
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Conte sua experiência (opcional)..."
                resize="none"
                h="100px"
                mb="16px"
                border="1px solid"
                borderColor="border.default"
                borderRadius="12px"
                p="12px"
                fontSize="sm"
                _placeholder={{ color: "fg.muted" }}
                _focus={{ borderColor: "brand.primary", boxShadow: "0 0 0 1px var(--chakra-colors-blue-500)" }}
            />

            <Button
                w="full"
                bg="brand.primary"
                color="white"
                borderRadius="button"
                onClick={handleSubmit}
                loading={isSubmitting}
                _hover={{ bg: "brand.primary.dark" }}
            >
                {submitLabel}
            </Button>
        </Box>
    );
}
