"use client";

import {
    Box,
    Text,
    Stack,
    Button,
    HStack,
    Icon,
    Flex,
    Badge,
} from "@chakra-ui/react";
import { Avatar } from "@/components/ui/avatar";
import { Tag } from "@/components/ui/tag";
import { MentorProfile } from "@/types/mentorship";
import { LuMapPin, LuBriefcase, LuClock, LuStar, LuSparkles, LuLinkedin } from "react-icons/lu";

interface MentorCardProps {
    mentor: MentorProfile;
    currentUserId?: string;
    onRequestClick: (mentor: MentorProfile) => void;
}

function isMentorNew(mentor: MentorProfile): boolean {
    if (!mentor.createdAt) return false;
    const createdDate = mentor.createdAt instanceof Date
        ? mentor.createdAt
        : new Date(mentor.createdAt as unknown as string);
    if (isNaN(createdDate.getTime())) return false;
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    return createdDate > oneMonthAgo;
}

export const MentorCard = ({ mentor, currentUserId, onRequestClick }: MentorCardProps) => {
    const isNew = isMentorNew(mentor) && (mentor.rating_count === 0 || !mentor.rating_count);
    const isOwnMentorship = Boolean(currentUserId) && (mentor.userId === currentUserId || mentor.id === currentUserId);

    return (
        <Box
            w="full"
            bg="bg.surface"
            boxShadow="card"
            borderRadius="card"
            p="20px"
            textAlign="center"
            border="1px solid"
            borderColor="border.default"
            transition="all 0.2s"
            _hover={{ boxShadow: "lg", transform: "translateY(-2px)" }}
            position="relative"
            display="flex"
            flexDirection="column"
            h="100%"
        >
            {isNew && (
                <Badge
                    position="absolute"
                    top="12px"
                    left="12px"
                    colorPalette="green"
                    variant="solid"
                    borderRadius="full"
                    px="8px"
                    py="2px"
                    fontSize="xs"
                    fontWeight="600"
                    display="flex"
                    alignItems="center"
                    gap="4px"
                >
                    <Icon as={LuSparkles} boxSize="10px" />
                    Novo
                </Badge>
            )}

            {mentor.rating_avg > 0 && (
                <Flex
                    position="absolute"
                    top="12px"
                    right="12px"
                    align="center"
                    gap="2px"
                    bg="bg.panel"
                    px="8px"
                    py="3px"
                    borderRadius="full"
                >
                    <Icon as={LuStar} boxSize="12px" color="orange.400" />
                    <Text fontSize="xs" fontWeight="700" color="fg.default">
                        {mentor.rating_avg.toFixed(1)}
                    </Text>
                </Flex>
            )}

            <Avatar
                size="xl"
                src={mentor.photoURL}
                name={mentor.displayName}
                mb="16px"
                mx="auto"
            />

            <Text fontWeight="700" fontSize="lg" color="fg.default">
                {mentor.displayName}
            </Text>

            <HStack justify="center" mt="4px" color="fg.muted" fontSize="sm" gap="6px">
                <Icon as={LuMapPin} boxSize="14px" />
                <Text>{mentor.region}</Text>
            </HStack>

            <Text mt="16px" color="fg.muted" fontSize="sm" lineHeight="1.5" wordBreak="break-word" whiteSpace="pre-line">
                {mentor.bio}
            </Text>

            <Flex justify="center" mt="16px" flexWrap="wrap" gap="8px">
                {mentor.expertise.map((skill) => (
                    <Tag key={skill} size="sm" colorPalette="blue" variant="subtle" borderRadius="full" px="10px" py="4px">
                        {skill}
                    </Tag>
                ))}
            </Flex>

            {mentor.linkedin && (
                <a href={mentor.linkedin} target="_blank" rel="noopener noreferrer">
                    <Button
                        mt="12px"
                        size="sm"
                        variant="outline"
                        borderRadius="full"
                        p={3}
                    >
                        <Icon as={LuLinkedin} />
                        LinkedIn
                    </Button>
                </a>
            )}

            <Stack mt="20px" gap="8px" align="center">
                 <HStack fontSize="sm" color="fg.muted" gap="8px" w="100%" justify="center" align="center">
                    <Icon as={LuBriefcase} boxSize="16px" flexShrink={0} />
                    <Text textAlign="center">{mentor.yearsOfExperience} anos de experiência</Text>
                </HStack>
                 <HStack fontSize="sm" color="fg.muted" gap="8px" w="100%" justify="center" align="start">
                    <Icon as={LuClock} boxSize="16px" flexShrink={0} mt="2px" />
                    <Text textAlign="center">{mentor.availability}</Text>
                </HStack>
            </Stack>

            <Box mt="auto" pt="24px" w="full">
                <Button
                    w="full"
                    bg={isOwnMentorship ? "bg.panel" : "brand.primary"}
                    color={isOwnMentorship ? "fg.muted" : "white"}
                    onClick={() => {
                        if (isOwnMentorship) return;
                        onRequestClick(mentor);
                    }}
                    disabled={isOwnMentorship}
                    borderRadius="button"
                    _hover={isOwnMentorship ? {} : { bg: "brand.primary.dark" }}
                >
                    {isOwnMentorship ? "Essa é a sua mentoria" : "Solicitar Mentoria"}
                </Button>
            </Box>
        </Box>
    );
};
