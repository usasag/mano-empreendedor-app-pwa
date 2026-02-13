"use client";

import { useState, useEffect } from "react";
import { Box, Flex, Text, Icon } from "@chakra-ui/react";
import { LuDownload, LuX } from "react-icons/lu";
import { motion, AnimatePresence } from "framer-motion";

const MotionBox = motion.create(Box);

export function InstallPrompt() {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
    const [showBanner, setShowBanner] = useState(false);

    useEffect(() => {
        // Check if user dismissed recently
        const dismissed = localStorage.getItem("pwa-install-dismissed");
        if (dismissed) {
            const dismissedAt = parseInt(dismissed, 10);
            const sevenDays = 7 * 24 * 60 * 60 * 1000;
            if (Date.now() - dismissedAt < sevenDays) return;
        }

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
        localStorage.setItem("pwa-install-dismissed", Date.now().toString());
    };

    return (
        <AnimatePresence>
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
                                Acesse mais rápido direto da sua tela inicial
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
        </AnimatePresence>
    );
}
