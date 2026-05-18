"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Box, Flex, Text, Button, Icon } from "@chakra-ui/react";
import { LuX, LuArrowRight, LuArrowLeft, LuSparkles } from "react-icons/lu";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname } from "next/navigation";

const MotionBox = motion.create(Box);

export interface TourStep {
    target: string;
    title: string;
    body: string;
    position?: "top" | "bottom" | "left" | "right";
    route?: string;
}

interface OnboardingTourProps {
    steps: TourStep[];
    tourId: string;
    onComplete: () => void;
    onSkip: () => void;
}

interface Rect {
    top: number;
    left: number;
    width: number;
    height: number;
}

// Module-level state that persists across route changes
let _activeTourId: string | null = null;
let _activeStep = 0;

function getTargetRect(target: string): Rect | null {
    const el = document.querySelector(target);
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    return {
        top: rect.top + window.scrollY,
        left: rect.left + window.scrollX,
        width: rect.width,
        height: rect.height,
    };
}

function getTooltipPosition(
    targetRect: Rect,
    position: string,
    tooltipWidth: number,
    tooltipHeight: number
): { top: number; left: number } {
    const padding = 16;
    const viewportWidth = window.innerWidth;

    let top = 0;
    let left = 0;

    switch (position) {
        case "bottom":
            top = targetRect.top + targetRect.height + padding;
            left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
            break;
        case "top":
            top = targetRect.top - tooltipHeight - padding;
            left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
            break;
        case "right":
            top = targetRect.top + targetRect.height / 2 - tooltipHeight / 2;
            left = targetRect.left + targetRect.width + padding;
            break;
        case "left":
            top = targetRect.top + targetRect.height / 2 - tooltipHeight / 2;
            left = targetRect.left - tooltipWidth - padding;
            break;
        default:
            top = targetRect.top + targetRect.height + padding;
            left = targetRect.left + targetRect.width / 2 - tooltipWidth / 2;
    }

    left = Math.max(16, Math.min(left, viewportWidth - tooltipWidth - 16));
    top = Math.max(16, top);

    return { top: top - window.scrollY, left: left - window.scrollX };
}

