"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Spinner, Button, Input } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuBookOpen, LuGraduationCap, LuSearch } from "react-icons/lu";
import { useLearnStore } from "@/features/learn/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect, useState, useMemo } from "react";
import { CourseCard } from "@/features/learn/components/CourseCard";
import { Course, Enrollment, CourseLevel } from "@/types/course";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { COURSE_CATEGORIES } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
};

type LearnTrack = "empregabilidade" | "empreendedorismo";

const TRACK_KEYWORDS: Record<LearnTrack, string[]> = {
    empregabilidade: [
        "empregabilidade",
        "profissionalizacao",
        "profissionalização",
        "carreira",
        "curriculo",
        "curriculo",
        "entrevista",
        "trabalho",
        "profissional",
        "habilidades",
        "formacao",
        "formacao",
        "capacitacao",
        "capacitacao",
    ],
    empreendedorismo: [
        "empreendedorismo",
        "inovacao",
        "inovação",
        "marketing",
        "vendas",
        "gestao",
        "gestão",
        "financas",
        "finanças",
        "negocios",
        "negócios",
        "startup",
        "negocio",
    ],
};

function normalizeText(input: string): string {
    return input
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .toLowerCase();
}

function courseMatchesTrack(course: Course, track: LearnTrack): boolean {
    const source = [
        course.title,
        course.description || "",
        ...(course.categories || []),
        ...(course.tags || []),
    ]
        .join(" ")
        .trim();

    const text = normalizeText(source);
    const keywords = TRACK_KEYWORDS[track];
    return keywords.some((keyword) => text.includes(normalizeText(keyword)));
}

