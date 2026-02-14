"use client";

import { useEffect, useState } from "react";
import {
    Box,
    Container,
    Flex,
    Text,
    Button,
    Icon,
    Badge,
    Spinner,
    SimpleGrid,
    Input,
    Textarea,
    Separator,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuGraduationCap,
    LuPlus,
    LuPencil,
    LuTrash2,
    LuEye,
    LuBookOpen,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useRouter } from "next/navigation";
import {
    collection,
    query,
    where,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    doc,
    orderBy,
    serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toaster } from "@/components/ui/toaster";
import type { Course, CourseModule, Lesson, CourseLevel, CourseStatus } from "@/types/course";
import Link from "next/link";

const MotionBox = motion.create(Box);

const statusLabels: Record<string, string> = {
    draft: "Rascunho",
    pending: "Pendente",
    approved: "Aprovado",
    rejected: "Rejeitado",
};

const statusColors: Record<string, string> = {
    draft: "gray",
    pending: "yellow",
    approved: "green",
    rejected: "red",
};

interface CourseFormData {
    title: string;
    description: string;
    level: CourseLevel;
    tags: string;
    coverImage: string;
}

const defaultFormData: CourseFormData = {
    title: "",
    description: "",
    level: "beginner",
    tags: "",
    coverImage: "",
};

