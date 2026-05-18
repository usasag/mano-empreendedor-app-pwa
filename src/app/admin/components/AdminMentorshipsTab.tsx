"use client";

import { Badge, Box, Button, Flex, IconButton, Separator, Text } from "@chakra-ui/react";
import type { MentorProfile, MentorshipRequest } from "@/types/mentorship";
import { formatDateTime } from "./shared/format";
import { LuLinkedin } from "react-icons/lu";

interface AdminMentorshipsTabProps {
    mentors: MentorProfile[];
    requests: MentorshipRequest[];
    onToggleMentorActive: (userId: string, isActive: boolean) => Promise<void>;
}

const statusColorMap: Record<MentorshipRequest["status"], string> = {
    pending: "yellow",
    accepted: "green",
    rejected: "red",
    completed: "blue",
    cancelled: "gray",
};

const statusLabelMap: Record<MentorshipRequest["status"], string> = {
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
                                        {mentor.region} | {mentor.yearsOfExperience} anos de experiência | {mentor.expertise.slice(0, 3).join(", ")}
                                    </Text>
                                </Box>
                                <Flex align="center" gap={2}>
                                    {mentor.linkedin && (
                                        <a
                                            href={mentor.linkedin}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={`LinkedIn de ${mentor.displayName}`}
                                        >
                                            <IconButton
                                                aria-label="Abrir LinkedIn"
                                                size="sm"
                                                variant="outline"
                                                borderRadius="xl"
                                            >
                                                <LuLinkedin />
                                            </IconButton>
                                        </a>
                                    )}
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
                                    <Text fontSize="xs" color="fg.muted">
                                        Status controlado entre mentor e mentorado.
                                    </Text>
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
