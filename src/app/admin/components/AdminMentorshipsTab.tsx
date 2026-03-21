"use client";

import { Badge, Box, Button, Flex, Separator, Text } from "@chakra-ui/react";
import type { MentorProfile, MentorshipRequest, MentorshipStatus } from "@/types/mentorship";
import { formatDateTime } from "./shared/format";

interface AdminMentorshipsTabProps {
    mentors: MentorProfile[];
    requests: MentorshipRequest[];
    onToggleMentorActive: (userId: string, isActive: boolean) => Promise<void>;
    onUpdateRequestStatus: (requestId: string, status: MentorshipStatus) => Promise<void>;
}

const statusColorMap: Record<MentorshipStatus, string> = {
    pending: "yellow",
    accepted: "green",
    rejected: "red",
    completed: "blue",
    cancelled: "gray",
};

const statusLabelMap: Record<MentorshipStatus, string> = {
    pending: "Pendente",
    accepted: "Aceita",
    rejected: "Rejeitada",
    completed: "Concluída",
    cancelled: "Cancelada",
};

export function AdminMentorshipsTab({
    mentors,
    requests,
    onToggleMentorActive,
    onUpdateRequestStatus,
}: AdminMentorshipsTabProps) {
    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700">Mentorias</Text>
                <Text fontSize="xs" color="fg.muted">Gerencie mentores e solicitações de mentoria.</Text>
            </Box>

            <Box px={5} py={4} borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700" fontSize="sm" mb={3}>Mentores ({mentors.length})</Text>
                {mentors.length === 0 ? (
                    <Text color="fg.muted" fontSize="sm">Nenhum mentor cadastrado.</Text>
                ) : (
                    <Flex direction="column" gap={2}>
                        {mentors.map((mentor) => (
                            <Flex key={mentor.id} align="center" justify="space-between" gap={3} wrap="wrap" p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                                <Box>
                                    <Text fontWeight="600" fontSize="sm">{mentor.displayName}</Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {mentor.region} | {mentor.yearsOfExperience} anos | {mentor.expertise.slice(0, 3).join(", ")}
                                    </Text>
                                </Box>
                                <Flex align="center" gap={2}>
                                    <Badge colorPalette={mentor.isActive ? "green" : "gray"} borderRadius="full" px={2} py={1} fontSize="xs">
                                        {mentor.isActive ? "Ativo" : "Inativo"}
                                    </Badge>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        px={4}
                                        borderRadius="xl"
                                        onClick={() => onToggleMentorActive(mentor.userId || mentor.id, !mentor.isActive)}
                                    >
                                        {mentor.isActive ? "Desativar" : "Ativar"}
                                    </Button>
                                </Flex>
                            </Flex>
                        ))}
                    </Flex>
                )}
            </Box>

            <Box px={5} py={4}>
                <Text fontWeight="700" fontSize="sm" mb={3}>Solicitações ({requests.length})</Text>
                {requests.length === 0 ? (
                    <Text color="fg.muted" fontSize="sm">Nenhuma solicitação de mentoria encontrada.</Text>
                ) : (
                    <Flex direction="column" gap={0}>
                        {requests.map((request, idx) => (
                            <Box key={request.id}>
                                <Box py={3}>
                                    <Flex align="center" justify="space-between" gap={3} wrap="wrap" mb={1}>
                                        <Text fontWeight="600" fontSize="sm">{request.menteeName || "Membro"} → {request.mentorName || "Mentor"}</Text>
                                        <Badge colorPalette={statusColorMap[request.status]} borderRadius="full" px={2} py={1} fontSize="xs">
                                            {statusLabelMap[request.status]}
                                        </Badge>
                                    </Flex>
                                    <Text fontSize="sm" mb={1}>{request.message}</Text>
                                    <Text fontSize="xs" color="fg.muted" mb={2}>
                                        Contato: {request.contactInfo || "Não informado"} | {formatDateTime(request.createdAt)}
                                    </Text>
                                    <Flex gap={2} wrap="wrap">
                                        <Button size="sm" variant="outline" px={4} borderRadius="lg" onClick={() => onUpdateRequestStatus(request.id, "pending")}>Pendente</Button>
                                        <Button size="sm" variant="outline" px={4} borderRadius="lg" colorPalette="green" onClick={() => onUpdateRequestStatus(request.id, "accepted")}>Aceitar</Button>
                                        <Button size="sm" variant="outline" px={4} borderRadius="lg" colorPalette="red" onClick={() => onUpdateRequestStatus(request.id, "rejected")}>Rejeitar</Button>
                                        <Button size="sm" variant="outline" px={4} borderRadius="lg" colorPalette="blue" onClick={() => onUpdateRequestStatus(request.id, "completed")}>Concluir</Button>
                                        <Button size="sm" variant="outline" px={4} borderRadius="lg" onClick={() => onUpdateRequestStatus(request.id, "cancelled")}>Cancelar</Button>
                                    </Flex>
                                </Box>
                                {idx < requests.length - 1 && <Separator />}
                            </Box>
                        ))}
                    </Flex>
                )}
            </Box>
        </Box>
    );
}
