"use client";

import { useEffect } from "react";
import { Box, Flex, Text, Button, Icon, Stack } from "@chakra-ui/react";
import { LuCircleAlert, LuRefreshCw, LuHouse, LuLogIn } from "react-icons/lu";
import { createLogger } from "@/lib/logger";

const log = createLogger("app.error");

/**
 * Route-level error boundary.
 *
 * The client-side <ErrorBoundary> in the layout only catches errors thrown
 * while React renders in the browser. Anything thrown on the server — a failed
 * server action, a data fetch, a rejected authorization — lands here instead,
 * and without this file Next.js shows its bare "Application error" screen with
 * no way back.
 *
 * Next.js redacts server error messages in production (only a digest survives),
 * so this page cannot tell the user *which* error happened. It offers the three
 * recoveries that actually resolve the realistic causes instead: retry a
 * transient failure, sign in again after a session lapse, or leave for a page
 * that works.
 */
export default function AppError({
    error,
    reset,
}: {
    error: Error & { digest?: string };
    reset: () => void;
}) {
    useEffect(() => {
        log.error("Unhandled route error:", error.message, error.digest);
    }, [error]);

    return (
        <Flex minH="70vh" align="center" justify="center" px={4} py={10}>
            <Box
                bg="bg.surface"
                borderRadius="xl"
                boxShadow="sm"
                p={{ base: 6, md: 8 }}
                maxW="480px"
                w="100%"
                textAlign="center"
            >
                <Icon as={LuCircleAlert} boxSize="48px" color="red.500" mb={4} />
                <Text fontSize={{ base: "lg", md: "xl" }} fontWeight="700" color="fg.default" mb={2}>
                    Algo deu errado
                </Text>
                <Text fontSize="sm" color="fg.muted" mb={6}>
                    Não conseguimos carregar esta página. Isso costuma ser passageiro —
                    tente de novo. Se você estiver há muito tempo sem usar o aplicativo,
                    talvez precise entrar na sua conta novamente.
                </Text>

                <Stack gap={3}>
                    <Button
                        bg="brand.primary"
                        color="white"
                        _hover={{ bg: "brand.primary.dark" }}
                        onClick={reset}
                        w="100%"
                    >
                        <Icon as={LuRefreshCw} />
                        Tentar novamente
                    </Button>
                    <Flex gap={3} direction={{ base: "column", sm: "row" }}>
                        <Button
                            variant="outline"
                            flex="1"
                            onClick={() => { window.location.href = "/login"; }}
                        >
                            <Icon as={LuLogIn} />
                            Entrar novamente
                        </Button>
                        <Button
                            variant="outline"
                            flex="1"
                            onClick={() => { window.location.href = "/"; }}
                        >
                            <Icon as={LuHouse} />
                            Ir para o início
                        </Button>
                    </Flex>
                </Stack>

                {error.digest && (
                    <Text fontSize="xs" color="fg.muted" mt={5}>
                        Código do erro: {error.digest}
                    </Text>
                )}
            </Box>
        </Flex>
    );
}
