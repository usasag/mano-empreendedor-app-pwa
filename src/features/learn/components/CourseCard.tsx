import { Box, Text, Flex, Badge, Button, Icon, Progress } from "@chakra-ui/react";
import Image from "next/image";
import { Course, Enrollment } from "@/types/course";
import { LuPlay, LuGraduationCap, LuStar, LuUsers, LuBookOpen, LuVideo, LuSparkles } from "react-icons/lu";
import Link from "next/link";
import { useMemo } from "react";

interface CourseCardProps {
    course: Course;
    enrollment?: Enrollment;
}

const levelMap = {
    Iniciante: "Iniciante",
    Intermediário: "Intermediário",
    Avançado: "Avançado",
};

function isCourseNew(course: Course): boolean {
    if (!course.createdAt) return false;
    const createdDate = course.createdAt instanceof Date
        ? course.createdAt
        : new Date(course.createdAt as unknown as string);
    if (isNaN(createdDate.getTime())) return false;
    const oneMonthAgo = new Date();
    oneMonthAgo.setMonth(oneMonthAgo.getMonth() - 1);
    return createdDate > oneMonthAgo;
}

export function CourseCard({ course, enrollment }: CourseCardProps) {
    const isEnrolled = !!enrollment;
    const progress = enrollment?.progress || 0;
    const isNew = isCourseNew(course) && (course.rating_count === 0 || !course.rating_count);

    // Build the "continue" link: use first lesson of first module as entry point
    const firstModule = course.modules?.length
        ? [...course.modules].sort((a, b) => a.order - b.order)[0]
        : null;
    const firstLesson = firstModule?.lessons?.length
        ? [...firstModule.lessons].sort((a, b) => a.order - b.order)[0]
        : null;
    const continueHref = firstLesson
        ? `/learn/${course.id}/lesson/${firstLesson.id}`
        : `/learn/${course.id}`;

    // Compute stats
    const stats = useMemo(() => {
        const moduleCount = course.modules?.length || 0;
        const lessonCount = course.modules?.reduce((acc, m) => acc + (m.lessons?.length || 0), 0) || 0;
        return { moduleCount, lessonCount };
    }, [course.modules]);

    return (
        <Box
            bg="bg.surface"
            borderRadius="xl"
            overflow="hidden"
            boxShadow="sm"
            transition="all 0.2s"
            _hover={{ transform: "translateY(-4px)", boxShadow: "md" }}
            border="1px solid"
            borderColor="border.default"
            display="flex"
            flexDirection="column"
        >
            {/* Cover Image */}
            <Box position="relative" h="160px" bg="bg.panel" flexShrink={0} overflow="hidden">
                {course.coverImage ? (
                    <Image
                        src={course.coverImage}
                        alt={course.title}
                        fill
                        sizes="(max-width: 768px) 100vw, 320px"
                        loading="lazy"
                        style={{ objectFit: "cover" }}
                    />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" bg="linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)">
                        <Icon as={LuGraduationCap} boxSize="48px" color="white" opacity={0.5} />
                    </Flex>
                )}
                {isNew && (
                    <Badge
                        position="absolute"
                        top={3}
                        left={3}
                        colorPalette="green"
                        variant="solid"
                        borderRadius="full"
                        paddingY={1.5}
                        paddingX={2}
                        display="flex"
                        alignItems="center"
                        gap="4px"
                    >
                        <Icon as={LuSparkles} boxSize="10px" />
                        Novo
                    </Badge>
                )}
                <Badge
                    position="absolute"
                    top={3}
                    right={3}
                    colorPalette={course.level === "Iniciante" ? "green" : course.level === "Intermediário" ? "blue" : "purple"}
                    textTransform="capitalize"
                    paddingY={1.5}
                    paddingX={2}
                    borderRadius="full"
                >
                    {levelMap[course.level] || course.level}
                </Badge>
            </Box>

            {/* Content */}
            <Box p={5} display="flex" flexDirection="column" flex="1">
                <Text fontSize="lg" fontWeight="bold" mb={1} lineClamp={2} minH="52px" color="fg.default">
                    {course.title}
                </Text>

                {/* Short description */}
                {course.description && (
                    <Text fontSize="xs" color="fg.muted" lineClamp={2} mb={3} lineHeight="1.4">
                        {course.description}
                    </Text>
                )}

                {/* Instructor */}
                <Flex align="center" gap={2} mb={2} color="fg.muted">
                    <Icon as={LuGraduationCap} boxSize="14px" />
                    <Text fontSize="sm">{course.owner.displayName}</Text>
                </Flex>

                {/* Stats row: rating, enrollments, modules, lessons */}
                <Flex gap={3} mb={3} flexWrap="wrap" fontSize="xs" color="fg.muted">
                    <Badge colorPalette={course.isFree ? "green" : "orange"} borderRadius="full" px={2} py={1} fontSize="xs">
                        {course.isFree ? "Grátis" : `Pago · ${new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" }).format(Number(course.price || 0))}`}
                    </Badge>
                    {course.rating_avg > 0 && (
                        <Flex align="center" gap="4px">
                            <Icon as={LuStar} boxSize="13px" color="yellow.500" />
                            <Text fontWeight="600">{course.rating_avg.toFixed(1)}</Text>
                        </Flex>
                    )}
                    {course.enrollmentCount > 0 && (
                        <Flex align="center" gap="4px">
                            <Icon as={LuUsers} boxSize="13px" />
                            <Text>{course.enrollmentCount} aluno{course.enrollmentCount !== 1 ? "s" : ""}</Text>
                        </Flex>
                    )}
                    {stats.moduleCount > 0 && (
                        <Flex align="center" gap="4px">
                            <Icon as={LuBookOpen} boxSize="13px" />
                            <Text>{stats.moduleCount} módulo{stats.moduleCount !== 1 ? "s" : ""}</Text>
                        </Flex>
                    )}
                    {stats.lessonCount > 0 && (
                        <Flex align="center" gap="4px">
                            <Icon as={LuVideo} boxSize="13px" />
                            <Text>{stats.lessonCount} aula{stats.lessonCount !== 1 ? "s" : ""}</Text>
                        </Flex>
                    )}
                </Flex>

                {/* Progress Bar if enrolled */}
                {isEnrolled && (
                    <Box mb={4}>
                        <Flex justify="space-between" fontSize="xs" mb={1} color="fg.muted">
                            <Text>Progresso</Text>
                            <Text fontWeight="bold">{progress}%</Text>
                        </Flex>
                        <Progress.Root value={progress} size="sm" colorPalette={progress === 100 ? "green" : "brand.primary"}>
                            <Progress.Track>
                                <Progress.Range />
                            </Progress.Track>
                        </Progress.Root>
                    </Box>
                )}

                {/* Actions - pushed to bottom */}
                <Box mt="auto">
                    <Link href={isEnrolled ? continueHref : `/learn/${course.id}`}>
                        <Button
                            w="100%"
                            colorPalette={isEnrolled ? "brand.primary" : "gray"}
                            variant={isEnrolled ? "solid" : "outline"}
                        >
                            {isEnrolled ? (
                                <>
                                    <Icon as={LuPlay} mr={2} />
                                    Continuar
                                </>
                            ) : (
                                "Ver Detalhes"
                            )}
                        </Button>
                    </Link>
                </Box>
            </Box>
        </Box>
    );
}
