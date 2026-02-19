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
import { LuMapPin, LuBriefcase, LuClock, LuStar, LuSparkles } from "react-icons/lu";

interface MentorCardProps {
    mentor: MentorProfile;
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

export const MentorCard = ({ mentor, onRequestClick }: MentorCardProps) => {
    const isNew = isMentorNew(mentor) && (mentor.rating_count === 0 || !mentor.rating_count);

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
                    bg="orange.50"
                    px="8px"
                    py="3px"
                    borderRadius="full"
                >
                    <Icon as={LuStar} boxSize="12px" color="orange.400" />
                    <Text fontSize="xs" fontWeight="700" color="orange.600">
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

            <Text mt="16px" color="fg.muted" fontSize="sm" lineClamp={3} lineHeight="1.5">
                {mentor.bio}
            </Text>

            <Flex justify="center" mt="16px" flexWrap="wrap" gap="8px">
                {mentor.expertise.slice(0, 3).map((skill) => (
                    <Tag key={skill} size="sm" colorPalette="blue" variant="subtle" borderRadius="full">
                        {skill}
                    </Tag>
                ))}
            </Flex>

            <Stack mt="20px" gap="8px" align="center">
                 <HStack fontSize="sm" color="fg.muted" gap="8px">
                    <Icon as={LuBriefcase} boxSize="16px" />
                    <Text>{mentor.yearsOfExperience} anos de experiência</Text>
                </HStack>
                 <HStack fontSize="sm" color="fg.muted" gap="8px">
                    <Icon as={LuClock} boxSize="16px" />
                    <Text>{mentor.availability}</Text>
                </HStack>
            </Stack>

            <Button
                mt="24px"
                w="full"
                bg="brand.primary"
                color="white"
                onClick={() => onRequestClick(mentor)}
                borderRadius="button"
                _hover={{ bg: "brand.primary.dark" }}
            >
                Solicitar Mentoria
            </Button>
        </Box>
    );
};
