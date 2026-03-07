"use client";

import { Box, Container, Flex, Text, Button, Image, Icon, Badge, Spinner, Accordion } from "@chakra-ui/react";
import { useLearnStore } from "@/features/learn/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { MdPlayCircle, MdCheckCircle, MdLock, MdAccessTime, MdPeople, MdArrowBack } from "react-icons/md";
import Link from "next/link";
import { ReviewsSection } from "@/features/reviews/components";

export default function CourseDetailsPage() {
    const params = useParams();
    const courseId = params?.courseId as string;
    const router = useRouter();

    const { user } = useAuthStore();
    const {
        activeCourse,
        userEnrollments,
        loadingActiveCourse,
        enrolling,
        fetchCourseDetails,
        fetchUserEnrollments,
        enrollUser
    } = useLearnStore();

    const [isEnrolled, setIsEnrolled] = useState(false);

    useEffect(() => {
        if (courseId) {
            fetchCourseDetails(courseId);
        }
    }, [courseId, fetchCourseDetails]);

    useEffect(() => {
        if (user) {
            fetchUserEnrollments(user.uid);
        }
    }, [user, fetchUserEnrollments]);

    useEffect(() => {
        if (activeCourse && userEnrollments.length > 0) {
            const enrollment = userEnrollments.find(e => e.courseId === activeCourse.id);
            setIsEnrolled(!!enrollment);
        }
    }, [activeCourse, userEnrollments]);

    const handleEnroll = async () => {
        if (!user) {
            router.push(`/login?redirect=/learn/${courseId}`);
            return;
        }

        await enrollUser(user.uid, courseId);

        // Navigate to the actual first lesson instead of literal "first"
        const firstLesson = activeCourse?.modules
            ?.sort((a, b) => a.order - b.order)[0]
            ?.lessons?.sort((a, b) => a.order - b.order)[0];

        if (firstLesson) {
            router.push(`/learn/${courseId}/lesson/${firstLesson.id}`);
        } else {
            router.push(`/learn/${courseId}`);
        }
    };

    const handleContinue = () => {
        // If enrolled, find the first incomplete lesson or the first lesson
        const enrollment = userEnrollments.find(e => e.courseId === courseId);
        const allLessons = activeCourse?.modules
            ?.sort((a, b) => a.order - b.order)
            .flatMap(m => m.lessons.sort((a, b) => a.order - b.order)) || [];

        // Find the first lesson not yet completed
        const nextLesson = allLessons.find(
            l => !enrollment?.completed_lessons?.includes(l.id)
        ) || allLessons[0];

        if (nextLesson) {
            router.push(`/learn/${courseId}/lesson/${nextLesson.id}`);
        }
    };

    if (loadingActiveCourse || !activeCourse) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    return (
        <Box pb="100px">
            {/* Hero Section */}
            <Box bg="gray.900" color="white" pt={8} pb={16} position="relative" overflow="hidden">
                <Box
                    position="absolute"
                    top={0}
                    left={0}
                    right={0}
                    bottom={0}
                    opacity={0.3}
                    backgroundImage={`url(${activeCourse.coverImage || "/images/course-placeholder.jpg"})`}
                    backgroundSize="cover"
                    backgroundPosition="center"
                    filter="blur(20px)"
                />
                <Container maxW="container.lg" position="relative" zIndex={1}>
                    <Link href="/learn">
                        <Button
                            variant="ghost"
                            color="whiteAlpha.800"
                            _hover={{ bg: "whiteAlpha.200" }}
                            mb={6}
                            px={4}
                            py={2}
                            minH="44px"
                        >
                            <Icon as={MdArrowBack} mr={2} />
                            Voltar para Cursos
                        </Button>
                    </Link>

                    <Flex direction={{ base: "column", md: "row" }} gap={8} align="flex-start">
                        <Box flex="1">
                            <Badge colorPalette="blue" mb={3} textTransform="capitalize" fontSize="sm">
                                {activeCourse.level}
                            </Badge>
                            <Text fontSize={{ base: "3xl", md: "4xl" }} fontWeight="800" lineHeight="1.2" mb={4}>
                                {activeCourse.title}
                            </Text>
                            <Text fontSize="lg" opacity={0.9} mb={6} maxW="600px">
                                {activeCourse.description}
                            </Text>

                            <Flex gap={6} flexWrap="wrap" mb={8}>
                                <Flex align="center" gap={2}>
                                    <Icon as={MdPeople} color="brand.secondary" />
                                    <Text>{activeCourse.enrollmentCount} alunos</Text>
                                </Flex>
                                <Flex align="center" gap={2}>
                                    <Icon as={MdAccessTime} color="brand.secondary" />
                                    <Text>{activeCourse.modules.reduce((acc, m) => acc + m.lessons.length, 0)} aulas</Text>
                                </Flex>
                                <Flex align="center" gap={2}>
                                    <Icon as={MdCheckCircle} color="brand.secondary" />
                                    <Text>Certificado ao concluir</Text>
                                </Flex>
                            </Flex>

                            <Button
                                size="lg"
                                bg="brand.primary"
                                _hover={{ bg: "brand.primary.dark" }}
                                onClick={isEnrolled ? handleContinue : handleEnroll}
                                loading={enrolling}
                                loadingText="Matriculando..."
                                px={8}
                                py={3}
                                minH="44px"
                            >
                                {isEnrolled ? "Continuar Curso" : "Matricule-se Agora (Grátis)"}
                            </Button>
                        </Box>

                        {/* Course Thumbnail */}
                        <Box
                            w={{ base: "100%", md: "320px" }}
                            borderRadius="xl"
                            overflow="hidden"
                            boxShadow="2xl"
                            border="4px solid rgba(255,255,255,0.1)"
                        >
                            <Image
                                src={activeCourse.coverImage || "/images/course-placeholder.jpg"}
                                alt={activeCourse.title}
                                w="100%"
                                h="auto"
                            />
                        </Box>
                    </Flex>
                </Container>
            </Box>

            {/* Syllabus Section */}
            <Container maxW="container.lg" py={12}>
                <Flex direction={{ base: "column", lg: "row" }} gap={12}>
                    <Box flex="2">
                        <Text fontSize="2xl" fontWeight="bold" mb={6}>Conteúdo do Curso</Text>

                        <Accordion.Root multiple defaultValue={activeCourse.modules.map(m => m.id)}>
                            {activeCourse.modules.sort((a, b) => a.order - b.order).map((module) => (
                                <Accordion.Item key={module.id} value={module.id} bg="bg.surface" mb={4} borderRadius="lg" border="1px solid" borderColor="border.default" overflow="hidden">
                                    <Accordion.ItemTrigger _expanded={{ bg: "bg.panel" }} py={4} px={6} minH="44px">
                                        <Box flex="1" textAlign="left">
                                            <Text fontWeight="bold" fontSize="lg">{module.title}</Text>
                                            <Text fontSize="sm" color="fg.muted">{module.lessons.length} aulas</Text>
                                        </Box>
                                    </Accordion.ItemTrigger>
                                    <Accordion.ItemContent pb={0}>
                                        {module.lessons.sort((a, b) => a.order - b.order).map((lesson) => {
                                            const enrollment = userEnrollments.find(e => e.courseId === activeCourse.id);
                                            const isCompleted = enrollment?.completed_lessons?.includes(lesson.id);

                                            return (
                                                <Flex
                                                    key={lesson.id}
                                                    py={3}
                                                    px={6}
                                                    minH="44px"
                                                    borderTop="1px solid"
                                                    borderColor="border.default"
                                                    align="center"
                                                    gap={3}
                                                    cursor={isEnrolled ? "pointer" : "default"}
                                                    _hover={isEnrolled ? { bg: "bg.panel" } : {}}
                                                    onClick={() => {
                                                        if (isEnrolled) {
                                                            router.push(`/learn/${courseId}/lesson/${lesson.id}`);
                                                        }
                                                    }}
                                                >
                                                    <Icon
                                                        as={isCompleted ? MdCheckCircle : MdPlayCircle}
                                                        color={isCompleted ? "green.500" : isEnrolled ? "brand.primary" : "fg.muted"}
                                                    />
                                                    <Text flex="1" fontSize="md">{lesson.title}</Text>
                                                    <Text fontSize="sm" color="fg.muted">{lesson.duration} min</Text>
                                                    {!isEnrolled && (
                                                        <Icon as={MdLock} color="fg.muted" opacity={0.5} />
                                                    )}
                                                </Flex>
                                            );
                                        })}
                                    </Accordion.ItemContent>
                                </Accordion.Item>
                            ))}
                        </Accordion.Root>
                    </Box>

                    <Box flex="1">
                        <Box bg="bg.surface" p={6} borderRadius="xl" border="1px solid" borderColor="border.default" position="sticky" top="20px">
                            <Text fontWeight="bold" mb={4}>Sobre o Instrutor</Text>
                            <Flex align="center" gap={4} mb={4}>
                                <Box w="60px" h="60px" borderRadius="full" bg="bg.panel" overflow="hidden">
                                    {/* Placeholder avatar */}
                                    <Icon as={MdPeople} w="100%" h="100%" color="fg.muted" p={2} />
                                </Box>
                                <Box>
                                    <Text fontWeight="bold">{activeCourse.owner.displayName}</Text>
                                    <Text fontSize="sm" color="fg.muted">Especialista em Empreendedorismo</Text>
                                </Box>
                            </Flex>
                            <Text fontSize="sm" color="fg.muted">
                                Este curso foi desenvolvido por especialistas da União do Vegetal para apoiar o empreendedorismo na irmandade.
                            </Text>
                        </Box>

                        {/* Reviews Section */}
                        <Box mt="16px">
                            <ReviewsSection
                                targetId={activeCourse.id}
                                targetType="course"
                                currentUserId={user?.uid}
                                currentUser={user ? {
                                    uid: user.uid,
                                    displayName: activeCourse.owner.displayName,
                                    email: user.email || "",
                                } : undefined}
                            />
                        </Box>
                    </Box>
                </Flex>
            </Container>
        </Box>
    );
}