export function OnboardingTour({ steps, tourId, onComplete, onSkip }: OnboardingTourProps) {
    const router = useRouter();
    const pathname = usePathname();
    const [targetRect, setTargetRect] = useState<Rect | null>(null);
    const [ready, setReady] = useState(false);
    const [targetNotFound, setTargetNotFound] = useState(false);
    const retryRef = useRef(0);
    const timerRef = useRef<ReturnType<typeof setTimeout>>(undefined);

    // Restore step from module-level state if same tour is resuming
    const [step, setStep] = useState(() => {
        if (_activeTourId === tourId) return _activeStep;
        return 0;
    });

    // Keep module-level state in sync
    useEffect(() => {
        _activeTourId = tourId;
        _activeStep = step;
    }, [tourId, step]);

    const currentStep = steps[step];
    const isFirst = step === 0;
    const isLast = step === steps.length - 1;

    const findTarget = useCallback(() => {
        if (!currentStep) return false;
        const rect = getTargetRect(currentStep.target);
        if (rect) {
            setTargetRect(rect);
            const el = document.querySelector(currentStep.target);
            if (el) el.scrollIntoView({ behavior: "smooth", block: "center" });
            return true;
        }
        return false;
    }, [currentStep]);

    const needsNavigation = currentStep?.route && pathname !== currentStep.route;

    useEffect(() => {
        retryRef.current = 0;
        if (timerRef.current) clearTimeout(timerRef.current);

        timerRef.current = setTimeout(() => {
            setReady(false);
            setTargetNotFound(false);
            setTargetRect(null);

            // If step requires a different route, navigate there
            if (needsNavigation) {
                router.push(currentStep.route!);
                return;
            }

            // We're on the right page — keep retrying until the target element appears
            const tryFind = () => {
                retryRef.current++;
                if (findTarget()) {
                    timerRef.current = setTimeout(() => setReady(true), 350);
                } else if (retryRef.current < 15) {
                    timerRef.current = setTimeout(tryFind, 250);
                } else {
                    setTargetNotFound(true);
                }
            };

            timerRef.current = setTimeout(tryFind, 150);
        }, 0);

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [step, pathname, currentStep?.route, findTarget, needsNavigation, router]);

    // Re-find on resize
    useEffect(() => {
        const handleResize = () => findTarget();
        window.addEventListener("resize", handleResize);
        return () => window.removeEventListener("resize", handleResize);
    }, [findTarget]);

    const next = () => {
        if (isLast) {
            _activeTourId = null;
            _activeStep = 0;
            onComplete();
        } else {
            setStep((s) => s + 1);
        }
    };

    const prev = () => {
        if (!isFirst) setStep((s) => s - 1);
    };

    const handleSkip = () => {
        _activeTourId = null;
        _activeStep = 0;
        onSkip();
    };

    if (!currentStep || !targetRect || !ready) {
        return (
            <Flex
                position="fixed"
                inset="0"
                zIndex="modal"
                bg="blackAlpha.600"
                align="center"
                justify="center"
                backdropFilter="blur(4px)"
            >
                <Box bg="bg.surface" borderRadius="16px" p="6" textAlign="center" boxShadow="xl">
                    <Icon as={LuSparkles} boxSize="24px" color="brand.primary" mb="2" />
                    <Text fontSize="sm" fontWeight="600" color="fg.default">
                        {targetNotFound
                            ? "Não conseguimos encontrar o elemento do tour nesta tela."
                            : (needsNavigation ? "Indo até a página..." : "Preparando...")}
                    </Text>
                    {targetNotFound && (
                        <Button mt="3" size="sm" colorPalette="blue" onClick={handleSkip}>
                            Pular este tour
                        </Button>
                    )}
                </Box>
            </Flex>
        );
    }

    const highlight = {
        top: targetRect.top,
        left: targetRect.left,
        width: targetRect.width,
        height: targetRect.height,
    };

    const pad = 8;
    const tooltipPos = getTooltipPosition(
        {
            top: highlight.top - pad,
            left: highlight.left - pad,
            width: highlight.width + pad * 2,
            height: highlight.height + pad * 2,
        },
        currentStep.position || "bottom",
        340,
        200
    );

    return (
        <Box position="fixed" inset="0" zIndex="modal">
            {/* Dark overlay with cutout */}
            <Box position="absolute" inset="0">
                <Box position="absolute" top="0" left="0" right="0" h={`${highlight.top - pad}px`} bg="blackAlpha.600" />
                <Box
                    position="absolute"
                    top={`${highlight.top + highlight.height + pad}px`}
                    left="0" right="0" bottom="0"
                    bg="blackAlpha.600"
                />
                <Box
                    position="absolute"
                    top={`${highlight.top - pad}px`}
                    left="0"
                    w={`${highlight.left - pad}px`}
                    h={`${highlight.height + pad * 2}px`}
                    bg="blackAlpha.600"
                />
                <Box
                    position="absolute"
                    top={`${highlight.top - pad}px`}
                    left={`${highlight.left + highlight.width + pad}px`}
                    right="0"
                    h={`${highlight.height + pad * 2}px`}
                    bg="blackAlpha.600"
                />
            </Box>

            {/* Highlight border */}
            <Box
                position="absolute"
                top={`${highlight.top - pad}px`}
                left={`${highlight.left - pad}px`}
                w={`${highlight.width + pad * 2}px`}
                h={`${highlight.height + pad * 2}px`}
                borderRadius="12px"
                border="2px solid"
                borderColor="brand.primary"
                boxShadow="0 0 0 4px rgba(59, 130, 246, 0.2)"
                pointerEvents="none"
            />

            {/* Tooltip */}
            <AnimatePresence mode="wait">
                <MotionBox
                    key={`${tourId}-${step}`}
                    position="absolute"
                    top={`${tooltipPos.top}px`}
                    left={`${tooltipPos.left}px`}
                    w="340px"
                    bg="bg.surface"
                    borderRadius="16px"
                    boxShadow="xl"
                    p="5"
                    initial={{ opacity: 0, y: 10 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -10 }}
                    transition={{ duration: 0.2 }}
                >
                    <Flex align="center" justify="space-between" mb="3">
                        <Flex align="center" gap="2">
                            <Icon as={LuSparkles} boxSize="18px" color="brand.primary" />
                            <Text fontSize="sm" fontWeight="700" color="brand.primary">
                                {step + 1} de {steps.length}
                            </Text>
                        </Flex>
                        <Box
                            as="button"
                            onClick={handleSkip}
                            p="1"
                            borderRadius="md"
                            color="fg.muted"
                            _hover={{ color: "fg.default", bg: "bg.panel" }}
                            cursor="pointer"
                        >
                            <LuX size={16} />
                        </Box>
                    </Flex>

                    <Text fontWeight="700" fontSize="md" mb="2">
                        {currentStep.title}
                    </Text>
                    <Text fontSize="sm" color="fg.muted" lineHeight="1.6" mb="4">
                        {currentStep.body}
                    </Text>

                    <Flex justify="space-between" align="center">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={handleSkip}
                            color="fg.muted"
                            fontWeight="500"
                            px={4}
                        >
                            Pular tour
                        </Button>
                        <Flex gap="2">
                            {!isFirst && (
                                <Button
                                    variant="outline"
                                    size="sm"
                                    onClick={prev}
                                    borderRadius="10px"
                                    px={4}
                                >
                                    <LuArrowLeft size={14} />
                                    Voltar
                                </Button>
                            )}
                            <Button
                                size="sm"
                                bg="brand.primary"
                                color="white"
                                onClick={next}
                                borderRadius="10px"
                                px={4}
                                _hover={{ transform: "translateY(-1px)" }}
                            >
                                {isLast ? "Finalizar" : "Próximo"}
                                {!isLast && <LuArrowRight size={14} />}
                            </Button>
                        </Flex>
                    </Flex>
                </MotionBox>
            </AnimatePresence>
        </Box>
    );
}

// --- Tour persistence helpers ---

const TOUR_STORAGE_KEY = "onboarding_tours";

interface TourState {
    [tourId: string]: {
        completed: boolean;
        skipped: boolean;
        completedAt?: string;
    };
}

export function getTourState(tourId: string): TourState[string] | null {
    if (typeof window === "undefined") return null;
    try {
        const stored = localStorage.getItem(TOUR_STORAGE_KEY);
        if (!stored) return null;
        const state: TourState = JSON.parse(stored);
        return state[tourId] || null;
    } catch {
        return null;
    }
}

export function setTourCompleted(tourId: string, skipped = false): void {
    if (typeof window === "undefined") return;
    try {
        const stored = localStorage.getItem(TOUR_STORAGE_KEY);
        const state: TourState = stored ? JSON.parse(stored) : {};
        state[tourId] = {
            completed: true,
            skipped,
            completedAt: new Date().toISOString(),
        };
        localStorage.setItem(TOUR_STORAGE_KEY, JSON.stringify(state));
    } catch {
        // ignore
    }
}

export function resetAllTours(): void {
    if (typeof window === "undefined") return;
    localStorage.removeItem(TOUR_STORAGE_KEY);
}
