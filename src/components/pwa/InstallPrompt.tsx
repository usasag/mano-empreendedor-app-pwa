"use client";

import { useState, useEffect } from "react";
import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { LuDownload, LuX, LuShare } from "react-icons/lu";
import { motion, AnimatePresence } from "framer-motion";

const MotionBox = motion.create(Box);

function isIOS(): boolean {
    if (typeof navigator === "undefined") return false;
    return /iPad|iPhone|iPod/.test(navigator.userAgent) && !(window as any).MSStream;
}

function isInStandaloneMode(): boolean {
    if (typeof window === "undefined") return false;
    return (
        ("standalone" in window.navigator && (window.navigator as any).standalone) ||
        window.matchMedia("(display-mode: standalone)").matches
    );
}

export function InstallPrompt() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [showBanner, setShowBanner] = useState(false);
    const [showIOSInstructions, setShowIOSInstructions] = useState(false);

    useEffect(() => {
        // Don't show if already installed
        if (isInStandaloneMode()) return;

        // Check if user dismissed recently
        const dismissed = localStorage.getItem("pwa-install-dismissed");
        if (dismissed) {
            const dismissedAt = parseInt(dismissed, 10);
            const sevenDays = 7 * 24 * 60 * 60 * 1000;
            if (Date.now() - dismissedAt < sevenDays) return;
        }

        // iOS: show custom instructions (no beforeinstallprompt event)
        if (isIOS()) {
            // Show after a short delay so the page loads first
            const timer = setTimeout(() => setShowIOSInstructions(true), 3000);
            return () => clearTimeout(timer);
        }

        // Android/Desktop: use beforeinstallprompt
        const handler = (e: Event) => {
            e.preventDefault();
            setDeferredPrompt(e);
            setShowBanner(true);
        };

        window.addEventListener("beforeinstallprompt", handler);
        return () => window.removeEventListener("beforeinstallprompt", handler);
    }, []);

    const handleInstall = async () => {
        if (!deferredPrompt) return;
        deferredPrompt.prompt();
        const { outcome } = await deferredPrompt.userChoice;
        if (outcome === "accepted") {
            setShowBanner(false);
        }
        setDeferredPrompt(null);
    };

    const handleDismiss = () => {
        setShowBanner(false);
        setShowIOSInstructions(false);
        localStorage.setItem("pwa-install-dismissed", Date.now().toString());
    };

    return (
        <AnimatePresence>
            {/* Android / Desktop native install */}
            {showBanner && (
                <MotionBox
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    position="fixed"
                    bottom={{ base: "72px", md: "24px" }}
                    left="50%"
                    transform="translateX(-50%)"
                    maxW="400px"
                    w="calc(100% - 32px)"
                    bg="brand.primary"
                    color="white"
                    borderRadius="16px"
                    p="16px"
                    zIndex="banner"
                    boxShadow="xl"
                >
                    <Flex align="center" gap="12px">
                        <Icon as={LuDownload} boxSize="28px" />
                        <Box flex="1">
                            <Text fontWeight="700" fontSize="sm">
                                Instalar Casa da União
                            </Text>
                            <Text fontSize="xs" opacity={0.85}>
                                Acesse mais rapido direto da sua tela inicial
                            </Text>
                        </Box>
                        <Flex gap="4px" align="center">
                            <Box
                                as="button"
                                onClick={handleInstall}
                                bg="white"
                                color="brand.primary"
                                px="14px"
                                py="8px"
                                borderRadius="10px"
                                fontWeight="700"
                                fontSize="xs"
                                cursor="pointer"
                                _hover={{ opacity: 0.9 }}
                            >
                                Instalar
                            </Box>
                            <Box
                                as="button"
                                onClick={handleDismiss}
                                p="6px"
                                borderRadius="full"
                                cursor="pointer"
                                _hover={{ bg: "rgba(255,255,255,0.15)" }}
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                            >
                                <Icon as={LuX} boxSize="18px" />
                            </Box>
                        </Flex>
                    </Flex>
                </MotionBox>
            )}

            {/* iOS install instructions */}
            {showIOSInstructions && (
                <MotionBox
                    initial={{ y: 100, opacity: 0 }}
                    animate={{ y: 0, opacity: 1 }}
                    exit={{ y: 100, opacity: 0 }}
                    transition={{ type: "spring", damping: 25, stiffness: 300 }}
                    position="fixed"
                    bottom={{ base: "72px", md: "24px" }}
                    left="50%"
                    transform="translateX(-50%)"
                    maxW="400px"
                    w="calc(100% - 32px)"
                    bg="brand.primary"
                    color="white"
                    borderRadius="16px"
                    p="16px"
                    zIndex="banner"
                    boxShadow="xl"
                >
                    <Flex justify="space-between" align="flex-start" mb="10px">
                        <Flex align="center" gap="8px">
                            <Icon as={LuDownload} boxSize="24px" />
                            <Text fontWeight="700" fontSize="sm">
                                Instalar Casa da União
                            </Text>
                        </Flex>
                        <Box
                            as="button"
                            onClick={handleDismiss}
                            p="4px"
                            borderRadius="full"
                            cursor="pointer"
                            _hover={{ bg: "rgba(255,255,255,0.15)" }}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                        >
                            <Icon as={LuX} boxSize="18px" />
                        </Box>
                    </Flex>
                    <Flex direction="column" gap="8px" fontSize="xs" opacity={0.95}>
                        <Flex align="center" gap="8px">
                            <Text fontWeight="700" bg="rgba(255,255,255,0.2)" px="8px" py="2px" borderRadius="full">
                                1
                            </Text>
                            <Flex align="center" gap="4px">
                                <Text>Toque no botao</Text>
                                <Icon as={LuShare} boxSize="16px" />
                                <Text fontWeight="600">Compartilhar</Text>
                            </Flex>
                        </Flex>
                        <Flex align="center" gap="8px">
                            <Text fontWeight="700" bg="rgba(255,255,255,0.2)" px="8px" py="2px" borderRadius="full">
                                2
                            </Text>
                            <Text>
                                Role e toque em <Text as="span" fontWeight="600">&quot;Adicionar a Tela de Inicio&quot;</Text>
                            </Text>
                        </Flex>
                        <Flex align="center" gap="8px">
                            <Text fontWeight="700" bg="rgba(255,255,255,0.2)" px="8px" py="2px" borderRadius="full">
                                3
                            </Text>
                            <Text>
                                Toque em <Text as="span" fontWeight="600">&quot;Adicionar&quot;</Text> para confirmar
                            </Text>
                        </Flex>
                    </Flex>
                </MotionBox>
            )}
        </AnimatePresence>
    );
}
