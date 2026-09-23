"use client";

import { Badge, Box, Button, Flex, IconButton, Separator, Text } from "@chakra-ui/react";
import type { MentorProfile, MentorshipRequest } from "@/types/mentorship";
import { formatDateTime } from "./shared/format";
import { LuLinkedin } from "react-icons/lu";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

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

export function AdminMentorshipsTab({
    mentors,
    requests,
    onToggleMentorActive,
}: AdminMentorshipsTabProps) {
    const { t } = useLanguage();

    const statusLabelMap: Record<MentorshipRequest["status"], string> = {
        pending: t("admin.mentorships.statusPending"),
        accepted: t("admin.mentorships.statusAccepted"),
        rejected: t("admin.mentorships.statusRejected"),
        completed: t("admin.mentorships.statusCompleted"),
        cancelled: t("admin.mentorships.statusCancelled"),
    };

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700">{t("admin.mentorships.title")}</Text>
                <Text fontSize="xs" color="fg.muted">{t("admin.mentorships.subtitle")}</Text>
            </Box>

            <Box px={5} py={4} borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700" fontSize="sm" mb={3}>{t("admin.mentorships.mentorsCount", { count: mentors.length })}</Text>
                {mentors.length === 0 ? (
                    <Text color="fg.muted" fontSize="sm">{t("admin.mentorships.noMentors")}</Text>
                ) : (
                    <Flex direction="column" gap={2}>
                        {mentors.map((mentor) => (
                            <Flex key={mentor.id} align="center" justify="space-between" gap={3} wrap="wrap" p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                                <Box>
                                    <Text fontWeight="600" fontSize="sm">{mentor.displayName}</Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {t("admin.mentorships.mentorMeta", { region: mentor.region, years: mentor.yearsOfExperience, expertise: mentor.expertise.slice(0, 3).join(", ") })}
                                    </Text>
                                </Box>
                                <Flex align="center" gap={2}>
                                    {mentor.linkedin && (
                                        <a
                                            href={mentor.linkedin}
                                            target="_blank"
                                            rel="noopener noreferrer"
                                            aria-label={t("admin.mentorships.linkedinAriaOf", { name: mentor.displayName })}
                                        >
                                            <IconButton
                                                aria-label={t("admin.mentorships.openLinkedin")}
                                                size="sm"
                                                variant="outline"
                                                borderRadius="xl"
                                            >
                                                <LuLinkedin />
                                            </IconButton>
                                        </a>
                                    )}
                                    <Badge colorPalette={mentor.isActive ? "green" : "gray"} borderRadius="full" px={2} py={1} fontSize="xs">
                                        {mentor.isActive ? t("admin.mentorships.active") : t("admin.mentorships.inactive")}
                                    </Badge>
                                    <Button
                                        size="sm"
                                        variant="outline"
                                        px={4}
                                        borderRadius="xl"
                                        onClick={() => onToggleMentorActive(mentor.userId || mentor.id, !mentor.isActive)}
                                    >
                                        {mentor.isActive ? t("admin.mentorships.deactivate") : t("admin.mentorships.activate")}
                                    </Button>
                                </Flex>
                            </Flex>
                        ))}
                    </Flex>
                )}
            </Box>

            <Box px={5} py={4}>
                <Text fontWeight="700" fontSize="sm" mb={3}>{t("admin.mentorships.requestsCount", { count: requests.length })}</Text>
                {requests.length === 0 ? (
                    <Text color="fg.muted" fontSize="sm">{t("admin.mentorships.noRequests")}</Text>
                ) : (
                    <Flex direction="column" gap={0}>
                        {requests.map((request, idx) => (
                            <Box key={request.id}>
                                <Box py={3}>
                                    <Flex align="center" justify="space-between" gap={3} wrap="wrap" mb={1}>
                                        <Text fontWeight="600" fontSize="sm">{request.menteeName || t("admin.mentorships.memberFallback")} → {request.mentorName || t("admin.mentorships.mentorFallback")}</Text>
                                        <Badge colorPalette={statusColorMap[request.status]} borderRadius="full" px={2} py={1} fontSize="xs">
                                            {statusLabelMap[request.status]}
                                        </Badge>
                                    </Flex>
                                    <Text fontSize="sm" mb={1}>{request.message}</Text>
                                    <Text fontSize="xs" color="fg.muted" mb={2}>
                                        {t("admin.mentorships.contactLabel", { contact: request.contactInfo || t("admin.mentorships.notProvided"), date: formatDateTime(request.createdAt) })}
                                    </Text>
                                    <Text fontSize="xs" color="fg.muted">
                                        {t("admin.mentorships.statusNote")}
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
