"use client";

import {
    Box,
    Text,
    Stack,
    Button,
    HStack,
    Icon,
    Flex,
} from "@chakra-ui/react";
import { Avatar } from "@/components/ui/avatar";
import { Tag } from "@/components/ui/tag";
import { MentorProfile } from "@/types/mentorship";
import { LuMapPin, LuBriefcase, LuClock } from "react-icons/lu";

interface MentorCardProps {
    mentor: MentorProfile;
    onRequestClick: (mentor: MentorProfile) => void;
}

export const MentorCard = ({ mentor, onRequestClick }: MentorCardProps) => {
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
        >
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