export default function MyCoursesPage() {
    const { user, profile, loading: authLoading } = useAuthStore();
    const router = useRouter();
    const [courses, setCourses] = useState<Course[]>([]);
    const [loadingCourses, setLoadingCourses] = useState(false);
    const [showForm, setShowForm] = useState(false);
    const [editingCourse, setEditingCourse] = useState<Course | null>(null);
    const [formData, setFormData] = useState<CourseFormData>(defaultFormData);
    const [saving, setSaving] = useState(false);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (user) {
            loadCourses();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user]);

    const loadCourses = async () => {
        if (!user) return;
        setLoadingCourses(true);
        try {
            const q = query(
                collection(db, "courses"),
                where("instructorId", "==", user.uid),
                orderBy("createdAt", "desc")
            );
            const snap = await getDocs(q);
            setCourses(snap.docs.map((d) => ({ id: d.id, ...d.data() })) as Course[]);
        } catch (err) {
            console.error("Failed to load courses:", err);
        } finally {
            setLoadingCourses(false);
        }
    };

    const handleCreate = () => {
        setEditingCourse(null);
        setFormData(defaultFormData);
        setShowForm(true);
    };

    const handleEdit = (course: Course) => {
        setEditingCourse(course);
        setFormData({
            title: course.title,
            description: course.description,
            level: course.level,
            tags: course.tags?.join(", ") || "",
            coverImage: course.coverImage || "",
        });
        setShowForm(true);
    };

    const handleSave = async () => {
        if (!user || !profile) return;
        if (!formData.title.trim() || !formData.description.trim()) {
            toaster.error({ title: "Preencha titulo e descricao." });
            return;
        }

        setSaving(true);
        try {
            const tagsArray = formData.tags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean);

            if (editingCourse) {
                // Update existing
                const docRef = doc(db, "courses", editingCourse.id);
                await updateDoc(docRef, {
                    title: formData.title,
                    description: formData.description,
                    level: formData.level,
                    tags: tagsArray,
                    coverImage: formData.coverImage,
                    updatedAt: serverTimestamp(),
                });
                toaster.success({ title: "Curso atualizado!" });
            } else {
                // Create new
                const courseData = {
                    instructorId: user.uid,
                    instructorName: profile.displayName || user.displayName || "Instrutor",
                    title: formData.title,
                    description: formData.description,
                    level: formData.level,
                    tags: tagsArray,
                    coverImage: formData.coverImage,
                    modules: [],
                    status: "draft" as CourseStatus,
                    enrollmentCount: 0,
                    rating_avg: 0,
                    createdAt: serverTimestamp(),
                    updatedAt: serverTimestamp(),
                };
                await addDoc(collection(db, "courses"), courseData);
                toaster.success({ title: "Curso criado com sucesso!" });
            }

            setShowForm(false);
            setEditingCourse(null);
            setFormData(defaultFormData);
            await loadCourses();
        } catch (err) {
            console.error("Failed to save course:", err);
            toaster.error({ title: "Erro ao salvar curso." });
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async (courseId: string) => {
        if (!confirm("Tem certeza que deseja excluir este curso?")) return;
        try {
            await deleteDoc(doc(db, "courses", courseId));
            setCourses((prev) => prev.filter((c) => c.id !== courseId));
            toaster.success({ title: "Curso excluido." });
        } catch {
            toaster.error({ title: "Erro ao excluir curso." });
        }
    };

    const handleSubmitForReview = async (courseId: string) => {
        try {
            const docRef = doc(db, "courses", courseId);
            await updateDoc(docRef, { status: "pending", updatedAt: serverTimestamp() });
            setCourses((prev) =>
                prev.map((c) =>
                    c.id === courseId ? { ...c, status: "pending" as CourseStatus } : c
                )
            );
            toaster.success({ title: "Curso enviado para revisao!" });
        } catch {
            toaster.error({ title: "Erro ao enviar para revisao." });
        }
    };

    if (authLoading) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.secondary" />
            </Flex>
        );
    }

    return (
        <Box pb="100px">
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, #8B5CF6 0%, #7C3AED 100%)"
                color="white"
                pt={8}
                pb={14}
                px={4}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Container maxW="container.lg">
                    <Flex justify="space-between" align="center" mb={2}>
                        <Flex align="center" gap={3}>
                            <Icon as={LuGraduationCap} boxSize="28px" />
                            <Text fontSize="2xl" fontWeight="800">
                                Meus Cursos
                            </Text>
                        </Flex>
                        <Button
                            bg="whiteAlpha.200"
                            color="white"
                            _hover={{ bg: "whiteAlpha.300" }}
                            size="sm"
                            onClick={handleCreate}
                        >
                            <Icon as={LuPlus} mr={2} />
                            Novo Curso
                        </Button>
                    </Flex>
                    <Text fontSize="sm" opacity={0.85}>
                        Crie e gerencie seus cursos para a comunidade.
                    </Text>
                </Container>
            </Box>

            <Container maxW="container.lg" mt="-30px" position="relative" zIndex={1}>
                {/* Course Form */}
                {showForm && (
                    <MotionBox
                        initial={{ opacity: 0, y: -20 }}
                        animate={{ opacity: 1, y: 0 }}
                        bg="bg.surface"
                        borderRadius="xl"
                        boxShadow="sm"
                        p={6}
                        mb={6}
                    >
                        <Text fontWeight="700" fontSize="lg" mb={4}>
                            {editingCourse ? "Editar Curso" : "Novo Curso"}
                        </Text>

                        <Flex direction="column" gap={4}>
                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Titulo *
                                </Text>
                                <Input
                                    value={formData.title}
                                    onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                                    placeholder="Ex: Empreendedorismo para Iniciantes"
                                    borderRadius="lg"
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Descricao *
                                </Text>
                                <Textarea
                                    value={formData.description}
                                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                                    placeholder="Descreva o que os alunos vao aprender..."
                                    borderRadius="lg"
                                    rows={4}
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Nivel
                                </Text>
                                <select
                                    value={formData.level}
                                    onChange={(e) =>
                                        setFormData({ ...formData, level: e.target.value as CourseLevel })
                                    }
                                    style={{
                                        width: "100%",
                                        padding: "8px",
                                        borderRadius: "8px",
                                        border: "1px solid #e2e8f0",
                                        fontSize: "14px",
                                    }}
                                >
                                    <option value="beginner">Iniciante</option>
                                    <option value="intermediate">Intermediario</option>
                                    <option value="advanced">Avancado</option>
                                </select>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Tags (separadas por virgula)
                                </Text>
                                <Input
                                    value={formData.tags}
                                    onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                                    placeholder="empreendedorismo, marketing, financas"
                                    borderRadius="lg"
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    URL da Imagem de Capa
                                </Text>
                                <Input
                                    value={formData.coverImage}
                                    onChange={(e) => setFormData({ ...formData, coverImage: e.target.value })}
                                    placeholder="https://..."
                                    borderRadius="lg"
                                />
                            </Box>

                            <Flex gap={3} mt={2}>
                                <Button
                                    flex="1"
                                    variant="outline"
                                    onClick={() => {
                                        setShowForm(false);
                                        setEditingCourse(null);
                                    }}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    flex="1"
                                    bg="purple.600"
                                    color="white"
                                    _hover={{ bg: "purple.700" }}
                                    onClick={handleSave}
                                    loading={saving}
                                    loadingText="Salvando..."
                                >
                                    {editingCourse ? "Atualizar" : "Criar Curso"}
                                </Button>
                            </Flex>
                        </Flex>
                    </MotionBox>
                )}

                {/* Course List */}
                {loadingCourses ? (
                    <Flex justify="center" py={20}>
                        <Spinner size="xl" color="purple.500" />
                    </Flex>
                ) : courses.length === 0 ? (
                    <MotionBox
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        bg="bg.surface"
                        borderRadius="xl"
                        boxShadow="sm"
                        p={10}
                        textAlign="center"
                    >
                        <Icon as={LuBookOpen} boxSize="64px" color="fg.muted" mb={4} />
                        <Text fontSize="xl" fontWeight="bold" mb={2}>
                            Nenhum curso criado
                        </Text>
                        <Text color="fg.muted" mb={6}>
                            Comece a compartilhar seu conhecimento com a comunidade.
                        </Text>
                        <Button
                            bg="purple.600"
                            color="white"
                            _hover={{ bg: "purple.700" }}
                            size="lg"
                            onClick={handleCreate}
                        >
                            <Icon as={LuPlus} mr={2} />
                            Criar Primeiro Curso
                        </Button>
                    </MotionBox>
                ) : (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" overflow="hidden">
                        <Box px={5} py={4} bg="gray.50" borderBottom="1px solid" borderColor="gray.100">
                            <Text fontWeight="700">Seus Cursos ({courses.length})</Text>
                        </Box>
                        {courses.map((course, idx) => (
                            <Box key={course.id}>
                                <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                    <Box flex="1" minW="200px">
                                        <Flex align="center" gap={2} mb={1}>
                                            <Text fontWeight="600" fontSize="sm">{course.title}</Text>
                                            <Badge colorPalette={statusColors[course.status]} fontSize="xs">
                                                {statusLabels[course.status]}
                                            </Badge>
                                        </Flex>
                                        <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                                            {course.description}
                                        </Text>
                                        <Flex gap={4} mt={1}>
                                            <Text fontSize="xs" color="fg.muted">
                                                {course.modules?.length || 0} modulos
                                            </Text>
                                            <Text fontSize="xs" color="fg.muted">
                                                {course.enrollmentCount || 0} alunos
                                            </Text>
                                            <Text fontSize="xs" color="fg.muted" textTransform="capitalize">
                                                {course.level}
                                            </Text>
                                        </Flex>
                                    </Box>
                                    <Flex gap={2} flexWrap="wrap">
                                        <Link href={`/learn/${course.id}`}>
                                            <Button size="xs" variant="outline">
                                                <Icon as={LuEye} mr={1} /> Ver
                                            </Button>
                                        </Link>
                                        <Link href={`/my-courses/${course.id}`}>
                                            <Button size="xs" variant="outline" colorPalette="purple">
                                                <Icon as={LuPencil} mr={1} /> Editar Conteudo
                                            </Button>
                                        </Link>
                                        <Button
                                            size="xs"
                                            variant="outline"
                                            onClick={() => handleEdit(course)}
                                        >
                                            <Icon as={LuPencil} mr={1} /> Info
                                        </Button>
                                        {course.status === "draft" && (
                                            <Button
                                                size="xs"
                                                bg="blue.500"
                                                color="white"
                                                _hover={{ bg: "blue.600" }}
                                                onClick={() => handleSubmitForReview(course.id)}
                                            >
                                                Enviar para Revisao
                                            </Button>
                                        )}
                                        <Button
                                            size="xs"
                                            variant="outline"
                                            colorPalette="red"
                                            onClick={() => handleDelete(course.id)}
                                        >
                                            <Icon as={LuTrash2} />
                                        </Button>
                                    </Flex>
                                </Flex>
                                {idx < courses.length - 1 && <Separator />}
                            </Box>
                        ))}
                    </Box>
                )}
            </Container>
        </Box>
    );
}
