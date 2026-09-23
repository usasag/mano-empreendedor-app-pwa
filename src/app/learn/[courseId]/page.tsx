"use client";

import { Box, Container, Flex, Text, Button, Image, Icon, Badge, Spinner, Accordion } from "@chakra-ui/react";
import { useLearnStore } from "@/features/learn/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { MdPlayCircle, MdCheckCircle, MdLock, MdAccessTime, MdPeople, MdArrowBack } from "react-icons/md";
import { LuExternalLink, LuMessageCircle, LuShoppingCart } from "react-icons/lu";
import Link from "next/link";
import { ReviewsSection } from "@/features/reviews/components";
import { useCartStore, openWhatsApp } from "@/features/cart/store";
import { toaster } from "@/components/ui/toaster";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { formatCurrencyBRL } from "@/lib/i18n/format";
import { FitImage } from "@/components/ui/fit-image";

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
    const { addCourseItem } = useCartStore();
    const { locale } = useLanguage();
    const hasValidCoverImage = Boolean(activeCourse?.coverImage && activeCourse.coverImage.trim().length > 0);

    const enrollment = activeCourse ? userEnrollments.find((e) => e.courseId === activeCourse.id) : undefined;
    const enrollmentStatus = enrollment?.status || null;
    const isEnrolled = enrollmentStatus === "approved";
    const isOwnCourse = Boolean(user?.uid && activeCourse && (
        activeCourse.instructorId === user.uid || activeCourse.owner?.uid === user.uid
    ));
    /**
     * Seeing the content and acting as a student are different rights. The
     * owner needs to open their own lessons to check how the course looks to
     * students — they just must not mark progress or rate their own work.
     */
    const canViewContent = isEnrolled || isOwnCourse;
    const hasModules = (activeCourse?.modules?.length || 0) > 0;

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

    const handleEnroll = async () => {
        if (!user) {
            router.push(`/login?redirect=/learn/${courseId}`);
            return;
        }

        if (isOwnCourse) {
            toaster.error({ title: "Você não pode se matricular no seu próprio curso." });
            return;
        }

        if (!hasModules) {
            toaster.error({ title: "Este curso ainda não está disponível para matrícula." });
            return;
        }

        await enrollUser(user.uid, courseId);

        if (!activeCourse?.isFree) {
            toaster.success({
                title: "Solicitação enviada",
                description: "A matrícula será liberada pelo instrutor após confirmação do pagamento.",
            });
            return;
        }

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

    const handleAddCourseToCart = () => {
        if (!activeCourse || activeCourse.isFree) return;
        addCourseItem(activeCourse);
        toaster.success({
            title: "Curso adicionado ao carrinho",
            description: "Finalize o contato com o provedor via WhatsApp no carrinho.",
        });
    };

    const handleWhatsAppCourse = () => {
        if (!activeCourse || !activeCourse.providerWhatsApp) return;
        const buyerName = user?.displayName || "Interessado";
        const price = formatCurrencyBRL(Number(activeCourse.price || 0), locale);
        const message = `Olá! Sou *${buyerName}* e tenho interesse no curso *${activeCourse.title}* (${price}). Podemos alinhar pagamento e liberação da matrícula?`;
        openWhatsApp(activeCourse.providerWhatsApp, message);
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
                    backgroundImage={hasValidCoverImage ? `url(${activeCourse.coverImage})` : "linear-gradient(135deg, #1F2937 0%, #111827 100%)"}
                    backgroundSize="cover"
                    backgroundPosition="center"
                    filter="blur(20px)"
                />
                <Container maxW="container.lg" position="relative" zIndex={1} px={{ base: 4, md: 6 }}>
                    <Link href="/learn">
                        <Button
                            variant="ghost"
                            color="whiteAlpha.800"
                            _hover={{ bg: "whiteAlpha.200" }}
                            mb={6}
                            px={4}
                            py={2}
                            minH="44px"
                            aria-label="Voltar para cursos"
                        >
                            <Icon as={MdArrowBack} />
                            Voltar para Cursos
                        </Button>
                    </Link>

                    <Flex direction={{ base: "column", md: "row" }} gap={8} align="flex-start">
                        <Box flex="1">
                            <Badge colorPalette="blue" mb={3} textTransform="capitalize" fontSize="sm" px={2} py={1} borderRadius="full">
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

                            <Flex gap={3} wrap="wrap">
                                {canViewContent ? (
                                    <Button
                                        size="lg"
                                        bg="brand.primary"
                                        _hover={{ bg: "brand.primary.dark" }}
                                        onClick={handleContinue}
                                        px={6}
                                        py={3}
                                        minH="44px"
                                    >
                                        {isOwnCourse && !isEnrolled ? "Ver como aluno" : "Continuar Curso"}
                                    </Button>
                                ) : activeCourse.isFree ? (
                                    <Button
                                        size="lg"
                                        bg="brand.primary"
                                        _hover={{ bg: "brand.primary.dark" }}
                                        onClick={handleEnroll}
                                        loading={enrolling}
                                        loadingText="Matriculando..."
                                        px={6}
                                        py={3}
                                        minH="44px"
                                        disabled={isOwnCourse || !hasModules}
                                    >
                                        {isOwnCourse
                                            ? "Esse curso é seu"
                                            : !hasModules
                                                ? "Curso em preparação"
                                                : "Matricular-se (Grátis)"}
                                    </Button>
                                ) : (
                                    <>
                                        <Button
                                            size="lg"
                                            bg="brand.primary"
                                            _hover={{ bg: "brand.primary.dark" }}
                                            onClick={handleAddCourseToCart}
                                            px={6}
                                            py={3}
                                            minH="44px"
                                            disabled={isOwnCourse || !hasModules}
                                        >
                                            <Icon as={LuShoppingCart} /> Adicionar ao carrinho
                                        </Button>
                                        <Button
                                            size="lg"
                                            variant="outline"
                                            borderColor="whiteAlpha.400"
                                            color="white"
                                            _hover={{ bg: "whiteAlpha.200" }}
                                            onClick={handleWhatsAppCourse}
                                            px={6}
                                            py={3}
                                            minH="44px"
                                            disabled={isOwnCourse || !hasModules}
                                        >
                                            <Icon as={LuMessageCircle} /> Contatar via WhatsApp
                                        </Button>
                                    </>
                                )}
                            </Flex>

                            {isOwnCourse && (
                                <Text fontSize="sm" color="yellow.200" mt={3}>
                                    Você é o responsável por este curso — está vendo a versão que os alunos veem.
                                    Marcar aulas como concluídas e avaliar ficam disponíveis apenas para eles.
                                </Text>
                            )}
                            {!hasModules && (
                                <Text fontSize="sm" color="yellow.200" mt={3}>
                                    Este curso ainda não possui módulos publicados e não pode ser adquirido no momento.
                                </Text>
                            )}

                            {!activeCourse.isFree && (
                                <Text fontSize="sm" color="whiteAlpha.800" mt={4}>
                                    Curso pago: matrícula liberada manualmente após confirmação de pagamento pelo instrutor.
                                </Text>
                            )}
                            {enrollmentStatus === "pending_payment" && (
                                <Badge mt={3} colorPalette="yellow" px={2} py={1} borderRadius="full">
                                    Matrícula pendente de confirmação de pagamento
                                </Badge>
                            )}
                        </Box>

                        {/* Course Thumbnail */}
                        <Box
                            w={{ base: "100%", md: "320px" }}
                            borderRadius="xl"
                            overflow="hidden"
                            boxShadow="2xl"
                            border="4px solid rgba(255,255,255,0.1)"
                        >
                            {hasValidCoverImage ? (
                                <FitImage
                                    src={activeCourse.coverImage!}
                                    alt={activeCourse.title}
                                    kind="courseCover"
                                    w="100%"
                                    loading="eager"
                                />
                            ) : (
                                <Flex
                                    w="100%"
                                    h="220px"
                                    bg="linear-gradient(135deg, #3B82F6 0%, #14B8A6 100%)"
                                    align="center"
                                    justify="center"
                                    direction="column"
                                    gap={3}
                                >
                                    <Icon as={MdPlayCircle} boxSize="48px" color="whiteAlpha.800" />
                                    <Text fontSize="sm" color="whiteAlpha.800" fontWeight="600">
                                        {activeCourse.title}
                                    </Text>
                                </Flex>
                            )}
                        </Box>
                    </Flex>
                </Container>
            </Box>

            {/* Syllabus Section */}
            <Container maxW="container.lg" py={12} px={{ base: 4, md: 6 }}>
                <Flex direction={{ base: "column", lg: "row" }} gap={12}>
                    <Box flex="2">
                        <Text fontSize="2xl" fontWeight="bold" mb={6}>Conteúdo do Curso</Text>

                        {activeCourse.modules.length === 0 ? (
                            <Box bg="bg.surface" borderRadius="xl" border="1px solid" borderColor="border.default" p={6}>
                                <Text color="fg.muted">Este curso ainda não possui módulos publicados.</Text>
                            </Box>
                        ) : (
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
                                            const materialCount = lesson.materials?.length || 0;

                                            return (
                                                <Box
                                                    key={lesson.id}
                                                >
                                                    <Flex
                                                        py={3}
                                                        px={6}
                                                        minH="44px"
                                                        borderTop="1px solid"
                                                        borderColor="border.default"
                                                        align="center"
                                                        gap={3}
                                                        cursor={canViewContent ? "pointer" : "default"}
                                                        _hover={canViewContent ? { bg: "bg.panel" } : {}}
                                                        onClick={() => {
                                                            if (canViewContent) {
                                                                router.push(`/learn/${courseId}/lesson/${lesson.id}`);
                                                            }
                                                        }}
                                                    >
                                                        <Icon
                                                            as={isCompleted ? MdCheckCircle : MdPlayCircle}
                                                            color={isCompleted ? "green.500" : canViewContent ? "brand.primary" : "fg.muted"}
                                                        />
                                                        <Box flex="1">
                                                            <Text fontSize="md">{lesson.title}</Text>
                                                            <Flex gap={2} mt={1} wrap="wrap">
                                                                {lesson.videoUrl && (
                                                                    <Badge size="sm" variant="subtle" colorPalette="blue" px={2} py={1} borderRadius="full">Vídeo</Badge>
                                                                )}
                                                                {materialCount > 0 && (
                                                                    <Badge size="sm" variant="subtle" colorPalette="purple" px={2} py={1} borderRadius="full">
                                                                        {materialCount} material(is)
                                                                    </Badge>
                                                                )}
                                                            </Flex>
                                                        </Box>
                                                        <Text fontSize="sm" color="fg.muted">{lesson.duration} min</Text>
                                                        {!canViewContent && (
                                                            <Icon as={MdLock} color="fg.muted" opacity={0.5} />
                                                        )}
                                                    </Flex>

                                                    {materialCount > 0 && (
                                                        <Box px={12} pb={3}>
                                                            <Flex gap={2} wrap="wrap">
                                                                {lesson.materials?.slice(0, 3).map((material, idx) => {
                                                                    const mat = typeof material === "string" ? { id: idx.toString(), title: material, type: "external_link" as const, url: material } : material;
                                                                    return mat.type === "external_link" ? (
                                                                        <Link key={mat.id} href={mat.url || "#"} target="_blank" rel="noopener noreferrer">
                                                                            <Badge colorPalette="cyan" px={2} py={1} borderRadius="full" gap="4px">
                                                                                <Icon as={LuExternalLink} /> {mat.title}
                                                                            </Badge>
                                                                        </Link>
                                                                    ) : (
                                                                        <Badge key={mat.id} colorPalette="gray" px={2} py={1} borderRadius="full">
                                                                            {mat.title}
                                                                        </Badge>
                                                                    );
                                                                })}
                                                            </Flex>
                                                        </Box>
                                                    )}
                                                </Box>
                                            );
                                        })}
                                    </Accordion.ItemContent>
                                </Accordion.Item>
                            ))}
                        </Accordion.Root>
                        )}
                    </Box>

                    <Box flex="1">
                        <Box bg="bg.surface" p={6} borderRadius="xl" border="1px solid" borderColor="border.default" position="sticky" top="20px">
                            <Text fontWeight="bold" mb={4}>Sobre o Instrutor</Text>
                            <Flex align="center" gap={4} mb={4}>
                                <Box w="60px" h="60px" borderRadius="full" overflow="hidden" flexShrink={0}>
                                    {activeCourse.owner.photoURL ? (
                                        <Image src={activeCourse.owner.photoURL} alt={activeCourse.owner.displayName} w="100%" h="100%" objectFit="cover" borderRadius="full" />
                                    ) : (
                                        <Flex w="100%" h="100%" align="center" justify="center" bg="brand.primary" color="white" fontWeight="700" fontSize="xl" borderRadius="full">
                                            {activeCourse.owner.displayName?.charAt(0)?.toUpperCase() || "?"}
                                        </Flex>
                                    )}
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
                                    displayName: user.displayName || "",
                                    email: user.email || "",
                                    photoURL: user.photoURL || "",
                                } : undefined}
                                canReview={!isOwnCourse}
                            />
                        </Box>
                    </Box>
                </Flex>
            </Container>
        </Box>
    );
}
