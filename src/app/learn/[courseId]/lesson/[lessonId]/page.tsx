"use client";

import { Box, Flex, Text, Button, Icon, Spinner, Badge } from "@chakra-ui/react";
import { useLearnStore } from "@/features/learn/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect, useMemo, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { LessonSidebar } from "@/features/learn/components/LessonSidebar";
import { VideoPlayer } from "@/features/learn/components/VideoPlayer";
import { MdCheckCircle, MdArrowBack, MdArrowForward, MdMenu, MdClose, MdPlayCircle } from "react-icons/md";
import { LuExternalLink } from "react-icons/lu";
import { toaster } from "@/components/ui/toaster";
import { ReviewsSection } from "@/features/reviews/components";

export default function LessonPage() {
    const params = useParams();
    const courseId = params?.courseId as string;
    const lessonId = params?.lessonId as string;
    const router = useRouter();
    const [showMobileSidebar, setShowMobileSidebar] = useState(false);

    const { user, loading: authLoading } = useAuthStore();
    const {
        activeCourse,
        userEnrollments,
        loadingActiveCourse,
        fetchCourseDetails,
        fetchUserEnrollments,
        completeLesson
    } = useLearnStore();

    // Initial Data Fetch
    useEffect(() => {
        if (!authLoading && !user) {
            router.push(`/login?redirect=/learn/${courseId}/lesson/${lessonId}`);
        } else if (user && courseId) {
            if (!activeCourse || activeCourse.id !== courseId) {
                fetchCourseDetails(courseId);
            }
            fetchUserEnrollments(user.uid);
        }
    }, [user, authLoading, courseId, activeCourse, fetchCourseDetails, fetchUserEnrollments, router, lessonId]);

    // Enrollment check: redirect if not enrolled
    const enrollment = useMemo(() => {
        return userEnrollments.find(e => e.courseId === courseId);
    }, [userEnrollments, courseId]);

    /**
     * The person who built the course may open its lessons to see exactly what
     * students see. They are not enrolled, so the student actions below stay
     * closed to them — the point is inspection, not participation.
     */
    const isOwnCourse = Boolean(user?.uid && activeCourse && (
        activeCourse.instructorId === user.uid || activeCourse.owner?.uid === user.uid
    ));

    useEffect(() => {
        if (authLoading || !user || loadingActiveCourse || !activeCourse) return;
        if (isOwnCourse) return;

        const timer = setTimeout(() => {
            if (!enrollment) {
                toaster.error({ title: "Você precisa se matricular neste curso primeiro." });
                router.push(`/learn/${courseId}`);
                return;
            }
            if (enrollment.status !== "approved") {
                toaster.error({ title: "Sua matrícula ainda não foi liberada pelo instrutor." });
                router.push(`/learn/${courseId}`);
            }
        }, 1200);

        return () => clearTimeout(timer);
    }, [authLoading, user, enrollment, loadingActiveCourse, activeCourse, courseId, router, isOwnCourse]);

    // Find Logic
    const allLessons = useMemo(() => {
        if (!activeCourse) return [];
        return activeCourse.modules.sort((a, b) => a.order - b.order)
            .flatMap(m => m.lessons.sort((a, b) => a.order - b.order));
    }, [activeCourse]);

    const currentIndex = allLessons.findIndex(l => l.id === lessonId);
    const currentLesson = currentIndex !== -1 ? allLessons[currentIndex] : null;
    const nextLessonId = currentIndex !== -1 ? allLessons[currentIndex + 1]?.id : null;
    const prevLessonId = currentIndex !== -1 ? allLessons[currentIndex - 1]?.id : null;

    // Find which module the current lesson belongs to
    const currentModule = useMemo(() => {
        if (!activeCourse || !currentLesson) return null;
        return activeCourse.modules.find(m => m.lessons.some(l => l.id === lessonId));
    }, [activeCourse, currentLesson, lessonId]);

    const isLessonCompleted = enrollment?.completed_lessons?.includes(lessonId);
    const enrollmentApproved = enrollment?.status === "approved";

    const handleComplete = async () => {
        // The owner walks through their own course without recording progress
        // against it; only the navigation part applies to them.
        if (isOwnCourse) {
            if (nextLessonId) {
                router.push(`/learn/${courseId}/lesson/${nextLessonId}`);
            } else {
                router.push(`/learn/${courseId}`);
            }
            return;
        }
        if (user && courseId && lessonId) {
            await completeLesson(user.uid, courseId, lessonId);
            if (nextLessonId) {
                router.push(`/learn/${courseId}/lesson/${nextLessonId}`);
            } else {
                toaster.success({ title: "Parabéns! Você concluiu este curso." });
                router.push(`/learn/${courseId}`);
            }
        }
    };

    const handleVideoEnd = async () => {
        // Auto-mark lesson as complete when video ends
        if (user && courseId && lessonId && !isLessonCompleted && enrollmentApproved && !isOwnCourse) {
            await completeLesson(user.uid, courseId, lessonId);
            toaster.success({ title: "Aula concluída!" });
        }
    };

    if (authLoading || loadingActiveCourse || !activeCourse || !currentLesson) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    return (
        <Flex h="calc(100vh - 64px)" flexDirection={{ base: "column", lg: "row" }} overflow="hidden">
            {/* Sidebar - Desktop */}
            <Box
                w={{ base: "100%", lg: "350px" }}
                h={{ base: "auto", lg: "100%" }}
                borderRight="1px solid"
                borderColor="border.default"
                overflowY="auto"
                display={{ base: "none", lg: "block" }}
            >
                <LessonSidebar
                    course={activeCourse}
                    enrollment={enrollment}
                    currentLessonId={lessonId}
                />
            </Box>

            {/* Mobile Sidebar Overlay */}
            {showMobileSidebar && (
                <Box
                    display={{ base: "block", lg: "none" }}
                    position="fixed"
                    top={0}
                    left={0}
                    right={0}
                    bottom={0}
                    zIndex={50}
                >
                    <Box
                        position="absolute"
                        top={0}
                        left={0}
                        right={0}
                        bottom={0}
                        bg="blackAlpha.600"
                        onClick={() => setShowMobileSidebar(false)}
                    />
                    <Box
                        position="absolute"
                        top={0}
                        left={0}
                        bottom={0}
                        w="85%"
                        maxW="350px"
                        bg="bg.surface"
                        overflowY="auto"
                        boxShadow="2xl"
                    >
                        <Flex p={4} justify="space-between" align="center" borderBottom="1px solid" borderColor="border.default">
                            <Text fontWeight="bold" fontSize="sm">Conteúdo do Curso</Text>
                            <Button size="sm" variant="ghost" minW="44px" minH="44px" aria-label="Fechar" onClick={() => setShowMobileSidebar(false)}>
                                <Icon as={MdClose} />
                            </Button>
                        </Flex>
                        <LessonSidebar
                            course={activeCourse}
                            enrollment={enrollment}
                            currentLessonId={lessonId}
                        />
                    </Box>
                </Box>
            )}

            {/* Main Content */}
            <Box flex="1" overflowY="auto" p={{ base: 4, md: 8 }}>
                <Box maxW="800px" mx="auto">
                    {/* Mobile header with sidebar toggle */}
                    <Flex
                        display={{ base: "flex", lg: "none" }}
                        align="center"
                        justify="space-between"
                        mb={4}
                    >
                        <Button
                            size="sm"
                            variant="outline"
                            onClick={() => setShowMobileSidebar(true)}
                        >
                            <Icon as={MdMenu} />
                            Conteúdo
                        </Button>
                        <Flex align="center" gap={2}>
                            <Text fontSize="xs" color="fg.muted">
                                {currentIndex + 1} / {allLessons.length}
                            </Text>
                            {isLessonCompleted && (
                                <Badge colorPalette="green" fontSize="2xs">Concluída</Badge>
                            )}
                        </Flex>
                    </Flex>

                    {/* Module breadcrumb */}
                    {currentModule && (
                        <Text fontSize="sm" color="fg.muted" mb={2}>
                            {currentModule.title}
                        </Text>
                    )}

                    {/* Video Player */}
                    {currentLesson.videoUrl ? (
                        <Box mb={6}>
                            <VideoPlayer
                                url={currentLesson.videoUrl}
                                onEnded={handleVideoEnd}
                            />
                        </Box>
                    ) : (
                        <Box mb={6} p={6} border="1px solid" borderColor="border.default" borderRadius="xl" bg="bg.surface">
                            <Flex align="center" gap={2}>
                                <Icon as={MdPlayCircle} color="fg.muted" />
                                <Text color="fg.muted">Esta aula ainda não possui vídeo publicado.</Text>
                            </Flex>
                        </Box>
                    )}

                    {/* Navigation Header */}
                    <Flex justify="space-between" align="center" mb={6}>
                        <Box flex="1">
                            <Flex align="center" gap={2} mb={1}>
                                <Text fontSize="2xl" fontWeight="bold">{currentLesson.title}</Text>
                                {isLessonCompleted && (
                                    <Icon as={MdCheckCircle} color="green.500" boxSize="24px" />
                                )}
                            </Flex>
                            {currentLesson.duration && (
                                <Text fontSize="sm" color="fg.muted">{currentLesson.duration} min</Text>
                            )}
                        </Box>
                    </Flex>

                    {/* Action Bar */}
                    <Flex gap={4} mb={8} justify="space-between" flexWrap="wrap">
                        <Button
                            variant="outline"
                            disabled={!prevLessonId}
                            onClick={() => prevLessonId && router.push(`/learn/${courseId}/lesson/${prevLessonId}`)}
                            px={4}
                        >
                            <Icon as={MdArrowBack} />
                            Anterior
                        </Button>

                        <Flex gap={2}>
                            {!isLessonCompleted && !isOwnCourse && (
                                <Button
                                    variant="outline"
                                    colorPalette="green"
                                    onClick={async () => {
                                        if (user && courseId && lessonId) {
                                            await completeLesson(user.uid, courseId, lessonId);
                                            toaster.success({ title: "Aula marcada como concluída!" });
                                        }
                                    }}
                                    px={4}
                                >
                                    <Icon as={MdCheckCircle} />
                                    Concluir
                                </Button>
                            )}

                            <Button
                                bg="brand.primary"
                                color="white"
                                _hover={{ bg: "brand.primary.dark" }}
                                onClick={handleComplete}
                            disabled={!nextLessonId && isLessonCompleted}
                            px={4}
                        >
                                {nextLessonId ? (
                                    <>
                                        Próxima
                                        <Icon as={MdArrowForward} />
                                    </>
                                ) : (
                                    <>
                                        <Icon as={MdCheckCircle} />
                                        Finalizar Curso
                                    </>
                                )}
                            </Button>
                        </Flex>
                    </Flex>

                    {/* Description/Materials */}
                    {currentLesson.description && (
                        <Box bg="bg.surface" p={6} borderRadius="xl" border="1px solid" borderColor="border.default" mb={6}>
                            <Text fontWeight="bold" fontSize="lg" mb={4}>Sobre esta aula</Text>
                            <Text color="fg.default" whiteSpace="pre-wrap">
                                {currentLesson.description}
                            </Text>
                        </Box>
                    )}

                    {currentLesson.materials && currentLesson.materials.length > 0 && (
                        <Box bg="bg.surface" p={6} borderRadius="xl" border="1px solid" borderColor="border.default" mb={6}>
                            <Text fontWeight="bold" fontSize="lg" mb={4}>Materiais da Aula</Text>
                            <Flex direction="column" gap={3}>
                                {currentLesson.materials.map((material, idx) => {
                                    const mat = typeof material === "string" ? { id: idx.toString(), title: material, type: "external_link" as const, url: material } : material;
                                    return (
                                        <Box key={mat.id} p={3} border="1px solid" borderColor="border.default" borderRadius="lg">
                                            <Text fontWeight="600" mb={1}>{mat.title}</Text>
                                            {mat.type === "markdown" ? (
                                                <Text fontSize="sm" color="fg.default" whiteSpace="pre-wrap">{mat.markdown || ""}</Text>
                                            ) : (
                                                <a href={mat.url || "#"} target="_blank" rel="noopener noreferrer">
                                                    <Button
                                                        size="sm"
                                                        variant="outline"
                                                        px={4}
                                                        borderRadius="xl"
                                                    >
                                                        <Icon as={LuExternalLink} /> Abrir material externo
                                                    </Button>
                                                </a>
                                            )}
                                        </Box>
                                    );
                                })}
                            </Flex>
                        </Box>
                    )}

                    {/* Progress bar */}
                    {enrollment && (
                        <Box bg="bg.surface" p={4} borderRadius="xl" border="1px solid" borderColor="border.default">
                            <Flex align="center" justify="space-between" mb={2}>
                                <Text fontSize="sm" fontWeight="600" color="fg.default">
                                    Progresso do Curso
                                </Text>
                                <Text fontSize="sm" color="fg.muted">
                                    {enrollment.progress || 0}%
                                </Text>
                            </Flex>
                            <Box
                                w="100%"
                                h="8px"
                                bg="bg.panel"
                                borderRadius="full"
                                overflow="hidden"
                            >
                                <Box
                                    h="100%"
                                    w={`${enrollment.progress || 0}%`}
                                    bg="brand.primary"
                                    borderRadius="full"
                                    transition="width 0.3s ease"
                                />
                            </Box>
                            <Text fontSize="xs" color="fg.muted" mt={1}>
                                {enrollment.completed_lessons?.length || 0} de {allLessons.length} aulas concluídas
                            </Text>
                        </Box>
                    )}

                    {/* Reviews Section */}
                    <Box mt="20px">
                        <ReviewsSection
                            targetId={currentLesson.id}
                            targetType="lesson"
                            currentUserId={user?.uid}
                            currentUser={user ? {
                                uid: user.uid,
                                displayName: user.displayName || "",
                                email: user.email || "",
                                photoURL: user.photoURL || "",
                            } : undefined}
                            canReview={!isOwnCourse}
                            parentDocId={courseId}
                        />
                    </Box>
                </Box>
            </Box>
        </Flex>
    );
}
