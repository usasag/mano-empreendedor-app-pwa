"use client";

import React from "react";
import { Box, Flex, Text, Button, Icon } from "@chakra-ui/react";
import { LuCircleAlert, LuRefreshCw } from "react-icons/lu";

interface ErrorBoundaryProps {
    children: React.ReactNode;
    fallback?: React.ReactNode;
}

interface ErrorBoundaryState {
    hasError: boolean;
    error: Error | null;
}

export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
    constructor(props: ErrorBoundaryProps) {
        super(props);
        this.state = { hasError: false, error: null };
    }

    static getDerivedStateFromError(error: Error): ErrorBoundaryState {
        return { hasError: true, error };
    }

    componentDidCatch(error: Error, errorInfo: React.ErrorInfo): void {
        console.error("[ErrorBoundary] Uncaught error:", error, errorInfo);
    }

    handleReset = () => {
        this.setState({ hasError: false, error: null });
    };

    render() {
        if (this.state.hasError) {
            if (this.props.fallback) {
                return this.props.fallback;
            }

            return <ErrorFallback error={this.state.error} onReset={this.handleReset} />;
        }

        return this.props.children;
    }
}

function ErrorFallback({ error, onReset }: { error: Error | null; onReset: () => void }) {
    return (
        <Flex
            minH="300px"
            align="center"
            justify="center"
            p={8}
        >
            <Box
                bg="bg.surface"
                borderRadius="xl"
                boxShadow="sm"
                p={8}
                maxW="480px"
                w="100%"
                textAlign="center"
            >
                <Icon as={LuCircleAlert} boxSize="48px" color="red.500" mb={4} />
                <Text fontSize="xl" fontWeight="700" color="fg.default" mb={2}>
                    Algo deu errado
                </Text>
                <Text fontSize="sm" color="fg.muted" mb={4}>
                    Ocorreu um erro inesperado. Tente recarregar a pagina ou voltar para a tela inicial.
                </Text>
                {error && process.env.NODE_ENV === "development" && (
                    <Box
                        bg="bg.panel"
                        borderRadius="lg"
                        p={3}
                        mb={4}
                        textAlign="left"
                        overflow="auto"
                        maxH="120px"
                    >
                        <Text fontSize="xs" fontFamily="mono" color="red.400">
                            {error.message}
                        </Text>
                    </Box>
                )}
                <Flex gap={3} justify="center">
                    <Button
                        variant="outline"
                        size="sm"
                        onClick={onReset}
                        px={2}
                    >
                        <Icon as={LuRefreshCw} mr={2} />
                        Tentar Novamente
                    </Button>
                    <Button
                        bg="brand.primary"
                        color="white"
                        _hover={{ bg: "brand.primary.dark" }}
                        size="sm"
                        onClick={() => { window.location.href = "/"; }}
                        px={2}
                    >
                        Ir para Início
                    </Button>
                </Flex>
            </Box>
        </Flex>
    );
}
