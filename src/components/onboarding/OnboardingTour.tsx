"use client";

import { useEffect, useState, useCallback, useRef } from "react";
import { Box, Flex, Text, Button, Icon } from "@chakra-ui/react";
import { LuX, LuArrowRight, LuArrowLeft, LuSparkles } from "react-icons/lu";
import { motion, AnimatePresence } from "framer-motion";
import { useRouter, usePathname } from "next/navigation";

const MotionBox = motion.create(Box);

export interface TourStep {
    target: string;
    /** Alternative target selector for mobile (< 768px). Falls back to `target` if not provided or not found. */
    mobileTarget?: string;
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
    // Return viewport-relative coordinates (since overlay is position: fixed)
    return {
        top: rect.top,
        left: rect.left,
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
    const viewportHeight = window.innerHeight;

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

    // Clamp horizontally
    left = Math.max(16, Math.min(left, viewportWidth - tooltipWidth - 16));

    // Clamp vertically — if tooltip goes below viewport, flip to top
    if (top + tooltipHeight > viewportHeight - 16) {
        top = targetRect.top - tooltipHeight - padding;
    }
    // If it goes above viewport, push it down
    if (top < 16) {
        top = 16;
    }

    return { top, left };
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

        // On mobile (< 768px), try the mobile-specific target first
        const isMobile = window.innerWidth < 768;
        const targetSelector = isMobile && currentStep.mobileTarget
            ? currentStep.mobileTarget
            : currentStep.target;

        let el = document.querySelector(targetSelector);

        // If mobile target not found, fall back to the default target
        if (!el && isMobile && currentStep.mobileTarget) {
            el = document.querySelector(currentStep.target);
        }

        if (!el) return false;

        // Scroll element into view first, then capture viewport-relative rect
        el.scrollIntoView({ behavior: "smooth", block: "center" });
        const rect = el.getBoundingClientRect();
        setTargetRect({
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
        });
        return true;
    }, [currentStep]);

    const needsNavigation = currentStep?.route && !pathname.startsWith(currentStep.route);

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
            // Use longer retry window (30 attempts × 300ms = 9s) to account for
            // page data loading, auth checks, and component hydration
            const tryFind = () => {
                retryRef.current++;
                if (findTarget()) {
                    timerRef.current = setTimeout(() => setReady(true), 400);
                } else if (retryRef.current < 30) {
                    timerRef.current = setTimeout(tryFind, 300);
                } else {
                    setTargetNotFound(true);
                }
            };

            // Wait longer after navigation for the page to fully render
            const initialDelay = retryRef.current === 0 ? 500 : 150;
            timerRef.current = setTimeout(tryFind, initialDelay);
        }, 0);

        return () => {
            if (timerRef.current) clearTimeout(timerRef.current);
        };
    }, [step, pathname, currentStep?.route, findTarget, needsNavigation, router]);

    // Re-find on resize or scroll (since overlay is fixed, target rect changes on scroll)
    useEffect(() => {
        const handleUpdate = () => {
            if (!currentStep) return;
            const isMobile = window.innerWidth < 768;
            const targetSelector = isMobile && currentStep.mobileTarget
                ? currentStep.mobileTarget
                : currentStep.target;
            let el = document.querySelector(targetSelector);
            if (!el && isMobile && currentStep.mobileTarget) {
                el = document.querySelector(currentStep.target);
            }
            if (el) {
                const rect = el.getBoundingClientRect();
                setTargetRect({
                    top: rect.top,
                    left: rect.left,
                    width: rect.width,
                    height: rect.height,
                });
            }
        };
        window.addEventListener("resize", handleUpdate);
        window.addEventListener("scroll", handleUpdate, true);
        return () => {
            window.removeEventListener("resize", handleUpdate);
            window.removeEventListener("scroll", handleUpdate, true);
        };
    }, [currentStep]);

    // Re-trigger target search when pathname changes (navigation completed)
    useEffect(() => {
        if (!needsNavigation && !ready && !targetNotFound) {
            retryRef.current = 0;
        }
    }, [pathname, needsNavigation, ready, targetNotFound]);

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
                <Box bg="bg.surface" borderRadius="16px" p="6" textAlign="center" boxShadow="xl" maxW="320px">
                    <Icon as={LuSparkles} boxSize="24px" color="brand.primary" mb="2" />
                    <Text fontSize="sm" fontWeight="600" color="fg.default" mb="1">
                        {targetNotFound
                            ? "Não encontramos o elemento nesta tela."
                            : (needsNavigation ? "Indo até a página..." : "Preparando o tour...")}
                    </Text>
                    {targetNotFound && (
                        <Text fontSize="xs" color="fg.muted" mb="3">
                            Pode ser que a página ainda esteja carregando.
                        </Text>
                    )}
                    {targetNotFound && (
                        <Flex gap="3" justify="center" flexWrap="wrap">
                            <Button
                                size="sm"
                                variant="outline"
                                px="4"
                                borderRadius="lg"
                                onClick={() => {
                                    retryRef.current = 0;
                                    setTargetNotFound(false);
                                }}
                            >
                                Tentar novamente
                            </Button>
                            <Button size="sm" colorPalette="blue" px="4" borderRadius="lg" onClick={next}>
                                Pular passo
                            </Button>
                            <Button size="sm" variant="ghost" color="fg.muted" px="4" onClick={handleSkip}>
                                Sair
                            </Button>
                        </Flex>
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
    const effectiveTooltipWidth = Math.min(340, window.innerWidth - 32);
    const tooltipPos = getTooltipPosition(
        {
            top: highlight.top - pad,
            left: highlight.left - pad,
            width: highlight.width + pad * 2,
            height: highlight.height + pad * 2,
        },
        currentStep.position || "bottom",
        effectiveTooltipWidth,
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
                    w={{ base: "calc(100vw - 32px)", sm: "340px" }}
                    maxW="340px"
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
