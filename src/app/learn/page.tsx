"use client";

import { Box, Flex, Text, Icon, SimpleGrid, Spinner, Button } from "@chakra-ui/react";
import { motion } from "framer-motion";
import { MdMenuBook, MdSchool } from "react-icons/md";
import { useLearnStore } from "@/features/learn/store";
import { useAuthStore } from "@/features/auth/store";
import { useEffect, useState } from "react";
import { CourseCard } from "@/features/learn/components/CourseCard";

const MotionBox = motion.create(Box);

const fadeInUp = {
    initial: { opacity: 0, y: 16 },
    animate: { opacity: 1, y: 0 },
};

export default function LearnPage() {
    const { user } = useAuthStore();
    const {
        courses,
        userEnrollments,
        loadingCourses,
        loadingEnrollment,
        fetchCourses,
        fetchUserEnrollments
    } = useLearnStore();

    const [activeTab, setActiveTab] = useState<"all" | "my">("all");

    useEffect(() => {
        fetchCourses();
    }, [fetchCourses]);

    useEffect(() => {
        if (user) {
            fetchUserEnrollments(user.uid);
        }
    }, [user, fetchUserEnrollments]);

    const myCourses = userEnrollments.map(enrollment => {
        const course = courses.find(c => c.id === enrollment.courseId);
        return course ? { course, enrollment } : null;
    }).filter(Boolean) as { course: any, enrollment: any }[];

    return (
        <Box pb="100px">
            {/* Header */}
            <Box px={{ base: "20px", md: "40px" }} pt={{ base: "24px", md: "32px" }} bg="brand.primary" pb="60px" borderRadius="0 0 32px 32px" mb="-30px">
                <MotionBox {...fadeInUp}>
                    <Text fontSize="2xl" fontWeight="800" color="white">
                        Aprender
                    </Text>
                    <Text fontSize="sm" color="whiteAlpha.800" mt="2px">
                        Evolua seu negócio com nossos cursos gratuitos
                    </Text>
                </MotionBox>
            </Box>

            <Box px={{ base: "16px", md: "40px" }}>
                {/* Tabs (only if logged in) */}
                {user && (
                    <Flex bg="white" p={1} borderRadius="xl" boxShadow="sm" mb={6} width="fit-content" mx="auto" mt="-20px" position="relative" zIndex={2}>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("all")}
                            bg={activeTab === "all" ? "brand.primary.50" : "transparent"}
                            color={activeTab === "all" ? "brand.primary" : "gray.500"}
                            fontWeight={activeTab === "all" ? "bold" : "medium"}
                            borderRadius="lg"
                        >
                            Todos os Cursos
                        </Button>
                        <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setActiveTab("my")}
                            bg={activeTab === "my" ? "brand.primary.50" : "transparent"}
                            color={activeTab === "my" ? "brand.primary" : "gray.500"}
                            fontWeight={activeTab === "my" ? "bold" : "medium"}
                            borderRadius="lg"
                        >
                            Meus Cursos
                        </Button>
                    </Flex>
                )}

                {/* Content */}
                {loadingCourses ? (
                    <Flex justify="center" py={20}>
                        <Spinner color="brand.primary" size="xl" />
                    </Flex>
                ) : (
                    <Box mt={user ? 0 : "-20px"} position="relative" zIndex={1}>
                        {activeTab === "all" ? (
                            <Box>
                                <Flex align="center" gap={2} mb={4}>
                                    <Icon as={MdMenuBook} color="brand.primary" />
                                    <Text fontWeight="bold" fontSize="lg">Cursos Disponíveis ({courses.length})</Text>
                                </Flex>
                                {courses.length === 0 ? (
                                    <Text color="gray.500" textAlign="center" py={10}>Nenhum curso disponível no momento.</Text>
                                ) : (
                                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={6}>
                                        {courses.map((course) => {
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
                                <Flex align="center" gap={2} mb={4}>
                                    <Icon as={MdSchool} color="brand.primary" />
                                    <Text fontWeight="bold" fontSize="lg">Continuar Aprendendo</Text>
                                </Flex>
                                {myCourses.length === 0 ? (
                                    <Box textAlign="center" py={10} bg="white" borderRadius="xl" border="1px dashed" borderColor="gray.200">
                                        <Text color="gray.500" mb={2}>Você ainda não se matriculou em nenhum curso.</Text>
                                        <Button variant="outline" size="sm" onClick={() => setActiveTab("all")}>
                                            Ver cursos disponíveis
                                        </Button>
                                    </Box>
                                ) : (
                                    <SimpleGrid columns={{ base: 1, md: 2, lg: 3 }} gap={6}>
                                        {myCourses.map(({ course, enrollment }) => (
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
