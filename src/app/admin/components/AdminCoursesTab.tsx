"use client";

import { Box, Button, Flex, Icon, Text, Badge, Separator } from "@chakra-ui/react";
import Link from "next/link";
import { LuBookOpen, LuCheck, LuLayers, LuX } from "react-icons/lu";
import { Course, CourseStatus } from "@/types/course";
import { OwnerInfo } from "./shared/OwnerInfo";

const courseStatusLabels: Record<CourseStatus, string> = {
    pending_registration: "Aguardando aprovação",
    draft: "Rascunho",
    pending_review: "Em revisão",
    approved: "Aprovado",
    revision: "Revisão solicitada",
    rejected: "Rejeitado",
};

const courseStatusColors: Record<CourseStatus, string> = {
    pending_registration: "yellow",
    draft: "gray",
    pending_review: "orange",
    approved: "green",
    revision: "blue",
    rejected: "red",
};

interface AdminCoursesTabProps {
    courses: Course[];
    onCourseAction: (courseId: string, status: CourseStatus, comment?: string) => Promise<void>;
    onRequestRejection: (id: string, type: "store" | "course" | "product", name: string) => void;
}

export function AdminCoursesTab({ courses, onCourseAction, onRequestRejection }: AdminCoursesTabProps) {
    if (courses.length === 0) {
        return <Text p={8} textAlign="center" color="fg.muted">Nenhum curso encontrado.</Text>;
    }

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Text fontWeight="700">Cursos ({courses.length})</Text>
            </Box>
            {courses.map((course, idx) => (
                <Box key={course.id}>
                    <Box px={5} py={4}>
                        <Flex align="center" gap={2} mb={3} wrap="wrap">
                            <Icon as={LuBookOpen} boxSize="18px" color="purple.500" />
                            <Text fontWeight="700" fontSize="sm">{course.title}</Text>
                            <Badge colorPalette={courseStatusColors[course.status]} borderRadius="full" px={2} py={1} fontSize="xs">
                                {courseStatusLabels[course.status]}
                            </Badge>
                            <Badge variant="outline" borderRadius="full" px={2} py={1} fontSize="xs">
                                {course.level}
                            </Badge>
                        </Flex>

                        <OwnerInfo owner={course.owner} />

                        <Box mt={3} p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                            <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>Descrição:</Text>
                            <Text fontSize="sm" mb={2}>{course.description || "Não preenchida"}</Text>
                            <Text fontSize="xs" color="fg.muted">
                                <strong>Módulos:</strong> {course.modules?.length || 0} | <strong>Matrículas:</strong> {course.enrollmentCount || 0}
                            </Text>
                            {course.modules && course.modules.length > 0 && (
                                <Box mt={2}>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>Estrutura:</Text>
                                    <Flex direction="column" gap={1}>
                                        {course.modules.slice(0, 4).map((module) => (
                                            <Flex key={module.id} align="center" gap={2}>
                                                <Icon as={LuLayers} boxSize="12px" color="fg.muted" />
                                                <Text fontSize="xs" color="fg.muted">
                                                    {module.title} ({module.lessons?.length || 0} aulas)
                                                </Text>
                                            </Flex>
                                        ))}
                                        {course.modules.length > 4 && (
                                            <Text fontSize="xs" color="fg.muted">+ {course.modules.length - 4} módulo(s)</Text>
                                        )}
                                    </Flex>
                                </Box>
                            )}
                        </Box>

                        <Flex gap={2} mt={3} flexWrap="wrap">
                            <Link href={`/learn/${course.id}`}>
                                <Button size="sm" variant="outline" px={4} borderRadius="xl">
                                    Ver curso público
                                </Button>
                            </Link>

                            {course.status !== "approved" && (
                                <Button
                                    size="sm"
                                    bg="green.500"
                                    color="white"
                                    px={4}
                                    borderRadius="xl"
                                    _hover={{ bg: "green.600" }}
                                    onClick={() => onCourseAction(course.id, "approved")}
                                >
                                    <Icon as={LuCheck} mr={2} /> Aprovar
                                </Button>
                            )}

                            {course.status !== "rejected" && (
                                <Button
                                    size="sm"
                                    bg="red.500"
                                    color="white"
                                    px={4}
                                    borderRadius="xl"
                                    _hover={{ bg: "red.600" }}
                                    onClick={() => onRequestRejection(course.id, "course", course.title)}
                                >
                                    <Icon as={LuX} mr={2} /> Rejeitar
                                </Button>
                            )}
                        </Flex>
                    </Box>
                    {idx < courses.length - 1 && <Separator />}
                </Box>
            ))}
        </Box>
    );
}
