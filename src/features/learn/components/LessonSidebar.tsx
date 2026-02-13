import { Box, Flex, Text, Accordion, Icon, Badge } from "@chakra-ui/react";
import { Course, Lesson, Enrollment } from "@/types/course";
import { MdCheckCircle, MdLock, MdPlayCircle } from "react-icons/md";
import Link from "next/link";
import { useParams } from "next/navigation";

interface LessonSidebarProps {
    course: Course;
    enrollment?: Enrollment;
    currentLessonId?: string;
}

export function LessonSidebar({ course, enrollment, currentLessonId }: LessonSidebarProps) {
    const completedLessons = enrollment?.completed_lessons || [];

    const isLessonCompleted = (lessonId: string) => completedLessons.includes(lessonId);

    // Simple logic: unlock if previous is completed or it's the first lesson
    // For now, we'll unlock everything if enrolled
    const isLessonLocked = (lessonId: string, index: number) => !enrollment;

    return (
        <Box h="100%" overflowY="auto" bg="white" borderRight="1px solid" borderColor="gray.100">
            <Box p={5} borderBottom="1px solid" borderColor="gray.100">
                <Text fontWeight="bold" fontSize="lg" lineHeight="1.2">
                    {course.title}
                </Text>
                <Flex align="center" gap={2} mt={2}>
                    <Badge colorPalette="green">{Math.round(enrollment?.progress || 0)}% Concluído</Badge>
                </Flex>
            </Box>

            <Accordion.Root multiple defaultValue={course.modules.map(m => m.id)}>
                {course.modules.sort((a, b) => a.order - b.order).map((module) => (
                    <Accordion.Item key={module.id} value={module.id} borderTop="none">
                        <Accordion.ItemTrigger py={3} px={5} _hover={{ bg: "gray.50" }}>
                            <Box flex="1" textAlign="left">
                                <Text fontWeight="600" fontSize="sm">
                                    {module.title}
                                </Text>
                                <Text fontSize="xs" color="gray.500">
                                    {module.lessons.length} aulas
                                </Text>
                            </Box>
                        </Accordion.ItemTrigger>
                        <Accordion.ItemContent pb={0} pt={0}>
                            {module.lessons.sort((a, b) => a.order - b.order).map((lesson, idx) => {
                                const isActive = currentLessonId === lesson.id;
                                const isCompleted = isLessonCompleted(lesson.id);
                                const isLocked = isLessonLocked(lesson.id, idx);

                                return (
                                    <Link
                                        key={lesson.id}
                                        href={isLocked ? "#" : `/learn/${course.id}/lesson/${lesson.id}`}
                                        style={{ pointerEvents: isLocked ? "none" : "auto" }}
                                    >
                                        <Flex
                                            p={3}
                                            pl={8}
                                            align="center"
                                            gap={3}
                                            bg={isActive ? "brand.primary.50" : "transparent"}
                                            borderLeft="4px solid"
                                            borderColor={isActive ? "brand.primary" : "transparent"}
                                            cursor={isLocked ? "not-allowed" : "pointer"}
                                            _hover={{ bg: isActive ? "brand.primary.50" : "gray.50" }}
                                            opacity={isLocked ? 0.6 : 1}
                                        >
                                            <Icon
                                                as={isCompleted ? MdCheckCircle : isLocked ? MdLock : MdPlayCircle}
                                                color={isCompleted ? "green.500" : isActive ? "brand.primary" : "gray.400"}
                                                boxSize="16px"
                                            />
                                            <Box flex="1">
                                                <Text
                                                    fontSize="sm"
                                                    fontWeight={isActive ? "600" : "400"}
                                                    color={isActive ? "brand.primary" : "gray.700"}
                                                    lineClamp={1}
                                                >
                                                    {lesson.title}
                                                </Text>
                                                <Text fontSize="xs" color="gray.400">
                                                    {lesson.duration} min
                                                </Text>
                                            </Box>
                                        </Flex>
                                    </Link>
                                );
                            })}
                        </Accordion.ItemContent>
                    </Accordion.Item>
                ))}
            </Accordion.Root>
        </Box>
    );
}
