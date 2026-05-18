"use client";

import { useMemo, useState } from "react";
import {
    Badge,
    Box,
    Button,
    Flex,
    Icon,
    Input,
    Separator,
    Text,
} from "@chakra-ui/react";
import { LuSend, LuShieldCheck } from "react-icons/lu";
import type { SupportTicket, TicketCategory, TicketPriority, TicketStatus } from "@/types/ticket";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { formatDateTime } from "./shared/format";

interface AdminTicketsTabProps {
    tickets: SupportTicket[];
    onUpdateStatus: (ticketId: string, status: TicketStatus) => Promise<void>;
    onReply: (ticketId: string, message: string) => Promise<void>;
}

const statusOptions: TicketStatus[] = ["aberto", "em_analise", "aguardando_usuario", "resolvido", "fechado"];

const statusColorMap: Record<TicketStatus, string> = {
    aberto: "blue",
    em_analise: "yellow",
    aguardando_usuario: "orange",
    resolvido: "green",
    fechado: "gray",
};

const statusLabelMap: Record<TicketStatus, string> = {
    aberto: "Aberto",
    em_analise: "Em análise",
    aguardando_usuario: "Aguardando usuário",
    resolvido: "Resolvido",
    fechado: "Fechado",
};

const categoryLabelMap: Record<TicketCategory, string> = {
    suporte_loja: "Loja/Vendas",
    suporte_mentoria: "Mentoria",
    financeiro: "Financeiro",
    tecnico: "Técnico",
    outro: "Outro",
};

const priorityLabelMap: Record<TicketPriority, string> = {
    baixa: "Baixa",
    média: "Média",
    alta: "Alta",
    urgente: "Urgente",
};

