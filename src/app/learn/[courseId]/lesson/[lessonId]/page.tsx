"use client";

import { Box, Flex, Text, Button, Icon, Spinner } from "@chakra-ui/react";
import { useLearnStore } from "@/features/learn/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { LessonSidebar } from "@/features/learn/components/LessonSidebar";
import { VideoPlayer } from "@/features/learn/components/VideoPlayer";
import { MdCheckCircle, MdArrowForward, MdArrowBack } from "react-icons/md";
import Link from "next/link";
import { Lesson } from "@/types/course";

export default function LessonPage() {
    const params = useParams();
    const courseId = params?.courseId as string;
    const lessonId = params?.lessonId as string;
    const router = useRouter();

    const { user, loading: authLoading } = useAuthStore();
    const {
        activeCourse,
        userEnrollments,
        loadingActiveCourse,
        activeEnrollment,
        fetchCourseDetails,
        fetchUserEnrollments,
        completeLesson
    } = useLearnStore();

    const [currentLesson, setCurrentLesson] = useState<Lesson | null>(null);
    const [nextLessonId, setNextLessonId] = useState<string | null>(null);
    const [prevLessonId, setPrevLessonId] = useState<string | null>(null);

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

    // Find Logic
    useEffect(() => {
        if (activeCourse && lessonId) {
            let foundLesson: Lesson | null = null;
            let allLessons: Lesson[] = [];

            // Flatten lessons for easy navigation
            activeCourse.modules.forEach(m => {
                allLessons.push(...m.lessons);
            });
            allLessons.sort((a, b) => a.order - b.order); // Assuming global order or sequential

            // Actually, sorting by module order then lesson order is safer if only lesson order is local
            // But let's assume flat list for navigation calculation
            allLessons = activeCourse.modules.sort((a, b) => a.order - b.order)
                .flatMap(m => m.lessons.sort((a, b) => a.order - b.order));

            const currentIndex = allLessons.findIndex(l => l.id === lessonId);

            if (currentIndex !== -1) {
                foundLesson = allLessons[currentIndex];
                setCurrentLesson(foundLesson);
                setNextLessonId(allLessons[currentIndex + 1]?.id || null);
                setPrevLessonId(allLessons[currentIndex - 1]?.id || null);
            }
        }
    }, [activeCourse, lessonId]);

    const handleComplete = async () => {
        if (user && courseId && lessonId) {
            await completeLesson(user.uid, courseId, lessonId);
            if (nextLessonId) {
                router.push(`/learn/${courseId}/lesson/${nextLessonId}`);
            } else {
                // Course finished?
                alert("Parabéns! Você concluiu este curso.");
                router.push(`/learn/${courseId}`);
            }
        }
    };

    if (authLoading || loadingActiveCourse || !activeCourse || !currentLesson) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    const enrollment = userEnrollments.find(e => e.courseId === courseId);
    // Simplistic check: block access if not enrolled? 
    // real app would verify enrollment here. 
    // For now we assume they are enrolled if they got here via UI, 
    // or we redirect if enrollment is null.

    return (
        <Flex h="calc(100vh - 64px)" flexDirection={{ base: "column", lg: "row" }} overflow="hidden">
            {/* Sidebar (Desktop: Left, Mobile: Hidden/Drawer?) */}
            {/* For MVP, sidebar is always visible on desktop, maybe bottom on mobile or simple nav */}
            <Box
                w={{ base: "100%", lg: "350px" }}
                h={{ base: "auto", lg: "100%" }}
                borderRight="1px solid"
                borderColor="gray.200"
                overflowY="auto"
                display={{ base: "none", lg: "block" }}
            >
                <LessonSidebar
                    course={activeCourse}
                    enrollment={enrollment}
                    currentLessonId={lessonId}
                />
            </Box>

            {/* Main Content */}
            <Box flex="1" overflowY="auto" p={{ base: 4, md: 8 }}>
                <Box maxW="800px" mx="auto">
                    {/* Video Player */}
                    {currentLesson.videoUrl && (
                        <Box mb={6}>
                            <VideoPlayer
                                url={currentLesson.videoUrl}
                                onEnded={() => { }} // Could auto-complete here
                            />
                        </Box>
                    )}

                    {/* NavigationHeader */}
                    <Flex justify="space-between" align="center" mb={6}>
                        <Box>
                            <Text fontSize="2xl" fontWeight="bold" mb={2}>{currentLesson.title}</Text>
                            {/* Breadcrumb or module name could go here */}
                        </Box>
                        {/* Mobile: Show sidebar toggle? */}
                    </Flex>

                    {/* Action Bar */}
                    <Flex gap={4} mb={8} justify="flex-end">
                        <Button
                            variant="outline"
                            disabled={!prevLessonId}
                            onClick={() => prevLessonId && router.push(`/learn/${courseId}/lesson/${prevLessonId}`)}
                        >
                            <Icon as={MdArrowBack} mr={2} />
                            Anterior
                        </Button>
                        <Button
                            colorPalette="green"
                            bg="brand.primary"
                            _hover={{ bg: "brand.primary.dark" }}
                            onClick={handleComplete}
                        >
                            <Icon as={MdCheckCircle} mr={2} />
                            Concluir e Próxima
                        </Button>
                    </Flex>

                    {/* Description/Materials */}
                    <Box bg="white" p={6} borderRadius="xl" border="1px solid" borderColor="gray.100">
                        <Text fontWeight="bold" fontSize="lg" mb={4}>Sobre esta aula</Text>
                        <Text color="gray.700" whiteSpace="pre-wrap">
                            {currentLesson.description}
                        </Text>
                    </Box>
                </Box>
            </Box>
        </Flex>
    );
}
