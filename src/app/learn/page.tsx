"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Spinner, Button, Input } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { LuBookOpen, LuGraduationCap, LuSearch, LuUsers } from "react-icons/lu";
import {
    LEARN_TABS,
    courseBelongsToTab,
    type LearnTab,
} from "@/features/learn/course-tracks";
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

/**
 * One catalogue tab. Extracted when the third tab arrived — three copies of the
 * same twenty lines is how they end up subtly different from each other.
 */
function TabButton({
    label,
    active,
    onClick,
    fullWidthOnMobile = true,
}: {
    label: string;
    active: boolean;
    onClick: () => void;
    /** The track labels are long enough to need their own line on a phone. */
    fullWidthOnMobile?: boolean;
}) {
    return (
        <Button
            variant="ghost"
            size="sm"
            onClick={onClick}
            aria-pressed={active}
            bg={active ? "brand.secondary/10" : "transparent"}
            color={active ? "brand.secondary" : "fg.muted"}
            fontWeight={active ? "bold" : "medium"}
            minH="44px"
            px={4}
            borderRadius="lg"
            whiteSpace="nowrap"
            minW={fullWidthOnMobile ? { base: "100%", md: "fit-content" } : "fit-content"}
            w={fullWidthOnMobile ? { base: "100%", md: "auto" } : "auto"}
            _hover={{ bg: "brand.secondary/3", color: "brand.secondary" }}
        >
            {label}
        </Button>
    );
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
    const [trackTab, setTrackTab] = useState<LearnTab>("empreendedorismo");

    const LEVEL_OPTIONS = useMemo(() => [
        { value: "Iniciante", label: t("learn.beginner") },
        { value: "Intermediário", label: t("learn.intermediate") },
        { value: "Avançado", label: t("learn.advanced") },
    ], [t]);

    const TRACK_LABELS: Record<LearnTab, string> = useMemo(() => ({
        empregabilidade: t("learn.trackEmployability"),
        empreendedorismo: t("learn.trackEntrepreneurship"),
        comunidade: t("learn.trackCommunity"),
    }), [t]);

    const isCommunityTab = trackTab === "comunidade";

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

    const hasActiveFilters = Boolean(searchInput.trim() || categoryFilter || levelFilter);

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

        // The tab scopes browsing, not searching. Someone typing the name of
        // the course they just published must find it wherever it lives —
        // otherwise the empty result reads as "your course is not here", which
        // is the very complaint this screen exists to answer. "Limpar filtros"
        // does not reset the tab, so a scoped search would be a dead end.
        if (!hasActiveFilters) {
            result = result.filter((course) => courseBelongsToTab(course, trackTab));
        }

        return result;
    }, [courses, searchInput, categoryFilter, levelFilter, trackTab, hasActiveFilters]);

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

        // Deliberately NOT filtered by tab: this is the short list of what you
        // are enrolled in. Scoping it by track made the page tell a member
        // enrolled in a crafts course that they had enrolled in nothing.
        return result;
    }, [myCourses, searchInput, categoryFilter, levelFilter]);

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
                                minH="44px"
                                px={3}
                                color="brand.secondary"
                                onClick={() => { setSearchInput(""); setCategoryFilter(""); setLevelFilter(""); }}
                            >
                                {t("learn.clearFilters")}
                            </Button>
                        </Flex>
                    )}
                    {/* The tabs disappear while filtering, so say what is being
                        searched rather than leaving people to guess. */}
                    {hasActiveFilters && (
                        <Text fontSize="xs" color="fg.muted" mt="6px">
                            {t("learn.searchScopeAll")}
                        </Text>
                    )}
                </Box>

                {/* Tabs (only if logged in) */}
                {activeTab === "all" && !hasActiveFilters && (
                <Flex
                    bg="bg.surface"
                    p={1}
                    borderRadius="xl"
                    boxShadow="sm"
                    mb={4}
                    w={{ base: "100%", md: "fit-content" }}
                    maxW="100%"
                    overflowX={{ base: "visible", md: "auto" }}
                    gap={2}
                    justifyContent={{ base: "stretch", md: "center" }}
                    direction={{ base: "column", md: "row" }}
                    mx="auto"
                >
                    {LEARN_TABS.map((tab) => (
                        <TabButton
                            key={tab}
                            label={TRACK_LABELS[tab]}
                            active={trackTab === tab}
                            onClick={() => setTrackTab(tab)}
                        />
                    ))}
                </Flex>
                )}

                {user && (
                    <Flex bg="bg.surface" p={1} borderRadius="xl" boxShadow="sm" mb={6} gap={2} width="fit-content" mx="auto">
                        <TabButton
                            label={t("learn.allCoursesTab")}
                            active={activeTab === "all"}
                            onClick={() => setActiveTab("all")}
                            fullWidthOnMobile={false}
                        />
                        <TabButton
                            label={t("learn.myCoursesTab")}
                            active={activeTab === "my"}
                            onClick={() => setActiveTab("my")}
                            fullWidthOnMobile={false}
                        />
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
                                    <Box mb={4}>
                                        <Flex align="center" gap={2}>
                                            <Icon
                                                as={isCommunityTab ? LuUsers : LuBookOpen}
                                                color="brand.secondary"
                                            />
                                            <Text fontWeight="bold" fontSize="lg" color="fg.default">
                                                {TRACK_LABELS[trackTab]} ({filteredCourses.length})
                                            </Text>
                                        </Flex>
                                        {isCommunityTab && (
                                            <Text fontSize="sm" color="fg.muted" mt={1}>
                                                {t("learn.trackCommunityDesc")}
                                            </Text>
                                        )}
                                    </Box>
                                )}
                                {filteredCourses.length === 0 ? (
                                    <Flex direction="column" align="center" py="60px" px={4} gap="12px" color="fg.muted" textAlign="center">
                                        <Icon
                                            as={isCommunityTab && !hasActiveFilters ? LuUsers : LuBookOpen}
                                            boxSize="48px"
                                            opacity={0.3}
                                        />
                                        {/* An empty Comunidade tab is not a failed
                                            search — say what will fill it. */}
                                        <Text fontWeight="600">
                                            {isCommunityTab && !hasActiveFilters
                                                ? t("learn.noCommunityCoursesTitle")
                                                : t("learn.noCoursesTitle")}
                                        </Text>
                                        <Text fontSize="sm" maxW="420px">
                                            {isCommunityTab && !hasActiveFilters
                                                ? t("learn.noCommunityCoursesDesc")
                                                : t("learn.noCoursesDesc")}
                                        </Text>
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
