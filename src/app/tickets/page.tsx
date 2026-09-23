"use client";

import { useEffect, useMemo, useState } from "react";
import {
    Box,
    Flex,
    Text,
    Button,
    Spinner,
    Icon,
    Input,
    Textarea,
    Badge,
    SimpleGrid,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuLifeBuoy,
    LuPlus,
    LuSend,
    LuInbox,
    LuMessageSquare,
    LuShieldCheck,
} from "react-icons/lu";
import { useRouter } from "next/navigation";
import { useAuthStore } from "@/features/auth/store";
import { useTicketsStore } from "@/features/tickets/store";
import {
    addTicketMessage,
    createSupportTicket,
    updateTicketStatus,
} from "@/features/tickets/services";
import {
    TicketCategory,
    TicketContext,
    TicketPriority,
    TicketStatus,
    TicketMessage,
} from "@/types/ticket";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const MotionBox = motion.create(Box);
const log = createLogger("tickets.page");

const statusColorMap: Record<TicketStatus, string> = {
    aberto: "blue",
    em_analise: "yellow",
    aguardando_usuario: "orange",
    resolvido: "green",
    fechado: "gray",
};

export default function TicketsPage() {
    const router = useRouter();
    const { t } = useLanguage();
    const { user, profile, loading, initialized } = useAuthStore();
    const prefersReduced = useReducedMotion();

    const fadeInUp = prefersReduced
        ? {}
        : { initial: { opacity: 0, y: 14 }, animate: { opacity: 1, y: 0 } };

    const {
        requesterTickets,
        adminTickets,
        selectedTicket,
        selectedMessages,
        loadingTickets,
        loadingMessages,
        error,
        fetchRequesterTickets,
        fetchAdminTickets,
        fetchTicketDetails,
        clearSelectedTicket,
    } = useTicketsStore();

    const isAdmin = profile?.role === "administrador";
    const [activeTab, setActiveTab] = useState<"meus" | "admin">("meus");

    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [category, setCategory] = useState<TicketCategory | "">("");
    const [priority, setPriority] = useState<TicketPriority | "">("");
    const [context, setContext] = useState<TicketContext | "">("");
    const [creating, setCreating] = useState(false);

    const [messageText, setMessageText] = useState("");
    const [sendingMessage, setSendingMessage] = useState(false);

    const [adminStatusFilter, setAdminStatusFilter] = useState<TicketStatus | "">("");
    const [adminCategoryFilter, setAdminCategoryFilter] = useState<TicketCategory | "">("");
    const [updatingStatus, setUpdatingStatus] = useState(false);

    const categoryOptions = useMemo<{ value: TicketCategory; label: string }[]>(() => [
        { value: "suporte_loja", label: t("tickets.catLoja") },
        { value: "suporte_mentoria", label: t("tickets.catMentoria") },
        { value: "financeiro", label: t("tickets.catFinanceiro") },
        { value: "tecnico", label: t("tickets.catTecnico") },
        { value: "outro", label: t("tickets.catOutro") },
    ], [t]);

    const priorityOptions = useMemo<{ value: TicketPriority; label: string }[]>(() => [
        { value: "baixa", label: t("tickets.priBaixa") },
        { value: "média", label: t("tickets.priMedia") },
        { value: "alta", label: t("tickets.priAlta") },
        { value: "urgente", label: t("tickets.priUrgente") },
    ], [t]);

    const contextOptions = useMemo<{ value: TicketContext; label: string }[]>(() => [
        { value: "vendedor", label: t("tickets.ctxVendedor") },
        { value: "mentor", label: t("tickets.ctxMentor") },
        { value: "geral", label: t("tickets.ctxGeral") },
    ], [t]);

    const statusOptions = useMemo<{ value: TicketStatus; label: string }[]>(() => [
        { value: "aberto", label: t("tickets.stAberto") },
        { value: "em_analise", label: t("tickets.stAnalise") },
        { value: "aguardando_usuario", label: t("tickets.stAguardando") },
        { value: "resolvido", label: t("tickets.stResolvido") },
        { value: "fechado", label: t("tickets.stFechado") },
    ], [t]);

    const categoryLabelMap = useMemo<Record<TicketCategory, string>>(() => ({
        suporte_loja: t("tickets.catLoja"),
        suporte_mentoria: t("tickets.catMentoria"),
        financeiro: t("tickets.catFinanceiro"),
        tecnico: t("tickets.catTecnico"),
        outro: t("tickets.catOutro"),
    }), [t]);

    const statusLabelMap = useMemo<Record<TicketStatus, string>>(() => ({
        aberto: t("tickets.stAberto"),
        em_analise: t("tickets.stAnalise"),
        aguardando_usuario: t("tickets.stAguardando"),
        resolvido: t("tickets.stResolvido"),
        fechado: t("tickets.stFechado"),
    }), [t]);

    const priorityLabelMap = useMemo<Record<TicketPriority, string>>(() => ({
        baixa: t("tickets.priBaixa"),
        média: t("tickets.priMedia"),
        alta: t("tickets.priAlta"),
        urgente: t("tickets.priUrgente"),
    }), [t]);

    const formatDate = (value: unknown): string => {
        if (!value) return "";
        if (
            typeof value === "object" &&
            value !== null &&
            "toDate" in value &&
            typeof (value as { toDate: () => Date }).toDate === "function"
        ) {
            return (value as { toDate: () => Date }).toDate().toLocaleString();
        }
        if (value instanceof Date) {
            return value.toLocaleString();
        }
        return new Date(value as string | number).toLocaleString();
    };

    const renderMessageBubble = (message: TicketMessage, currentUserId: string) => {
        const isMine = message.authorId === currentUserId;
        const isAdminUser = message.authorType === "administracao";
        const bg = isAdminUser ? "bg.panel" : isMine ? "brand.primary" : "bg.panel";
        const color = isMine ? "white" : "fg.default";

        return (
            <Flex key={message.id} justify={isMine ? "flex-end" : "flex-start"}>
                <Box
                    maxW="85%"
                    bg={bg}
                    color={color}
                    borderRadius="14px"
                    px="12px"
                    py="10px"
                    border="1px solid"
                    borderColor={isMine ? "transparent" : "border.default"}
                >
                    <Text fontSize="xs" opacity={0.8} mb="4px">
                        {message.authorName} - {formatDate(message.createdAt)}
                    </Text>
                    <Text fontSize="sm" whiteSpace="pre-wrap">
                        {message.message}
                    </Text>
                </Box>
            </Flex>
        );
    };

    useEffect(() => {
        if (initialized && !loading && !user) {
            router.replace("/login");
        }
    }, [initialized, loading, user, router]);

    useEffect(() => {
        if (!user) return;
        fetchRequesterTickets(user.uid);
    }, [user, fetchRequesterTickets]);

    useEffect(() => {
        if (!isAdmin || !user) return;
        fetchAdminTickets({
            status: adminStatusFilter,
            category: adminCategoryFilter,
        });
    }, [isAdmin, user, adminStatusFilter, adminCategoryFilter, fetchAdminTickets]);

    const visibleTickets = useMemo(() => {
        if (activeTab === "admin" && isAdmin) {
            return adminTickets;
        }
        return requesterTickets;
    }, [activeTab, isAdmin, adminTickets, requesterTickets]);

    const openCount = visibleTickets.filter((t) => ["aberto", "em_analise", "aguardando_usuario"].includes(t.status)).length;
    const doneCount = visibleTickets.filter((t) => ["resolvido", "fechado"].includes(t.status)).length;

    const handleCreateTicket = async () => {
        if (!user || !profile) return;
        if (!title.trim() || !description.trim() || !category || !priority || !context) {
            toaster.error({ title: t("tickets.validationError") });
            return;
        }

        setCreating(true);
        try {
            const ticketId = await createSupportTicket({
                title: title.trim(),
                description: description.trim(),
                category: category as TicketCategory,
                priority: priority as TicketPriority,
                context: context as TicketContext,
                requesterId: user.uid,
                requesterName: profile.displayName || user.displayName || "Usuário",
                requesterEmail: profile.email || user.email || "",
                requesterRole: profile.role,
            });

            setTitle("");
            setDescription("");
            setCategory("");
            setPriority("");
            setContext("");
            toaster.success({ title: t("tickets.successCreated") });

            await fetchRequesterTickets(user.uid);
            if (isAdmin && activeTab === "admin") {
                await fetchAdminTickets({ status: adminStatusFilter, category: adminCategoryFilter });
            }
            await fetchTicketDetails(ticketId);
        } catch (error) {
            log.error("Failed to create ticket:", error);
            toaster.error({ title: t("tickets.errorCreated") });
        } finally {
            setCreating(false);
        }
    };

    const handleOpenTicket = async (ticketId: string) => {
        await fetchTicketDetails(ticketId);
    };

    const handleSendMessage = async () => {
        if (!user || !profile || !selectedTicket || !messageText.trim()) return;

        setSendingMessage(true);
        try {
            await addTicketMessage({
                ticketId: selectedTicket.id,
                authorId: user.uid,
                authorName: profile.displayName || user.displayName || "Usuário",
                authorType: isAdmin ? "administracao" : "solicitante",
                message: messageText.trim(),
            });
            setMessageText("");

            await fetchTicketDetails(selectedTicket.id);
            if (user) {
                await fetchRequesterTickets(user.uid);
            }
            if (isAdmin) {
                await fetchAdminTickets({ status: adminStatusFilter, category: adminCategoryFilter });
            }
        } catch (error) {
            log.error("Failed to send ticket message:", error);
            toaster.error({ title: t("tickets.errorSending") });
        } finally {
            setSendingMessage(false);
        }
    };

    const handleUpdateStatus = async (status: TicketStatus) => {
        if (!selectedTicket || !isAdmin || !user || !profile) return;
        setUpdatingStatus(true);
        try {
            await updateTicketStatus(selectedTicket.id, status, {
                uid: user.uid,
                displayName: profile.displayName,
            });

            await fetchTicketDetails(selectedTicket.id);
            await fetchRequesterTickets(selectedTicket.requesterId);
            await fetchAdminTickets({ status: adminStatusFilter, category: adminCategoryFilter });
            toaster.success({ title: t("tickets.statusUpdated") });
        } catch (error) {
            log.error("Failed to update ticket status:", error);
            toaster.error({ title: t("tickets.errorStatusUpdate") });
        } finally {
            setUpdatingStatus(false);
        }
    };

    if (!initialized || loading || !user || !profile) {
        return (
            <Flex minH="100dvh" justify="center" align="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    return (
        <Box pb="100px">
            <MotionBox
                {...fadeInUp}
                bg="linear-gradient(135deg, #0EA5E9 0%, #2563EB 55%, #14B8A6 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "34px", md: "40px" }}
                pb="56px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex align="center" gap="10px" mb="8px">
                    <Icon as={LuLifeBuoy} boxSize="24px" />
                    <Text as="h1" fontSize="2xl" fontWeight="800">
                        {t("tickets.title")}
                    </Text>
                </Flex>
                <Text fontSize="sm" opacity={0.9} maxW="760px">
                    {t("tickets.subtitle")}
                </Text>
            </MotionBox>

            <Box px={{ base: "16px", md: "40px" }} mt="-26px" position="relative" zIndex={1}>
                <MotionBox {...fadeInUp} transition={{ delay: 0.05 }} bg="bg.surface" borderRadius="20px" boxShadow="card" p="16px" mb="16px">
                    <Flex gap="8px" flexWrap="wrap" role="tablist">
                        <Button
                            size="sm"
                            variant={activeTab === "meus" ? "solid" : "outline"}
                            colorPalette="blue"
                            borderRadius="lg"
                            paddingX={3}
                            paddingY={1}
                            onClick={() => setActiveTab("meus")}
                            role="tab"
                            aria-selected={activeTab === "meus"}
                        >
                            {t("tickets.myTicketsBtn")}
                        </Button>
                        {isAdmin && (
                            <Button
                                size="sm"
                                variant={activeTab === "admin" ? "solid" : "outline"}
                                colorPalette="red"
                                borderRadius="lg"
                                paddingX={3}
                                paddingY={1}
                                onClick={() => setActiveTab("admin")}
                                role="tab"
                                aria-selected={activeTab === "admin"}
                            >
                                <Icon as={LuShieldCheck} mr="6px" />
                                {t("tickets.adminPanelBtn")}
                            </Button>
                        )}
                    </Flex>

                    {isAdmin && activeTab === "admin" && (
                        <Flex mt="12px" gap="10px" direction={{ base: "column", md: "row" }}>
                            <Box minW={{ md: "220px" }}>
                                <NativeSelectRoot size="sm">
                                    <NativeSelectField
                                        value={adminStatusFilter}
                                        onChange={(e) => setAdminStatusFilter(e.currentTarget.value as TicketStatus | "")}
                                        paddingX={3}
                                        paddingY={1}
                                        borderRadius="lg"
                                    >
                                        <option value="">{t("tickets.allStatuses")}</option>
                                        {statusOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>
                            <Box minW={{ md: "220px" }}>
                                <NativeSelectRoot size="sm">
                                    <NativeSelectField
                                        value={adminCategoryFilter}
                                        onChange={(e) => setAdminCategoryFilter(e.currentTarget.value as TicketCategory | "")}
                                        paddingX={3}
                                        paddingY={1}
                                        borderRadius="lg"
                                    >
                                        <option value="">{t("tickets.allCategories")}</option>
                                        {categoryOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                            </option>
                                        ))}
                                    </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>
                        </Flex>
                    )}
                </MotionBox>

                <SimpleGrid columns={{ base: 2, md: 4 }} gap="12px" mb="16px">
                    <MotionBox {...fadeInUp} transition={{ delay: 0.08 }} bg="bg.surface" borderRadius="16px" p="14px" boxShadow="card">
                        <Text fontSize="xs" color="fg.muted">{t("tickets.total")}</Text>
                        <Text fontSize="2xl" fontWeight="800">{visibleTickets.length}</Text>
                    </MotionBox>
                    <MotionBox {...fadeInUp} transition={{ delay: 0.11 }} bg="bg.surface" borderRadius="16px" p="14px" boxShadow="card">
                        <Text fontSize="xs" color="fg.muted">{t("tickets.inProgress")}</Text>
                        <Text fontSize="2xl" fontWeight="800" color="blue.500">{openCount}</Text>
                    </MotionBox>
                    <MotionBox {...fadeInUp} transition={{ delay: 0.14 }} bg="bg.surface" borderRadius="16px" p="14px" boxShadow="card">
                        <Text fontSize="xs" color="fg.muted">{t("tickets.resolved")}</Text>
                        <Text fontSize="2xl" fontWeight="800" color="green.500">{doneCount}</Text>
                    </MotionBox>
                    <MotionBox {...fadeInUp} transition={{ delay: 0.17 }} bg="bg.surface" borderRadius="16px" p="14px" boxShadow="card">
                        <Text fontSize="xs" color="fg.muted">{t("tickets.profile")}</Text>
                        <Text fontSize="sm" fontWeight="700" textTransform="capitalize">{profile.role}</Text>
                    </MotionBox>
                </SimpleGrid>

                <Flex direction={{ base: "column", lg: "row" }} gap="16px" align="start">
                    <MotionBox {...fadeInUp} transition={{ delay: 0.2 }} flex="1" w="full" bg="bg.surface" borderRadius="20px" boxShadow="card" p="18px">
                        <Flex align="center" justify="space-between" mb="10px">
                            <Text fontSize="md" fontWeight="700">
                                {t("tickets.openNewTicket")}
                            </Text>
                            <Icon as={LuPlus} color="brand.primary" />
                        </Flex>
                        <Flex direction="column" gap="10px">
                            <Input
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder={t("tickets.ticketTitlePlaceholder")}
                                size="sm"
                                borderRadius="14px"
                                paddingX={3}
                                paddingY={2}
                            />
                            <Textarea
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder={t("tickets.ticketDescPlaceholder")}
                                borderRadius="14px"
                                rows={5}
                                size="sm"
                                paddingX={3}
                                paddingY={2}
                            />
                            <Flex gap="10px" direction={{ base: "column", xl: "row" }} wrap="wrap">
                                <Box flex="1" minW={{ base: "100%", md: "280px" }}>
                                    <NativeSelectRoot size="sm" w="full">
                                        <NativeSelectField
                                            value={category}
                                            onChange={(e) => setCategory(e.currentTarget.value as TicketCategory)}
                                            paddingX={3}
                                            paddingY={1}
                                            borderRadius="lg"
                                        >
                                        <option value="" disabled>{t("tickets.selectCategory")}</option>
                                        {categoryOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                                </option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>
                                <Box flex="1" minW={{ base: "100%", md: "260px" }}>
                                    <NativeSelectRoot size="sm" w="full">
                                        <NativeSelectField
                                            value={priority}
                                            onChange={(e) => setPriority(e.currentTarget.value as TicketPriority)}
                                            paddingX={3}
                                            paddingY={1}
                                            borderRadius="lg"
                                        >
                                        <option value="" disabled>{t("tickets.selectPriority")}</option>
                                        {priorityOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                                </option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>
                                <Box flex="1" minW={{ base: "100%", md: "280px" }}>
                                    <NativeSelectRoot size="sm" w="full">
                                        <NativeSelectField
                                            value={context}
                                            onChange={(e) => setContext(e.currentTarget.value as TicketContext)}
                                            paddingX={3}
                                            paddingY={1}
                                            borderRadius="lg"
                                        >
                                        <option value="" disabled>{t("tickets.selectContext")}</option>
                                        {contextOptions.map((option) => (
                                            <option key={option.value} value={option.value}>
                                                {option.label}
                                                </option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>
                            </Flex>
                            <Button
                                alignSelf="start"
                                size="sm"
                                bg="brand.primary"
                                color="white"
                                _hover={{ bg: "brand.primary.dark" }}
                                onClick={handleCreateTicket}
                                loading={creating}
                                loadingText={t("tickets.loadingText")}
                                paddingX={4}
                                paddingY={2}
                                borderRadius="xl"
                            >
                                {t("tickets.createBtn")}
                            </Button>
                        </Flex>
                    </MotionBox>

                    <MotionBox {...fadeInUp} transition={{ delay: 0.24 }} flex="1" w="full" bg="bg.surface" borderRadius="20px" boxShadow="card" p="18px">
                        <Text fontSize="md" fontWeight="700" mb="10px">
                            {activeTab === "admin" && isAdmin ? t("tickets.ticketListTitle") : t("tickets.historyTitle")}
                        </Text>

                        {loadingTickets ? (
                            <Flex justify="center" py="28px">
                                <Spinner color="brand.primary" />
                            </Flex>
                        ) : error ? (
                            <Flex direction="column" align="center" py="24px" color="fg.muted">
                                <Icon as={LuInbox} boxSize="36px" mb="8px" />
                                <Text fontSize="sm" mb="12px">{t("common.loadError")}</Text>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    borderRadius="lg"
                                    paddingX={3}
                                    paddingY={1}
                                    onClick={() => {
                                        if (activeTab === "admin" && isAdmin) {
                                            fetchAdminTickets({ status: adminStatusFilter, category: adminCategoryFilter });
                                        } else {
                                            fetchRequesterTickets(user.uid);
                                        }
                                    }}
                                >
                                    {t("common.retry")}
                                </Button>
                            </Flex>
                        ) : visibleTickets.length === 0 ? (
                            <Flex direction="column" align="center" py="24px" color="fg.muted">
                                <Icon as={LuInbox} boxSize="36px" mb="8px" />
                                <Text fontSize="sm">{t("tickets.noTicketsFound")}</Text>
                            </Flex>
                        ) : (
                            <Flex direction="column" gap="8px" maxH="460px" overflowY="auto" pr="4px">
                                {visibleTickets.map((ticket) => (
                                    <Box
                                        key={ticket.id}
                                        border="1px solid"
                                        borderColor={selectedTicket?.id === ticket.id ? "brand.primary" : "border.default"}
                                        bg={selectedTicket?.id === ticket.id ? "brand.primary/5" : "transparent"}
                                        borderRadius="14px"
                                        p="12px"
                                        cursor="pointer"
                                        onClick={() => handleOpenTicket(ticket.id)}
                                    >
                                        <Flex justify="space-between" gap="8px">
                                            <Text fontSize="sm" fontWeight="700" lineClamp={1}>
                                                {ticket.title}
                                            </Text>
                                            <Badge colorPalette={statusColorMap[ticket.status]}>{statusLabelMap[ticket.status]}</Badge>
                                        </Flex>
                                        <Text fontSize="xs" color="fg.muted" mt="3px" lineClamp={1}>
                                            {categoryLabelMap[ticket.category]} - {t("tickets.priorityLabel", { priority: priorityLabelMap[ticket.priority] })}
                                        </Text>
                                        <Text fontSize="xs" color="fg.muted" mt="2px">
                                            {t("tickets.updatedAtLabel", { date: formatDate(ticket.lastMessageAt) })}
                                        </Text>
                                    </Box>
                                ))}
                            </Flex>
                        )}
                    </MotionBox>
                </Flex>

                <MotionBox {...fadeInUp} transition={{ delay: 0.3 }} mt="16px" bg="bg.surface" borderRadius="20px" boxShadow="card" p="18px">
                    {!selectedTicket ? (
                        <Flex direction="column" align="center" py="28px" color="fg.muted">
                            <Icon as={LuMessageSquare} boxSize="42px" mb="8px" />
                            <Text fontSize="sm">{t("tickets.selectTicketPrompt")}</Text>
                        </Flex>
                    ) : (
                        <>
                            <Flex justify="space-between" align="start" gap="10px" mb="10px" wrap="wrap">
                                <Box>
                                    <Text fontWeight="800">{selectedTicket.title}</Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {t("tickets.requesterLabel", { name: selectedTicket.requesterName, email: selectedTicket.requesterEmail })}
                                    </Text>
                                </Box>
                                <Flex gap="8px" align="center" wrap="wrap">
                                    <Badge colorPalette={statusColorMap[selectedTicket.status]}>{statusLabelMap[selectedTicket.status]}</Badge>
                                    <Badge>{categoryLabelMap[selectedTicket.category]}</Badge>
                                    <Badge>{t("tickets.priorityLabel", { priority: priorityLabelMap[selectedTicket.priority] })}</Badge>
                                </Flex>
                            </Flex>

                            {isAdmin && activeTab === "admin" && (
                                <Flex gap="8px" mb="10px" wrap="wrap">
                                    {statusOptions.map((option) => (
                                        <Button
                                            key={option.value}
                                            size="xs"
                                            variant={selectedTicket.status === option.value ? "solid" : "outline"}
                                            colorPalette={selectedTicket.status === option.value ? "red" : "gray"}
                                            paddingX={3}
                                            borderRadius="md"
                                            onClick={() => handleUpdateStatus(option.value)}
                                            loading={updatingStatus && selectedTicket.status !== option.value}
                                        >
                                            {option.label}
                                        </Button>
                                    ))}
                                </Flex>
                            )}

                            <Box bg="bg.canvas" borderRadius="12px" p="12px" minH="220px" maxH="360px" overflowY="auto">
                                {loadingMessages ? (
                                    <Flex justify="center" py="24px">
                                        <Spinner color="brand.primary" />
                                    </Flex>
                                ) : (
                                    <Flex direction="column" gap="8px">
                                        {selectedMessages.map((message) => renderMessageBubble(message, user.uid))}
                                    </Flex>
                                )}
                            </Box>

                            <Flex mt="10px" gap="8px" direction={{ base: "column", md: "row" }}>
                                <Textarea
                                    value={messageText}
                                    onChange={(e) => setMessageText(e.target.value)}
                                    placeholder={t("tickets.writeMessagePlaceholder")}
                                    borderRadius="12px"
                                    rows={3}
                                    size="sm"
                                    paddingX={3}
                                    paddingY={2}
                                />
                                <Button
                                    size="sm"
                                    bg="brand.secondary"
                                    color="white"
                                    _hover={{ bg: "brand.secondary.dark" }}
                                    onClick={handleSendMessage}
                                    loading={sendingMessage}
                                    loadingText={t("tickets.loadingText")}
                                    minW={{ md: "130px" }}
                                    paddingX={4}
                                    paddingY={2}
                                    borderRadius="xl"
                                >
                                    <Icon as={LuSend} mr="6px" />
                                    {t("tickets.sendBtn")}
                                </Button>
                            </Flex>

                            <Button mt="8px" size="sm" variant="outline" paddingX={3} borderRadius="lg" onClick={clearSelectedTicket}>
                                {t("tickets.closeViewBtn")}
                            </Button>
                        </>
                    )}
                </MotionBox>
            </Box>
        </Box>
    );
}
