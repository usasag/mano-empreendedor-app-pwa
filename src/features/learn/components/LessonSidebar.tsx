import { Box, Flex, Text, Accordion, Icon, Badge } from "@chakra-ui/react";
import { Course, Enrollment } from "@/types/course";
import { MdCheckCircle, MdLock, MdPlayCircle } from "react-icons/md";
import Link from "next/link";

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
        <Box h="100%" overflowY="auto" bg="bg.surface" borderRight="1px solid" borderColor="border.default">
            <Box p={5} borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="bold" fontSize="lg" lineHeight="1.2" color="fg.default">
                    {course.title}
                </Text>
                <Flex align="center" gap={2} mt={2}>
                    <Badge colorPalette="green">{Math.round(enrollment?.progress || 0)}% Concluído</Badge>
                </Flex>
            </Box>

            <Accordion.Root multiple defaultValue={course.modules.map(m => m.id)}>
                {course.modules.sort((a, b) => a.order - b.order).map((module) => (
                    <Accordion.Item key={module.id} value={module.id} borderTop="none">
                        <Accordion.ItemTrigger py={3} px={5} _hover={{ bg: "bg.muted" }}>
                            <Box flex="1" textAlign="left">
                                <Text fontWeight="600" fontSize="sm" color="fg.default">
                                    {module.title}
                                </Text>
                                <Text fontSize="xs" color="fg.muted">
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
                                        tabIndex={isLocked ? -1 : undefined}
                                        aria-disabled={isLocked}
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
                                            _hover={{ bg: isActive ? "brand.primary.50" : "bg.muted" }}
                                            opacity={isLocked ? 0.6 : 1}
                                        >
                                            <Icon
                                                as={isCompleted ? MdCheckCircle : isLocked ? MdLock : MdPlayCircle}
                                                color={isCompleted ? "green.500" : isActive ? "brand.primary" : "fg.muted"}
                                                boxSize="16px"
                                            />
                                            <Box flex="1">
                                                <Text
                                                    fontSize="sm"
                                                    fontWeight={isActive ? "600" : "400"}
                                                    color={isActive ? "brand.primary" : "fg.default"}
                                                    lineClamp={1}
                                                >
                                                    {lesson.title}
                                                </Text>
                                                <Text fontSize="xs" color="fg.muted">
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
