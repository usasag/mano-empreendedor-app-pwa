"use client";

import { useEffect, useState } from "react";
import {
    Box,
    Container,
    Heading,
    Text,
    SimpleGrid,
    Input,
    Flex,
    HStack,
    Button,
    Spinner,
} from "@chakra-ui/react";
import Link from "next/link";
import { useMentorshipStore } from "@/features/mentorship/store";
import { MentorCard } from "@/features/mentorship/components/MentorCard";
import { BecomeMentorModal } from "@/features/mentorship/components/BecomeMentorModal";
import { RequestMentorshipModal } from "@/features/mentorship/components/RequestMentorshipModal";
import { useAuthStore } from "@/features/auth/store";
import { MentorProfile } from "@/types/mentorship";
import { UDVRegion } from "@/types/user";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { REGIONS } from "@/lib/constants";

export default function MentorshipPage() {
    const { user, profile } = useAuthStore();
    const {
        mentors,
        loadingMentors,
        fetchMentors,
        userMentorProfile,
        fetchUserMentorProfile,
    } = useMentorshipStore();

    const [selectedRegion, setSelectedRegion] = useState<UDVRegion | "">("");
    const [searchTerm, setSearchTerm] = useState("");
    const [selectedMentor, setSelectedMentor] = useState<MentorProfile | null>(null);

    useEffect(() => {
        // Initial fetch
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

    // Client-side filtering for search term (expertise or name)
    const filteredMentors = mentors.filter((mentor) => {
        if (searchTerm === "") return true;
        const lowerTerm = searchTerm.toLowerCase();
        return (
            mentor.displayName.toLowerCase().includes(lowerTerm) ||
            mentor.expertise.some((e) => e.toLowerCase().includes(lowerTerm))
        );
    });

    return (
        <Box py="8" minH="100vh" bg="bg.canvas">
            <Container maxW="container.xl">
                <Flex
                    direction={{ base: "column", md: "row" }}
                    justify="space-between"
                    align={{ base: "start", md: "center" }}
                    mb="8"
                    gap="4"
                >
                    <Box>
                        <Heading size="2xl" mb="2" color="brand.primary">
                            Mentorias
                        </Heading>
                        <Text color="fg.muted">
                            Conecte-se com empreendedores experientes da sua região.
                        </Text>
                    </Box>

                    <HStack gap="4">
                        <Link href="/mentorship/my-requests">
                            <Button variant="outline" colorPalette="blue" padding={3} borderRadius="lg">
                                Minhas Solicitações
                            </Button>
                        </Link>
                        {user && !userMentorProfile && profile && (
                            <BecomeMentorModal
                                userId={user.uid}
                                userDisplayName={profile.displayName}
                                userPhotoURL={profile.photoURL}
                                userRegion={profile.region}
                            />
                        )}
                        {userMentorProfile && (
                            <Button variant="ghost" colorPalette="green" disabled padding={3} borderRadius="lg">
                                Você é um Mentor
                            </Button>
                        )}
                    </HStack>
                </Flex>

                {/* Filters */}
                <Flex
                    direction={{ base: "column", md: "row" }}
                    gap="4"
                    mb="8"
                    bg="bg.surface"
                    p="4"
                    borderRadius="lg"
                    boxShadow="sm"
                >
                    <Box flex="1">
                        <Input
                            placeholder="Buscar por nome ou especialidade..."
                            value={searchTerm}
                            onChange={handleSearchChange}
                            padding={3}
                            borderRadius="lg"
                        />
                    </Box>
                    <Box w={{ base: "full", md: "300px" }}>
                        <NativeSelectRoot>
                            <NativeSelectField
                                placeholder="Todas as Regiões"
                                value={selectedRegion}
                                onChange={handleRegionChange}
                                paddingY={1}
                                paddingX={3}
                                borderRadius="lg"
                                items={REGIONS}
                            />
                        </NativeSelectRoot>
                    </Box>
                </Flex>

                {/* Mentors Grid */}
                {loadingMentors ? (
                    <Flex justify="center" py="20">
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : filteredMentors.length > 0 ? (
                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap="6">
                        {filteredMentors.map((mentor) => (
                            <MentorCard
                                key={mentor.id}
                                mentor={mentor}
                                onRequestClick={(m) => setSelectedMentor(m)}
                            />
                        ))}
                    </SimpleGrid>
                ) : (
                    <Flex
                        direction="column"
                        align="center"
                        justify="center"
                        py="20"
                        color="fg.muted"
                        textAlign="center"
                    >
                        <Text fontSize="lg" fontWeight="medium">
                            Nenhum mentor encontrado.
                        </Text>
                        <Text>
                            Tente mudar os filtros ou volte mais tarde.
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
            </Container>
        </Box>
    );
}
