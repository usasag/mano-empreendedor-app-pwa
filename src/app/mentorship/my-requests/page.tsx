"use client";

import { useEffect } from "react";
import {
    Box,
    Container,
    Heading,
    Text,
    Stack,
    Badge,
    Flex,
    Button,
    Spinner,
    HStack,
} from "@chakra-ui/react";
import { useMentorshipStore } from "@/features/mentorship/store";
import { useAuthStore } from "@/features/auth/store";
import { MentorshipStatus } from "@/types/mentorship";
import { updateMentorshipRequestStatus } from "@/features/mentorship/services";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";

const log = createLogger("mentorship.requests");

const StatusBadge = ({ status }: { status: MentorshipStatus }) => {
    const colorMap: Record<MentorshipStatus, string> = {
        pending: "yellow",
        accepted: "green",
        rejected: "red",
        completed: "blue",
        cancelled: "gray",
    };

    const labelMap: Record<MentorshipStatus, string> = {
        pending: "Pendente",
        accepted: "Aceito",
        rejected: "Recusado",
        completed: "Concluído",
        cancelled: "Cancelado",
    };

    return <Badge p={2} colorPalette={colorMap[status]}>{labelMap[status]}</Badge>;
};

// Helper to format date safely
const formatDate = (date: unknown) => {
    if (!date) return "";
    // Check if it's a Firestore Timestamp
    if (
        typeof date === "object" &&
        date !== null &&
        "toDate" in date &&
        typeof (date as { toDate: () => Date }).toDate === "function"
    ) {
        return (date as { toDate: () => Date }).toDate().toLocaleDateString();
    }
    // Check if it's already a Date object
    if (date instanceof Date) {
        return date.toLocaleDateString();
    }
    // Fallback for string/number
    return new Date(date as string | number).toLocaleDateString();
};

export default function MyRequestsPage() {
    const { user } = useAuthStore();
    const {
        receivedRequests,
        sentRequests,
        loadingRequests,
        fetchRequests,
        userMentorProfile,
    } = useMentorshipStore();

    useEffect(() => {
        if (user) {
            fetchRequests(user.uid, !!userMentorProfile);
        }
    }, [user, userMentorProfile, fetchRequests]);

    const handleStatusUpdate = async (requestId: string, status: MentorshipStatus) => {
        try {
            await updateMentorshipRequestStatus(requestId, status);
            toaster.create({
                title: "Status atualizado",
                type: "success",
            });
            if (user) {
                fetchRequests(user.uid, !!userMentorProfile);
            }
        } catch (error) {
            log.error("Error updating status:", error);
            toaster.create({
                title: "Erro ao atualizar status",
                type: "error",
            });
        }
    };

    if (!user) {
        return (
            <Flex justify="center" py="20">
                <Text>Faça login para ver suas solicitações.</Text>
            </Flex>
        );
    }

    if (loadingRequests) {
        return (
            <Flex justify="center" py="20">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    return (
        <Box py="8" minH="100vh" bg="bg.canvas">
            <Container maxW="container.xl">
                <Heading size="2xl" mb="8" color="brand.primary" padding={3} borderRadius="lg">
                    Minhas Solicitações
                </Heading>

                <Stack gap="12">
                    {/* Sent Requests */}
                    <Box>
                        <Heading size="lg" mb="4">
                            Enviadas
                        </Heading>
                        {sentRequests.length === 0 ? (
                            <Text color="fg.muted">Nenhuma solicitação enviada.</Text>
                        ) : (
                            <Stack gap="4">
                                {sentRequests.map((req) => (
                                    <Box key={req.id} p="6" boxShadow="sm" bg="bg.surface" borderRadius="md">
                                        <Flex justify="space-between" align="start" direction={{ base: "column", md: "row" }} gap="4">
                                            <Box>
                                                <Text fontWeight="bold" fontSize="lg">
                                                    Mentor: {req.mentorName}
                                                </Text>
                                                <Text color="fg.muted" fontSize="sm">
                                                    Enviado em: {formatDate(req.createdAt)}
                                                </Text>
                                                <Text mt="2" fontSize="md">
                                                    {req.message}
                                                </Text>
                                                 {req.status === "accepted" && (
                                                    <Box mt="2" p="2" bg="green.50" borderRadius="md" border="1px solid" borderColor="green.200">
                                                        <Text fontSize="sm" fontWeight="bold" color="green.800">Contato: {req.contactInfo}</Text>
                                                    </Box>
                                                )}
                                            </Box>
                                            <StatusBadge status={req.status} />
                                        </Flex>
                                    </Box>
                                ))}
                            </Stack>
                        )}
                    </Box>

                    {/* Received Requests (Only for Mentors) */}
                    {userMentorProfile && (
                        <Box>
                            <Heading size="lg" mb="4">
                                Recebidas
                            </Heading>
                            {receivedRequests.length === 0 ? (
                                <Text color="fg.muted">Nenhuma solicitação recebida.</Text>
                            ) : (
                                <Stack gap="4">
                                    {receivedRequests.map((req) => (
                                        <Box key={req.id} p="6" boxShadow="sm" bg="bg.surface" borderRadius="md">
                                            <Flex justify="space-between" align="start" direction={{ base: "column", md: "row" }} gap="4">
                                                <Box flex="1">
                                                    <Text fontWeight="bold" fontSize="lg">
                                                        De: {req.menteeName}
                                                    </Text>
                                                    <Text color="fg.muted" fontSize="sm">
                                                        Recebido em: {formatDate(req.createdAt)}
                                                    </Text>
                                                    <Text mt="2" fontSize="md">
                                                        {req.message}
                                                    </Text>
                                                    <Text mt="2" fontSize="sm" fontWeight="bold">
                                                        Contato: {req.contactInfo}
                                                    </Text>
                                                </Box>
                                                <Stack align="end">
                                                    <StatusBadge status={req.status} />
                                                    {req.status === "pending" && (
                                                        <HStack mt="4">
                                                            <Button
                                                                size="sm"
                                                                colorPalette="green"
                                                                onClick={() => handleStatusUpdate(req.id, "accepted")}
                                                            >
                                                                Aceitar
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                colorPalette="red"
                                                                variant="outline"
                                                                onClick={() => handleStatusUpdate(req.id, "rejected")}
                                                            >
                                                                Recusar
                                                            </Button>
                                                        </HStack>
                                                    )}
                                                </Stack>
                                            </Flex>
                                        </Box>
                                    ))}
                                </Stack>
                            )}
                        </Box>
                    )}
                </Stack>
            </Container>
        </Box>
    );
}