export default function LearnPage() {
    const { user } = useAuthStore();
    const { t } = useLanguage();
    const {
        courses,
        userEnrollments,
        loadingCourses,
        fetchCourses,
        fetchUserEnrollments
    } = useLearnStore();

    const [activeTab, setActiveTab] = useState<"all" | "my">("all");
    const [searchInput, setSearchInput] = useState("");
    const [categoryFilter, setCategoryFilter] = useState("");
    const [levelFilter, setLevelFilter] = useState("");
    const [trackTab, setTrackTab] = useState<LearnTrack>("empreendedorismo");

    const LEVEL_OPTIONS = useMemo(() => [
        { value: "Iniciante", label: t("learn.beginner") },
        { value: "Intermediário", label: t("learn.intermediate") },
        { value: "Avançado", label: t("learn.advanced") },
    ], [t]);

    const TRACK_LABELS: Record<LearnTrack, string> = useMemo(() => ({
        empregabilidade: t("learn.trackEmployability"),
        empreendedorismo: t("learn.trackEntrepreneurship"),
    }), [t]);

    useEffect(() => {
        fetchCourses();
    }, [fetchCourses]);

    useEffect(() => {
        if (user) {
            fetchUserEnrollments(user.uid);
        }
    }, [user, fetchUserEnrollments]);

    const myCourses = useMemo(() => userEnrollments.map(enrollment => {
        const course = courses.find(c => c.id === enrollment.courseId);
        return course ? { course, enrollment } : null;
    }).filter(Boolean) as { course: Course; enrollment: Enrollment }[], [courses, userEnrollments]);

    // Filter logic applied to courses
    const filteredCourses = useMemo(() => {
        let result = courses;

        // Text search (title + description)
        if (searchInput.trim()) {
            const term = searchInput.toLowerCase().trim();
            result = result.filter(c =>
                c.title.toLowerCase().includes(term) ||
                c.description?.toLowerCase().includes(term) ||
                c.owner.displayName.toLowerCase().includes(term)
            );
        }

        // Category filter
        if (categoryFilter) {
            result = result.filter(c =>
                c.categories?.includes(categoryFilter) ||
                c.tags?.includes(categoryFilter)
            );
        }

        // Level filter
        if (levelFilter) {
            result = result.filter(c => c.level === levelFilter as CourseLevel);
        }

        // Track tab filter
        result = result.filter((course) => courseMatchesTrack(course, trackTab));

        return result;
    }, [courses, searchInput, categoryFilter, levelFilter, trackTab]);

    // Same filters applied to "my courses"
    const filteredMyCourses = useMemo(() => {
        let result = myCourses;

        if (searchInput.trim()) {
            const term = searchInput.toLowerCase().trim();
            result = result.filter(({ course }) =>
                course.title.toLowerCase().includes(term) ||
                course.description?.toLowerCase().includes(term) ||
                course.owner.displayName.toLowerCase().includes(term)
            );
        }

        if (categoryFilter) {
            result = result.filter(({ course }) =>
                course.categories?.includes(categoryFilter) ||
                course.tags?.includes(categoryFilter)
            );
        }

        if (levelFilter) {
            result = result.filter(({ course }) => course.level === levelFilter as CourseLevel);
        }

        result = result.filter(({ course }) => courseMatchesTrack(course, trackTab));

        return result;
    }, [myCourses, searchInput, categoryFilter, levelFilter, trackTab]);

    const hasActiveFilters = searchInput.trim() || categoryFilter || levelFilter;

    return (
        <Box pb="100px">
            {/* Header */}
            <Box px={{ base: "20px", md: "32px" }} pt={{ base: "24px", md: "32px" }} bg="brand.secondary" pb="60px" borderRadius={{ base: "0 0 32px 32px", md: "20px" }} mb="-30px">
                <MotionBox {...fadeInUp}>
                    <Text fontSize="2xl" fontWeight="800" color="white">
                        {t("learn.title")}
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.800" mt="2px">
                        {t("learn.subtitle")}
                    </Text>
                </MotionBox>
            </Box>

            <Box px={{ base: "16px", md: "16px" }}>
                {/* Search & Filters Card */}
                <Box
                    bg="bg.surface"
                    borderRadius="20px"
                    p="16px"
                    boxShadow="card"
                    mt="-20px"
                    position="relative"
                    zIndex={2}
                    mb={4}
                >
                    {/* Search Bar */}
                    <Flex
                        bg="bg.panel"
                        borderRadius="12px"
                        px="12px"
                        align="center"
                        gap="8px"
                        mb="12px"
                    >
                        <Icon as={LuSearch} boxSize="18px" color="fg.muted" />
                        <Input
                            value={searchInput}
                            onChange={(e) => setSearchInput(e.target.value)}
                            placeholder={t("learn.searchPlaceholder")}
                            border="none"
                            bg="transparent"
                            py="12px"
                            px="0"
                            size="sm"
                            _focus={{ outline: "none", boxShadow: "none" }}
                        />
                    </Flex>

                    {/* Filter Dropdowns */}
                    <Flex gap="12px" direction={{ base: "column", sm: "row" }}>
                        <Box flex="1">
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder={t("learn.allCategories")}
                                    paddingX={3}
                                    paddingY={1}
                                    borderRadius="lg"
                                    value={categoryFilter}
                                    onChange={(e) => setCategoryFilter(e.target.value)}
                                    items={COURSE_CATEGORIES}
                                />
                            </NativeSelectRoot>
                        </Box>
                        <Box flex="1">
                            <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    placeholder={t("learn.allLevels")}
                                    paddingX={3}
                                    paddingY={1}
                                    borderRadius="lg"
                                    value={levelFilter}
                                    onChange={(e) => setLevelFilter(e.target.value)}
                                    items={LEVEL_OPTIONS}
                                />
                            </NativeSelectRoot>
                        </Box>
                    </Flex>

                    {/* Active filter indicator + clear */}
                    {hasActiveFilters && (
                        <Flex justify="space-between" align="center" mt="10px" pt="10px" borderTop="1px solid" borderColor="border.default">
                            <Text fontSize="xs" color="fg.muted">
                                {activeTab === "all"
                                    ? filteredCourses.length === 1
                                        ? t("learn.coursesFound", { count: filteredCourses.length })
                                        : t("learn.coursesFoundPlural", { count: filteredCourses.length })
                                    : filteredMyCourses.length === 1
                                        ? t("learn.coursesFound", { count: filteredMyCourses.length })
                                        : t("learn.coursesFoundPlural", { count: filteredMyCourses.length })
                                }
                            </Text>
                            <Button
                                variant="ghost"
                                size="xs"
                                color="brand.secondary"
                                onClick={() => { setSearchInput(""); setCategoryFilter(""); setLevelFilter(""); }}
                            >
                                {t("learn.clearFilters")}
                            </Button>
                        </Flex>
                    )}
                </Box>

                {/* Tabs (only if logged in) */}
                <Flex
                    bg="bg.surface"
                    p={1}
                    borderRadius="xl"
                    boxShadow="sm"
                    mb={4}
                    w={{ base: "100%", md: "fit-content" }}
                    maxW="100%"
                    overflowX={{ base: "visible", md: "auto" }}
                    gap={1}
                    justifyContent={{ base: "stretch", md: "center" }}
                    direction={{ base: "column", md: "row" }}
                    mx="auto"
                >
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setTrackTab("empreendedorismo")}
                        bg={trackTab === "empreendedorismo" ? "brand.secondary/10" : "transparent"}
                        color={trackTab === "empreendedorismo" ? "brand.secondary" : "fg.muted"}
                        fontWeight={trackTab === "empreendedorismo" ? "bold" : "medium"}
                        px={4}
                        borderRadius="lg"
                        whiteSpace="nowrap"
                        minW={{ base: "100%", md: "fit-content" }}
                        w={{ base: "100%", md: "auto" }}
                        _hover={{ bg: "brand.secondary/3", color: "brand.secondary" }}
                        mx={{ base: 0, md: 2 }}
                    >
                        {t("learn.trackEntrepreneurship")}
                    </Button>
                    <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setTrackTab("empregabilidade")}
                        bg={trackTab === "empregabilidade" ? "brand.secondary/10" : "transparent"}
                        color={trackTab === "empregabilidade" ? "brand.secondary" : "fg.muted"}
                        fontWeight={trackTab === "empregabilidade" ? "bold" : "medium"}
                        px={4}
                        borderRadius="lg"
                        whiteSpace="nowrap"
                        minW={{ base: "100%", md: "fit-content" }}
                        w={{ base: "100%", md: "auto" }}
                        _hover={{ bg: "brand.secondary/3", color: "brand.secondary" }}
                    >
                        {t("learn.trackEmployability")}
                    </Button>
                </Flex>

                {user && (
                    <Flex bg="bg.surface" p={1} borderRadius="xl" boxShadow="sm" mb={6} width="fit-content" mx="auto">
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("all")}
                            bg={activeTab === "all" ? "brand.secondary/10" : "transparent"}
                            color={activeTab === "all" ? "brand.secondary" : "fg.muted"}
                            fontWeight={activeTab === "all" ? "bold" : "medium"}
                            borderRadius="lg"
                            paddingX={3}
                            paddingY={1}
                            marginRight={3}
                            _hover={{
                                bg: "brand.secondary/3",
                                color: "brand.secondary",
                            }}
                        >
                            {t("learn.allCoursesTab")}
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("my")}
                            bg={activeTab === "my" ? "brand.secondary/10" : "transparent"}
                            color={activeTab === "my" ? "brand.secondary" : "fg.muted"}
                            fontWeight={activeTab === "my" ? "bold" : "medium"}
                            borderRadius="lg"
                            paddingX={3}
                            paddingY={1}
                            _hover={{
                                bg: "brand.secondary/3",
                                color: "brand.secondary",
                            }}
                        >
                            {t("learn.myCoursesTab")}
                        </Button>
                    </Flex>
                )}

                {/* Content */}
                {loadingCourses ? (
                    <Flex justify="center" align="center" direction="column" gap="3" py={20}>
                        <Spinner color="brand.secondary" size="xl" />
                        <Text fontSize="sm" color="fg.muted">{t("learn.loading")}</Text>
                    </Flex>
                ) : (
                    <Box>
                        {activeTab === "all" ? (
                            <Box>
                                {!hasActiveFilters && (
                                    <Flex align="center" gap={2} mb={4}>
                                        <Icon as={LuBookOpen} color="brand.secondary" />
                                        <Text fontWeight="bold" fontSize="lg" color="fg.default">
                                            {TRACK_LABELS[trackTab]} ({filteredCourses.length})
                                        </Text>
                                    </Flex>
                                )}
                                {filteredCourses.length === 0 ? (
                                    <Flex direction="column" align="center" py="60px" gap="12px" color="fg.muted">
                                        <Icon as={LuBookOpen} boxSize="48px" opacity={0.3} />
                                        <Text fontWeight="600">{t("learn.noCoursesTitle")}</Text>
                                        <Text fontSize="sm">{t("learn.noCoursesDesc")}</Text>
                                    </Flex>
                                ) : (
                                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={6}>
                                        {filteredCourses.map((course) => {
                                            const enrollment = userEnrollments.find(e => e.courseId === course.id);
                                            return (
                                                <CourseCard key={course.id} course={course} enrollment={enrollment} />
                                            );
                                        })}
                                    </SimpleGrid>
                                )}
                            </Box>
                        ) : (
                            <Box>
                                {!hasActiveFilters && (
                                    <Flex align="center" gap={2} mb={4}>
                                        <Icon as={LuGraduationCap} color="brand.secondary" />
                                        <Text fontWeight="bold" fontSize="lg" color="fg.default">{t("learn.continueLearning")}</Text>
                                    </Flex>
                                )}
                                {filteredMyCourses.length === 0 ? (
                                    <Box textAlign="center" py={10} bg="bg.surface" borderRadius="xl" border="1px dashed" borderColor="border.default">
                                        <Text color="fg.muted" mb={2}>
                                            {hasActiveFilters
                                                ? t("learn.noMyCoursesFiltered")
                                                : t("learn.noMyCoursesYet")
                                            }
                                        </Text>
                                        {!hasActiveFilters && (
                                            <Button variant="outline" size="sm" paddingX={3} borderRadius="xl" onClick={() => setActiveTab("all")}>
                                                {t("learn.viewAvailableCourses")}
                                            </Button>
                                        )}
                                    </Box>
                                ) : (
                                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={6}>
                                        {filteredMyCourses.map(({ course, enrollment }) => (
                                            <CourseCard key={course.id} course={course} enrollment={enrollment} />
                                        ))}
                                    </SimpleGrid>
                                )}
                            </Box>
                        )}
                    </Box>
                )}
            </Box>
        </Box>
    );
}
