"use client";

import { useEffect } from "react";
import {
    Box,
    Text,
    Stack,
    Badge,
    Flex,
    Button,
    Spinner,
    HStack,
    Icon,
    Input,
    Textarea,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuArrowLeft, LuInbox } from "react-icons/lu";
import Link from "next/link";
import { useMentorshipStore } from "@/features/mentorship/store";
import { useAuthStore } from "@/features/auth/store";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { focusRingStyle } from "@/lib/accessibility";
import { MentorshipStatus } from "@/types/mentorship";
import { updateMentorshipRequestStatus } from "@/features/mentorship/services";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";
import { useState } from "react";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const log = createLogger("mentorship.requests");
const MotionBox = motion.create(Box);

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

    return <Badge px="10px" py="4px" borderRadius="full" colorPalette={colorMap[status]}>{labelMap[status]}</Badge>;
};

const formatDate = (date: unknown) => {
    if (!date) return "";
    if (
        typeof date === "object" &&
        date !== null &&
        "toDate" in date &&
        typeof (date as { toDate: () => Date }).toDate === "function"
    ) {
        return (date as { toDate: () => Date }).toDate().toLocaleDateString();
    }
    if (date instanceof Date) {
        return date.toLocaleDateString();
    }
    return new Date(date as string | number).toLocaleDateString();
};

