"use client";

import { useEffect, useState } from "react";
import {
    Box,
    Text,
    SimpleGrid,
    Input,
    Flex,
    HStack,
    Button,
    Spinner,
    Icon,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import Link from "next/link";
import { LuUsers, LuSearch } from "react-icons/lu";
import { useMentorshipStore } from "@/features/mentorship/store";
import { MentorCard } from "@/features/mentorship/components/MentorCard";
import { BecomeMentorModal } from "@/features/mentorship/components/BecomeMentorModal";
import { RequestMentorshipModal } from "@/features/mentorship/components/RequestMentorshipModal";
import { useAuthStore } from "@/features/auth/store";
import { MentorProfile } from "@/types/mentorship";
import { UDVRegion } from "@/types/user";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { REGIONS } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { useReducedMotion } from "@/hooks/useReducedMotion";

const MotionBox = motion.create(Box);

export default function MentorshipPage() {
    const { user, profile } = useAuthStore();
    const { t } = useLanguage();
    const prefersReduced = useReducedMotion();
    const {
        mentors,
        loadingMentors,
        errorMentors,
        fetchMentors,
        userMentorProfile,
        fetchUserMentorProfile,
    } = useMentorshipStore();

    const [selectedRegion, setSelectedRegion] = useState<UDVRegion | "">("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedMentor, setSelectedMentor] = useState<MentorProfile | null>(null);

    useEffect(() => {
        fetchMentors();
    }, [fetchMentors]);

    useEffect(() => {
        if (user) {
            fetchUserMentorProfile(user.uid);
        }
    }, [user, fetchUserMentorProfile]);

    const handleRegionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
        const region = e.target.value as UDVRegion;
        setSelectedRegion(region);
        fetchMentors(region || undefined);
    };

    const handleSearchChange = (e: React.ChangeEvent<HTMLInputElement>) => {
        setSearchTerm(e.target.value);
    };

    const filteredMentors = mentors.filter((mentor) => {
        if (searchTerm === "") return true;
        const lowerTerm = searchTerm.toLowerCase();
        return (
            mentor.displayName.toLowerCase().includes(lowerTerm) ||
            mentor.expertise.some((e) => e.toLowerCase().includes(lowerTerm))
        );
    });

    return (
        <Box minH="100dvh" bg="bg.canvas" pb="80px">
            {/* Header */}
            <MotionBox
                {...(prefersReduced ? {} : { initial: { opacity: 0, y: -20 }, animate: { opacity: 1, y: 0 } })}
                transition={prefersReduced ? { duration: 0 } : undefined}
                bg="brand.secondary"
                px={{ base: "20px", md: "32px" }}
                pt={{ base: "48px", md: "32px" }}
                pb="60px"
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Flex
                    direction={{ base: "column", md: "row" }}
                    justify="space-between"
                    align={{ base: "start", md: "center" }}
                    gap="16px"
                >
                    <Box>
                        <Text fontSize="2xl" fontWeight="800" color="white">
                            {t("mentorship.title")}
                        </Text>
                        <Text fontSize="sm" color="whiteAlpha.800" mt="4px">
                            {t("mentorship.subtitle")}
                        </Text>
                    </Box>

                    <HStack gap="12px" flexWrap="wrap">
                        <Link href="/mentorship/my-requests">
                            <Button
                                variant="outline"
                                bg="whiteAlpha.200"
                                color="white"
                                p={3}
                                borderColor="whiteAlpha.300"
                                size="sm"
                                borderRadius="12px"
                                _hover={{ bg: "whiteAlpha.300" }}
                            >
                                {t("mentorship.myRequests")}
                            </Button>
                        </Link>
                        {user && !userMentorProfile && profile && (
                            <BecomeMentorModal
                                userId={user.uid}
                                userDisplayName={profile.displayName}
                                userPhotoURL={profile.photoURL || user.photoURL || undefined}
                                userRegion={profile.region}
                            />
                        )}
                        {userMentorProfile && (
                            <Button
                                variant="solid"
                                bg="whiteAlpha.300"
                                color="white"
                                size="sm"
                                borderRadius="12px"
                                cursor="default"
                                _hover={{ bg: "whiteAlpha.300" }}
                                p={3}
                            >
                                <Icon as={LuUsers} mr="6px" />
                                {t("mentorship.youAreMentor")}
                            </Button>
                        )}
                    </HStack>
                </Flex>
            </MotionBox>

            <Box px={{ base: "16px", md: "32px" }} mt="-30px">
                {/* Filters */}
                <Box
                    bg="bg.surface"
                    borderRadius="20px"
                    p="16px"
                    boxShadow="card"
                    position="relative"
                    zIndex={2}
                    mb="24px"
                >
                    <Flex
                        direction={{ base: "column", md: "row" }}
                        gap="12px"
                    >
                        <Flex
                            flex="1"
                            bg="bg.panel"
                            borderRadius="12px"
                            px="12px"
                            align="center"
                            gap="8px"
                        >
                            <Icon as={LuSearch} boxSize="18px" color="fg.muted" />
                            <Input
                                placeholder={t("mentorship.searchPlaceholder")}
                                value={searchTerm}
                                onChange={handleSearchChange}
                                border="none"
                                bg="transparent"
                                py="12px"
                                px="0"
                                _focus={{ outline: "none", boxShadow: "none" }}
                            />
                        </Flex>
                        <Box w={{ base: "full", md: "200px" }}>
                            <NativeSelectRoot>
                                <NativeSelectField
                                    placeholder={t("mentorship.allRegions")}
                                    px={3}
                                    value={selectedRegion}
                                    onChange={handleRegionChange}
                                    borderRadius="12px"
                                    bg="bg.panel"
                                    items={REGIONS}
                                />
                            </NativeSelectRoot>
                        </Box>
                    </Flex>
                </Box>

                {/* Mentors Grid */}
                {loadingMentors ? (
                    <Flex justify="center" py="40px">
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : errorMentors ? (
                    <Flex
                        direction="column"
                        align="center"
                        justify="center"
                        py="40px"
                        color="fg.muted"
                        textAlign="center"
                    >
                        <Icon as={LuUsers} boxSize="48px" mb="12px" />
                        <Text fontSize="lg" fontWeight="600">
                            {t("common.loadError")}
                        </Text>
                        <Button
                            mt="16px"
                            colorPalette="blue"
                            onClick={() => fetchMentors(selectedRegion || undefined)}
                        >
                            {t("common.retry")}
                        </Button>
                    </Flex>
                ) : filteredMentors.length > 0 ? (
                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="16px">
                        {filteredMentors.map((mentor) => (
                            <MentorCard
                                key={mentor.id}
                                mentor={mentor}
                                currentUserId={user?.uid}
                                onRequestClick={(m) => setSelectedMentor(m)}
                            />
                        ))}
                    </SimpleGrid>
                ) : (
                    <Flex
                        direction="column"
                        align="center"
                        justify="center"
                        py="40px"
                        color="fg.muted"
                        textAlign="center"
                    >
                        <Icon as={LuUsers} boxSize="48px" mb="12px" />
                        <Text fontSize="lg" fontWeight="600">
                            {t("mentorship.noMentorsFound")}
                        </Text>
                        <Text fontSize="sm" mt="4px">
                            {t("mentorship.noMentorsDesc")}
                        </Text>
                    </Flex>
                )}

                {/* Request Modal */}
                {selectedMentor && user && profile && (
                    <RequestMentorshipModal
                        mentor={selectedMentor}
                        menteeId={user.uid}
                        menteeName={profile.displayName}
                        isOpen={!!selectedMentor}
                        onClose={() => setSelectedMentor(null)}
                    />
                )}
            </Box>
        </Box>
    );
}
