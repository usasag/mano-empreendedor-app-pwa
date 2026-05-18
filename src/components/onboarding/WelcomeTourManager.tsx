"use client";

import { useState, useEffect } from "react";
import { Box, Flex, Text, Button, Icon } from "@chakra-ui/react";
import { LuSparkles, LuStore, LuShoppingCart, LuBookOpen, LuArrowRight } from "react-icons/lu";
import { motion, AnimatePresence } from "framer-motion";
import {
    OnboardingTour,
    getTourState,
    setTourCompleted,
} from "./OnboardingTour";
import {
    VENDOR_TOUR_ID,
    BUYER_TOUR_ID,
    INSTRUCTOR_TOUR_ID,
    vendorTourSteps,
    buyerTourSteps,
    instructorTourSteps,
} from "./tour-definitions";
import type { UserInterest } from "@/types/user";

const MotionBox = motion.create(Box);

interface WelcomeTourManagerProps {
    interests: UserInterest[];
    onComplete: () => void;
}

type Phase = "welcome" | "tour" | "done";

const INTEREST_INFO: Record<UserInterest, { icon: typeof LuStore; label: string; color: string; tourId: string; steps: typeof vendorTourSteps }> = {
    vendedor: {
        icon: LuStore,
        label: "Vendedor",
        color: "#F59E0B",
        tourId: VENDOR_TOUR_ID,
        steps: vendorTourSteps,
    },
    comprador: {
        icon: LuShoppingCart,
        label: "Comprador",
        color: "#3B82F6",
        tourId: BUYER_TOUR_ID,
        steps: buyerTourSteps,
    },
    instrutor: {
        icon: LuBookOpen,
        label: "Instrutor",
        color: "#8B5CF6",
        tourId: INSTRUCTOR_TOUR_ID,
        steps: instructorTourSteps,
    },
};

export function WelcomeTourManager({ interests, onComplete }: WelcomeTourManagerProps) {
    const [phase, setPhase] = useState<Phase>("welcome");
    const [tourIndex, setTourIndex] = useState(0);
    const [isReady, setIsReady] = useState(false);

    // Filter to only interests that have tours and haven't been completed
    const pendingTours = interests
        .map((i) => INTEREST_INFO[i])
        .filter((info) => {
            const state = getTourState(info.tourId);
            return !state?.completed;
        });

    useEffect(() => {
        const timeout = setTimeout(() => setIsReady(true), 0);
        return () => clearTimeout(timeout);
    }, []);

    useEffect(() => {
        if (isReady && pendingTours.length === 0) {
            onComplete();
        }
    }, [isReady, pendingTours.length, onComplete]);

    if (!isReady || pendingTours.length === 0) {
        return null;
    }

    const currentTour = pendingTours[tourIndex];

    const handleStartTour = () => {
        setPhase("tour");
    };

    const handleTourComplete = () => {
        if (currentTour) {
            setTourCompleted(currentTour.tourId);
        }
        if (tourIndex < pendingTours.length - 1) {
            setTourIndex((i) => i + 1);
            setPhase("welcome");
        } else {
            setPhase("done");
            onComplete();
        }
    };

    const handleTourSkip = () => {
        if (currentTour) {
            setTourCompleted(currentTour.tourId, true);
        }
        if (tourIndex < pendingTours.length - 1) {
            setTourIndex((i) => i + 1);
            setPhase("welcome");
        } else {
            setPhase("done");
            onComplete();
        }
    };

    const handleSkipAll = () => {
        pendingTours.forEach((t) => setTourCompleted(t.tourId, true));
        setPhase("done");
        onComplete();
    };

    if (phase === "done") return null;

    if (phase === "tour" && currentTour) {
        return (
            <OnboardingTour
                steps={currentTour.steps}
                tourId={currentTour.tourId}
                onComplete={handleTourComplete}
                onSkip={handleTourSkip}
            />
        );
    }

    // Welcome phase
    return (
        <Flex
            position="fixed"
            inset="0"
            zIndex="modal"
            align="center"
            justify="center"
            bg="blackAlpha.600"
            backdropFilter="blur(8px)"
        >
            <AnimatePresence>
                <MotionBox
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.9 }}
                    transition={{ duration: 0.3 }}
                    bg="bg.surface"
                    borderRadius="24px"
                    boxShadow="2xl"
                    p="8"
                    maxW="420px"
                    w="90%"
                    textAlign="center"
                >
                    <Flex
                        w="64px"
                        h="64px"
                        mx="auto"
                        mb="4"
                        borderRadius="20px"
                        bg="brand.primary/10"
                        align="center"
                        justify="center"
                    >
                        <Icon as={LuSparkles} boxSize="28px" color="brand.primary" />
                    </Flex>

                    <Text fontSize="xl" fontWeight="800" mb="2">
                        Bem-vindo ao Mercado Pró-Familia!
                    </Text>

                    <Text fontSize="sm" color="fg.muted" mb="6" lineHeight="1.6">
                        {tourIndex === 0
                            ? "Vamos te mostrar como funciona o app, rapidinho!"
                            : `Ótimo! Agora vamos ver a parte de ${currentTour?.label.toLowerCase()}s.`}
                    </Text>

                    {currentTour && (
                        <Flex
                            align="center"
                            gap="3"
                            p="4"
                            bg={`${currentTour.color}10`}
                            borderRadius="12px"
                            mb="6"
                            border="1px solid"
                            borderColor={`${currentTour.color}30`}
                        >
                            <Flex
                                w="40px"
                                h="40px"
                                borderRadius="10px"
                                bg={`${currentTour.color}20`}
                                align="center"
                                justify="center"
                                flexShrink={0}
                            >
                                <Icon as={currentTour.icon} boxSize="20px" color={currentTour.color} />
                            </Flex>
                            <Box textAlign="left">
                                <Text fontWeight="600" fontSize="sm">
                                    Tour: {currentTour.label}
                                </Text>
                                <Text fontSize="xs" color="fg.muted">
                                    {currentTour.steps.length} passos rápidos
                                </Text>
                            </Box>
                        </Flex>
                    )}

                    {pendingTours.length > 1 && (
                        <Text fontSize="xs" color="fg.muted" mb="4">
                            Você tem {pendingTours.length} tours disponíveis
                        </Text>
                    )}

                    <Flex direction="column" gap="2">
                        <Button
                            w="100%"
                            bg="brand.primary"
                            color="white"
                            size="lg"
                            borderRadius="14px"
                            onClick={handleStartTour}
                            fontWeight="700"
                        >
                            Vamos lá!
                            <LuArrowRight size={16} />
                        </Button>
                        <Button
                            w="100%"
                            variant="ghost"
                            size="sm"
                            onClick={handleSkipAll}
                            color="fg.muted"
                        >
                            Pular por agora
                        </Button>
                    </Flex>
                </MotionBox>
            </AnimatePresence>
        </Flex>
    );
}