export default function MyRequestsPage() {
    const { user } = useAuthStore();
    const { t } = useLanguage();
    const prefersReduced = useReducedMotion();
    const {
        receivedRequests,
        sentRequests,
        loadingRequests,
        errorRequests,
        fetchRequests,
        userMentorProfile,
    } = useMentorshipStore();

    const [actionRequestId, setActionRequestId] = useState<string | null>(null);
    const [actionStatus, setActionStatus] = useState<MentorshipStatus | null>(null);
    const [responseMessage, setResponseMessage] = useState("");
    const [mentorContactInfo, setMentorContactInfo] = useState("");

    useEffect(() => {
        if (user) {
            fetchRequests(user.uid, !!userMentorProfile);
        }
    }, [user, userMentorProfile, fetchRequests]);

    const handleStatusUpdate = async (requestId: string, status: MentorshipStatus) => {
        try {
            await updateMentorshipRequestStatus(requestId, status, {
                mentorResponseMessage: responseMessage.trim() || undefined,
                mentorContactInfo: mentorContactInfo.trim() || undefined,
            });
            toaster.success({ title: "Status atualizado!" });
            setActionRequestId(null);
            setActionStatus(null);
            setResponseMessage("");
            setMentorContactInfo("");
            if (user) {
                fetchRequests(user.uid, !!userMentorProfile);
            }
        } catch (error) {
            log.error("Error updating status:", error);
            toaster.error({ title: "Erro ao atualizar status" });
        }
    };

    const openActionComposer = (requestId: string, status: MentorshipStatus) => {
        setActionRequestId(requestId);
        setActionStatus(status);
        setResponseMessage("");
        setMentorContactInfo("");
    };

    if (!user) {
        return (
            <Flex justify="center" align="center" minH="100dvh" bg="bg.canvas">
                <Text color="fg.muted">Faça login para ver suas solicitações</Text>
            </Flex>
        );
    }

    if (loadingRequests) {
        return (
            <Flex justify="center" align="center" minH="100dvh" bg="bg.canvas">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (errorRequests) {
        return (
            <Flex
                direction="column"
                justify="center"
                align="center"
                minH="100dvh"
                bg="bg.canvas"
                gap="16px"
            >
                <Text color="fg.muted">{t("common.loadError")}</Text>
                <Button
                    colorPalette="blue"
                    onClick={() => fetchRequests(user.uid, !!userMentorProfile)}
                >
                    {t("common.retry")}
                </Button>
            </Flex>
        );
    }

    return (
        <Box minH="100dvh" bg="bg.canvas" pb="80px">
            {/* Header */}
            <MotionBox
                {...(prefersReduced ? {} : { initial: { opacity: 0, y: -20 }, animate: { opacity: 1, y: 0 } })}
                transition={prefersReduced ? { duration: 0 } : undefined}
                bg="bg.surface"
                px={{ base: "20px", md: "32px" }}
                pt="48px"
                pb="20px"
                borderBottom="1px solid"
                borderColor="border.default"
            >
                <Link href="/mentorship" aria-label={t("mentorship.backBtnAriaLabel")}>
                    <Flex align="center" gap="6px" mb="16px" opacity={0.7} {...focusRingStyle}>
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            {t("mentorship.backBtn")}
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="xl" fontWeight="800" color="fg.default">
                    Minhas Solicitações
                </Text>
            </MotionBox>

            <Box px={{ base: "16px", md: "32px" }} py="20px">
                <Stack gap="24px">
                    {/* Sent Requests */}
                    <Box>
                        <Text fontSize="lg" fontWeight="700" color="fg.default" mb="16px">
                            Enviadas
                        </Text>
                        {sentRequests.length === 0 ? (
                            <Flex
                                direction="column"
                                align="center"
                                justify="center"
                                py="40px"
                                bg="bg.surface"
                                borderRadius="16px"
                            >
                                <Icon as={LuInbox} boxSize="48px" color="fg.muted" mb="12px" />
                                <Text color="fg.muted">Nenhuma solicitação enviada</Text>
                            </Flex>
                        ) : (
                            <Stack gap="12px">
                                {sentRequests.map((req) => (
                                    <Box
                                        key={req.id}
                                        p="16px"
                                        bg="bg.surface"
                                        borderRadius="16px"
                                        boxShadow="sm"
                                    >
                                        <Flex
                                            justify="space-between"
                                            align="start"
                                            direction={{ base: "column", md: "row" }}
                                            gap="12px"
                                        >
                                            <Box flex="1">
                                                <Text fontWeight="600" color="fg.default">
                                                    Mentor: {req.mentorName}
                                                </Text>
                                                <Text color="fg.muted" fontSize="sm" mt="4px">
                                                    Enviado em {formatDate(req.createdAt)}
                                                </Text>
                                                <Text mt="8px" fontSize="sm" color="fg.default">
                                                    {req.message}
                                                </Text>
                                                {req.status === "accepted" && (
                                                    <Box
                                                        mt="12px"
                                                        p="12px"
                                                        colorPalette="green" bg="colorPalette.subtle"
                                                        borderRadius="12px"
                                                        border="1px solid"
                                                        borderColor="colorPalette.muted"
                                                    >
                                                        <Text fontSize="sm" fontWeight="600" color="colorPalette.fg">
                                                            Contato: {req.contactInfo}
                                                        </Text>
                                                    </Box>
                                                )}
                                                {req.mentorResponseMessage && (
                                                    <Text mt="8px" fontSize="sm" color="fg.default">
                                                        Resposta do mentor: {req.mentorResponseMessage}
                                                    </Text>
                                                )}
                                                {req.mentorContactInfo && (
                                                    <Text mt="8px" fontSize="sm" fontWeight="600" color="brand.primary">
                                                        Contato do mentor: {req.mentorContactInfo}
                                                    </Text>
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
                            <Text fontSize="lg" fontWeight="700" color="fg.default" mb="16px">
                                Recebidas
                            </Text>
                            {receivedRequests.length === 0 ? (
                                <Flex
                                    direction="column"
                                    align="center"
                                    justify="center"
                                    py="40px"
                                    bg="bg.surface"
                                    borderRadius="16px"
                                >
                                    <Icon as={LuInbox} boxSize="48px" color="fg.muted" mb="12px" />
                                    <Text color="fg.muted">Nenhuma solicitação recebida</Text>
                                </Flex>
                            ) : (
                                <Stack gap="12px">
                                    {receivedRequests.map((req) => (
                                        <Box
                                            key={req.id}
                                            p="16px"
                                            bg="bg.surface"
                                            borderRadius="16px"
                                            boxShadow="sm"
                                        >
                                            <Flex
                                                justify="space-between"
                                                align="start"
                                                direction={{ base: "column", md: "row" }}
                                                gap="12px"
                                            >
                                                <Box flex="1">
                                                    <Text fontWeight="600" color="fg.default">
                                                        De: {req.menteeName}
                                                    </Text>
                                                    <Text color="fg.muted" fontSize="sm" mt="4px">
                                                        Recebido em {formatDate(req.createdAt)}
                                                    </Text>
                                                    <Text mt="8px" fontSize="sm" color="fg.default">
                                                        {req.message}
                                                    </Text>
                                                    <Text mt="8px" fontSize="sm" fontWeight="600" color="brand.primary">
                                                        Contato: {req.contactInfo}
                                                    </Text>
                                                    {req.mentorResponseMessage && (
                                                        <Text mt="8px" fontSize="sm" color="fg.default">
                                                            Sua resposta: {req.mentorResponseMessage}
                                                        </Text>
                                                    )}
                                                </Box>
                                                <Stack align={{ base: "start", md: "end" }} gap="12px">
                                                    <StatusBadge status={req.status} />
                                                    {req.status === "pending" && (
                                                        <Stack gap="8px" align={{ base: "stretch", md: "end" }}>
                                                            {actionRequestId === req.id && (actionStatus === "accepted" || actionStatus === "rejected") && (
                                                                <Box
                                                                    p="12px"
                                                                    bg="bg.panel"
                                                                    borderRadius="12px"
                                                                    border="1px solid"
                                                                    borderColor="border.default"
                                                                    minW={{ base: "100%", md: "320px" }}
                                                                >
                                                                    <Text fontSize="xs" color="fg.muted" mb="6px">
                                                                        {actionStatus === "accepted" ? "Mensagem para o mentorado" : "Motivo da recusa (opcional)"}
                                                                    </Text>
                                                                    <Textarea
                                                                        value={responseMessage}
                                                                        onChange={(e) => setResponseMessage(e.currentTarget.value)}
                                                                        rows={3}
                                                                        placeholder={actionStatus === "accepted" ? "Ex.: Vamos iniciar na próxima semana." : "Ex.: Minha agenda está lotada no momento."}
                                                                        mb="8px"
                                                                    />
                                                                    <Text fontSize="xs" color="fg.muted" mb="6px">
                                                                        Seu contato para o mentorado {actionStatus === "accepted" ? "(obrigatório)" : "(opcional)"}
                                                                    </Text>
                                                                    <Input
                                                                        value={mentorContactInfo}
                                                                        onChange={(e) => setMentorContactInfo(e.currentTarget.value)}
                                                                        placeholder="WhatsApp, e-mail ou outro contato"
                                                                        mb="8px"
                                                                    />
                                                                    <HStack justify="flex-end" gap="8px">
                                                                        <Button
                                                                            size="sm"
                                                                            variant="outline"
                                                                            onClick={() => {
                                                                                setActionRequestId(null);
                                                                                setActionStatus(null);
                                                                                setResponseMessage("");
                                                                                setMentorContactInfo("");
                                                                            }}
                                                                        >
                                                                            Cancelar
                                                                        </Button>
                                                                        <Button
                                                                            size="sm"
                                                                            colorPalette={actionStatus === "accepted" ? "green" : "red"}
                                                                            onClick={() => handleStatusUpdate(req.id, actionStatus)}
                                                                            disabled={actionStatus === "accepted" && !mentorContactInfo.trim()}
                                                                        >
                                                                            Confirmar {actionStatus === "accepted" ? "aceite" : "recusa"}
                                                                        </Button>
                                                                    </HStack>
                                                                </Box>
                                                            )}

                                                            <HStack gap="8px">
                                                            <Button
                                                                size="sm"
                                                                bg="green.500"
                                                                color="white"
                                                                borderRadius="10px"
                                                                onClick={() => openActionComposer(req.id, "accepted")}
                                                                _hover={{ bg: "green.600" }}
                                                                p={3}
                                                            >
                                                                Aceitar
                                                            </Button>
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                colorPalette="red"
                                                                borderRadius="10px"
                                                                onClick={() => openActionComposer(req.id, "rejected")}
                                                                p={3}
                                                            >
                                                                Recusar
                                                            </Button>
                                                            </HStack>
                                                        </Stack>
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
            </Box>
        </Box>
    );
}