export function AdminTicketsTab({ tickets, onUpdateStatus, onReply }: AdminTicketsTabProps) {
    const [statusFilter, setStatusFilter] = useState<TicketStatus | "">("");
    const [categoryFilter, setCategoryFilter] = useState<TicketCategory | "">("");
    const [priorityFilter, setPriorityFilter] = useState<TicketPriority | "">("");
    const [replyById, setReplyById] = useState<Record<string, string>>({});

    const filteredTickets = useMemo(() => {
        return tickets.filter((ticket) => {
            const matchesStatus = statusFilter ? ticket.status === statusFilter : true;
            const matchesCategory = categoryFilter ? ticket.category === categoryFilter : true;
            const matchesPriority = priorityFilter ? ticket.priority === priorityFilter : true;
            return matchesStatus && matchesCategory && matchesPriority;
        });
    }, [tickets, statusFilter, categoryFilter, priorityFilter]);

    if (tickets.length === 0) {
        return <Text p={8} textAlign="center" color="fg.muted">Nenhum ticket encontrado.</Text>;
    }

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700" mb={3}>Tickets ({filteredTickets.length})</Text>
                <Flex gap={2} flexWrap="wrap">
                    <Box minW="190px">
                        <NativeSelectRoot size="sm">
                            <NativeSelectField value={statusFilter} onChange={(e) => setStatusFilter(e.currentTarget.value as TicketStatus | "") }>
                                <option value="">Todos os status</option>
                                {statusOptions.map((status) => (
                                    <option key={status} value={status}>{statusLabelMap[status]}</option>
                                ))}
                            </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                    <Box minW="190px">
                        <NativeSelectRoot size="sm">
                            <NativeSelectField value={categoryFilter} onChange={(e) => setCategoryFilter(e.currentTarget.value as TicketCategory | "") }>
                                <option value="">Todas as categorias</option>
                                <option value="suporte_loja">Loja/Vendas</option>
                                <option value="suporte_mentoria">Mentoria</option>
                                <option value="financeiro">Financeiro</option>
                                <option value="tecnico">Técnico</option>
                                <option value="outro">Outro</option>
                            </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                    <Box minW="190px">
                        <NativeSelectRoot size="sm">
                            <NativeSelectField value={priorityFilter} onChange={(e) => setPriorityFilter(e.currentTarget.value as TicketPriority | "") }>
                                <option value="">Todas as prioridades</option>
                                <option value="baixa">Baixa</option>
                                <option value="media">Média</option>
                                <option value="alta">Alta</option>
                                <option value="urgente">Urgente</option>
                            </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                </Flex>
            </Box>

            {filteredTickets.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">Nenhum ticket com os filtros selecionados.</Text>
            ) : (
                filteredTickets.map((ticket, idx) => (
                    <Box key={ticket.id}>
                        <Box px={5} py={4}>
                            <Flex align="center" justify="space-between" gap={3} wrap="wrap" mb={2}>
                                <Text fontWeight="700" fontSize="sm">{ticket.title}</Text>
                                <Flex gap={2} align="center" wrap="wrap">
                                    <Badge colorPalette={statusColorMap[ticket.status]} borderRadius="full" px={2} py={1} fontSize="xs">
                                        {statusLabelMap[ticket.status]}
                                    </Badge>
                                    <Badge variant="outline" borderRadius="full" px={2} py={1} fontSize="xs">
                                        {categoryLabelMap[ticket.category]}
                                    </Badge>
                                    <Badge variant="subtle" borderRadius="full" px={2} py={1} fontSize="xs" colorPalette={ticket.priority === "urgente" ? "red" : "gray"}>
                                        {priorityLabelMap[ticket.priority]}
                                    </Badge>
                                </Flex>
                            </Flex>

                            <Text fontSize="xs" color="fg.muted" mb={2}>
                                Solicitante: {ticket.requesterName} ({ticket.requesterEmail})
                            </Text>
                            <Text fontSize="sm" mb={2}>{ticket.description}</Text>
                            <Text fontSize="xs" color="fg.muted" mb={3}>
                                Última atualização: {formatDateTime(ticket.lastMessageAt)}
                            </Text>

                            <Flex gap={2} flexWrap="wrap" mb={3}>
                                {statusOptions.map((status) => (
                                    <Button
                                        key={status}
                                        size="sm"
                                        variant={ticket.status === status ? "solid" : "outline"}
                                        colorPalette={ticket.status === status ? "red" : "gray"}
                                        px={4}
                                        borderRadius="lg"
                                        onClick={() => onUpdateStatus(ticket.id, status)}
                                    >
                                        {statusLabelMap[status]}
                                    </Button>
                                ))}
                            </Flex>

                            <Box bg="bg.panel" borderRadius="lg" p={3} border="1px solid" borderColor="border.default">
                                <Flex align="center" gap={2} mb={2}>
                                    <Icon as={LuShieldCheck} color="red.500" />
                                    <Text fontSize="xs" fontWeight="600">Resposta da administração</Text>
                                </Flex>
                                <Flex gap={2} align="start" direction={{ base: "column", md: "row" }}>
                                    <Input
                                        value={replyById[ticket.id] || ""}
                                        onChange={(e) => setReplyById((prev) => ({ ...prev, [ticket.id]: e.target.value }))}
                                        placeholder="Digite uma resposta para este ticket"
                                        borderRadius="lg"
                                        px={4}
                                    />
                                    <Button
                                        size="sm"
                                        bg="brand.secondary"
                                        color="white"
                                        _hover={{ bg: "brand.secondary.dark" }}
                                        px={4}
                                        borderRadius="xl"
                                        onClick={async () => {
                                            const message = (replyById[ticket.id] || "").trim();
                                            if (!message) return;
                                            await onReply(ticket.id, message);
                                            setReplyById((prev) => ({ ...prev, [ticket.id]: "" }));
                                        }}
                                    >
                                        <Icon as={LuSend} mr={2} /> Responder
                                    </Button>
                                </Flex>
                            </Box>
                        </Box>
                        {idx < filteredTickets.length - 1 && <Separator />}
                    </Box>
                ))
            )}
        </Box>
    );
}
