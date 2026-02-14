import { Box, Image, Text, Flex, Badge, Button, Icon, Progress } from "@chakra-ui/react";
import { Course, Enrollment } from "@/types/course";
import { LuPlay, LuGraduationCap } from "react-icons/lu";
import Link from "next/link";

interface CourseCardProps {
    course: Course;
    enrollment?: Enrollment;
}

const levelMap = {
    beginner: "Iniciante",
    intermediate: "Intermediário",
    advanced: "Avançado",
};

export function CourseCard({ course, enrollment }: CourseCardProps) {
    const isEnrolled = !!enrollment;
    const progress = enrollment?.progress || 0;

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
        >
            {/* Cover Image */}
            <Box position="relative" h="160px" bg="bg.panel">
                {course.coverImage ? (
                    <Image
                        src={course.coverImage}
                        alt={course.title}
                        objectFit="cover"
                        w="100%"
                        h="100%"
                    />
                ) : (
                    <Flex w="100%" h="100%" align="center" justify="center" bg="linear-gradient(135deg, #3B82F6 0%, #8B5CF6 100%)">
                        <Icon as={LuGraduationCap} boxSize="48px" color="white" opacity={0.5} />
                    </Flex>
                )}
                <Badge
                    position="absolute"
                    top={3}
                    right={3}
                    colorPalette={course.level === "beginner" ? "green" : course.level === "intermediate" ? "blue" : "purple"}
                    textTransform="capitalize"
                >
                    {levelMap[course.level] || course.level}
                </Badge>
            </Box>

            {/* Content */}
            <Box p={5}>
                <Text fontSize="lg" fontWeight="bold" mb={2} lineClamp={2} h="56px" color="fg.default">
                    {course.title}
                </Text>

                <Flex align="center" gap={2} mb={4} opacity={0.7} color="fg.muted">
                    <Icon as={LuGraduationCap} boxSize="16px" />
                    <Text fontSize="sm">{course.owner.displayName}</Text>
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

                {/* Actions */}
                <Link href={isEnrolled ? continueHref : `/learn/${course.id}`} passHref>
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
    );
}
