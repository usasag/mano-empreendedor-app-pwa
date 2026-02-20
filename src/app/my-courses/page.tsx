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
    LuClock,
    LuSend,
    LuCircleAlert,
    LuCircleCheck,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useRouter } from "next/navigation";
import {
    collection,
    query,
    where,
    getDocs,
    updateDoc,
    deleteDoc,
    doc,
    orderBy,
    serverTimestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toaster } from "@/components/ui/toaster";
import { registerCourse, submitCourseForReview } from "@/features/learn/services";
import { COURSE_CATEGORIES } from "@/lib/constants";
import type { Course, CourseLevel, CourseStatus } from "@/types/course";
import Link from "next/link";
import { ImageUpload } from "@/features/marketplace/components/ImageUpload";
import { createLogger } from "@/lib/logger";
import { useColorMode } from "@/components/ui/color-mode";

const log = createLogger("my-courses");

const MotionBox = motion.create(Box);

const statusLabels: Record<CourseStatus, string> = {
    pending_registration: "Aguardando Aprovacao",
    draft: "Rascunho",
    pending_review: "Em Revisao",
    approved: "Aprovado",
    revision: "Revisao Solicitada",
    rejected: "Rejeitado",
};

const statusColors: Record<CourseStatus, string> = {
    pending_registration: "blue",
    draft: "gray",
    pending_review: "yellow",
    approved: "green",
    revision: "orange",
    rejected: "red",
};

export default function MyCoursesPage() {
    const { user, profile, loading: authLoading } = useAuthStore();
    const { colorMode } = useColorMode();
    const router = useRouter();
    const [courses, setCourses] = useState<Course[]>([]);
    const [loadingCourses, setLoadingCourses] = useState(false);

    const selectStyle = {
        width: "100%",
        padding: "8px",
        borderRadius: "8px",
        border: "1px solid var(--chakra-colors-border-default, #e2e8f0)",
        fontSize: "14px",
        background: "var(--chakra-colors-bg-surface, white)",
        colorScheme: colorMode as "light" | "dark",
    };

    // Registration form state
    const [showRegForm, setShowRegForm] = useState(false);
    const [regName, setRegName] = useState("");
    const [regGoal, setRegGoal] = useState("");
    const [regCategories, setRegCategories] = useState<string[]>([]);
    const [submittingReg, setSubmittingReg] = useState(false);

    // Edit info form state
    const [editingCourse, setEditingCourse] = useState<Course | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editLevel, setEditLevel] = useState<CourseLevel>("Iniciante");
    const [editTags, setEditTags] = useState("");
    const [editCoverImage, setEditCoverImage] = useState("");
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
            log.error("Failed to load courses:", err);
        } finally {
            setLoadingCourses(false);
        }
    };

    // --- Registration ---
    const toggleCategory = (cat: string) => {
        setRegCategories((prev) =>
            prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat]
        );
    };

    const handleRegister = async () => {
        if (!user || !profile) return;
        if (!regName.trim()) {
            toaster.error({ title: "Informe o nome do curso." });
            return;
        }
        if (!regGoal.trim()) {
            toaster.error({ title: "Descreva o objetivo principal do seu curso." });
            return;
        }
        if (regCategories.length === 0) {
            toaster.error({ title: "Selecione pelo menos uma categoria." });
            return;
        }

        setSubmittingReg(true);
        try {
            await registerCourse(user.uid, {
                title: regName.trim(),
                goal: regGoal.trim(),
                categories: regCategories,
                owner: {
                    uid: user.uid,
                    displayName: profile.displayName || user.displayName || "",
                    email: profile.email || user.email || "",
                    phone: profile.phone || "",
                    photoURL: profile.photoURL || user.photoURL || "",
                },
            });
            toaster.success({ title: "Solicitacao de curso enviada!" });
            setShowRegForm(false);
            setRegName("");
            setRegGoal("");
            setRegCategories([]);
            await loadCourses();
        } catch (err) {
            log.error("Failed to register course:", err);
            toaster.error({ title: "Erro ao enviar solicitacao." });
        } finally {
            setSubmittingReg(false);
        }
    };

    // --- Edit Course Info ---
    const handleEdit = (course: Course) => {
        setEditingCourse(course);
        setEditTitle(course.title);
        setEditDescription(course.description);
        setEditLevel(course.level);
        setEditTags(course.tags?.join(", ") || "");
        setEditCoverImage(course.coverImage || "");
    };

    const handleSaveEdit = async () => {
        if (!editingCourse) return;
        if (!editTitle.trim() || !editDescription.trim()) {
            toaster.error({ title: "Preencha titulo e descricao." });
            return;
        }

        setSaving(true);
        try {
            const tagsArray = editTags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean);

            const docRef = doc(db, "courses", editingCourse.id);
            await updateDoc(docRef, {
                title: editTitle,
                description: editDescription,
                level: editLevel,
                tags: tagsArray,
                coverImage: editCoverImage,
                updatedAt: serverTimestamp(),
            });
            toaster.success({ title: "Curso atualizado!" });
            setEditingCourse(null);
            await loadCourses();
        } catch (err) {
            log.error("Failed to save course:", err);
            toaster.error({ title: "Erro ao salvar curso." });
        } finally {
            setSaving(false);
        }
    };

    // --- Submit for Review ---
    const handleSubmitForReview = async (courseId: string) => {
        try {
            await submitCourseForReview(courseId);
            setCourses((prev) =>
                prev.map((c) =>
                    c.id === courseId ? { ...c, status: "pending_review" as CourseStatus } : c
                )
            );
            toaster.success({ title: "Curso enviado para revisao!" });
        } catch {
            toaster.error({ title: "Erro ao enviar para revisao." });
        }
    };

    // --- Delete ---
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
                            p={3}
                            _hover={{ bg: "whiteAlpha.300" }}
                            size="sm"
                            onClick={() => setShowRegForm(true)}
                        >
                            <Icon as={LuPlus} mr={2} />
                            Novo Curso
                        </Button>
                    </Flex>
                    <Text fontSize="sm" opacity={0.85}>
                        Solicite, crie e gerencie seus cursos para a comunidade.
                    </Text>
                </Container>
            </Box>

            <Container maxW="container.lg" mt="-30px" position="relative" zIndex={1}>
                {/* Registration Form */}
                {showRegForm && (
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
                            Solicitar Novo Curso
                        </Text>
                        <Text fontSize="sm" color="fg.muted" mb={4}>
                            Preencha o formulário abaixo para solicitar a criação de um curso. Um administrador irá analisar sua solicitação.
                        </Text>

                        <Flex direction="column" gap={4}>
                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Nome do Curso *
                                </Text>
                                <Input
                                    value={regName}
                                    onChange={(e) => setRegName(e.target.value)}
                                    placeholder="Ex: Empreendedorismo para Iniciantes"
                                    borderRadius="lg"
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Qual o objetivo principal do curso? *
                                </Text>
                                <Textarea
                                    value={regGoal}
                                    onChange={(e) => setRegGoal(e.target.value)}
                                    placeholder="Descreva o que os alunos vao aprender e como isso pode beneficiar a comunidade..."
                                    borderRadius="lg"
                                    rows={4}
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={2}>
                                    Categorias do Curso *
                                </Text>
                                <Flex gap={2} flexWrap="wrap">
                                    {COURSE_CATEGORIES.map((cat) => (
                                        <Button
                                            key={cat}
                                            size="sm"
                                            variant={regCategories.includes(cat) ? "solid" : "outline"}
                                            colorPalette={regCategories.includes(cat) ? "purple" : "gray"}
                                            onClick={() => toggleCategory(cat)}
                                            borderRadius="full"
                                        >
                                            {cat}
                                        </Button>
                                    ))}
                                </Flex>
                            </Box>

                            <Flex gap={3} mt={2}>
                                <Button
                                    flex="1"
                                    variant="outline"
                                    onClick={() => {
                                        setShowRegForm(false);
                                        setRegName("");
                                        setRegGoal("");
                                        setRegCategories([]);
                                    }}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    flex="1"
                                    bg="purple.600"
                                    color="white"
                                    _hover={{ bg: "purple.700" }}
                                    onClick={handleRegister}
                                    loading={submittingReg}
                                    loadingText="Enviando..."
                                >
                                    <Icon as={LuSend} mr={2} />
                                    Enviar Solicitação
                                </Button>
                            </Flex>
                        </Flex>
                    </MotionBox>
                )}

                {/* Edit Course Info Form */}
                {editingCourse && (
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
                            Editar Informações do Curso
                        </Text>

                        <Flex direction="column" gap={4}>
                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Título *
                                </Text>
                                <Input
                                    value={editTitle}
                                    onChange={(e) => setEditTitle(e.target.value)}
                                    placeholder="Ex: Empreendedorismo para Iniciantes"
                                    borderRadius="lg"
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Descrição *
                                </Text>
                                <Textarea
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value)}
                                    placeholder="Descreva o que os alunos vão aprender..."
                                    borderRadius="lg"
                                    rows={4}
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Nível
                                </Text>
                                <select
                                    value={editLevel}
                                    onChange={(e) => setEditLevel(e.target.value as CourseLevel)}
                                    style={selectStyle}
                                >
                                    <option value="Iniciante">Iniciante</option>
                                    <option value="Intermediário">Intermediário</option>
                                    <option value="Avançado">Avançado</option>
                                </select>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Tags (separa    das por vírgula)
                                </Text>
                                <Input
                                    value={editTags}
                                    onChange={(e) => setEditTags(e.target.value)}
                                    placeholder="empreendedorismo, marketing, finanças"
                                    borderRadius="lg"
                                />
                            </Box>

                            <Box>
                                <ImageUpload
                                    label="Imagem de Capa"
                                    description="Arraste ou clique para enviar a capa do curso"
                                    path={`courses/${editingCourse.id}/cover`}
                                    currentImage={editCoverImage || undefined}
                                    onImageUploaded={(url) => setEditCoverImage(url)}
                                />
                            </Box>

                            <Flex gap={3} mt={2}>
                                <Button
                                    flex="1"
                                    variant="outline"
                                    onClick={() => setEditingCourse(null)}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    flex="1"
                                    bg="purple.600"
                                    color="white"
                                    _hover={{ bg: "purple.700" }}
                                    onClick={handleSaveEdit}
                                    loading={saving}
                                    loadingText="Salvando..."
                                    padding={4}
                                >
                                    Atualizar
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
                ) : courses.length === 0 && !showRegForm ? (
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
                            p={4}
                            _hover={{ bg: "purple.700" }}
                            size="lg"
                            onClick={() => setShowRegForm(true)}
                        >
                            <Icon as={LuPlus} mr={2} />
                            Solicitar Primeiro Curso
                        </Button>
                    </MotionBox>
                ) : courses.length > 0 ? (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" overflow="hidden">
                        <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                            <Text fontWeight="700">Seus Cursos ({courses.length})</Text>
                        </Box>
                        {courses.map((course, idx) => (
                            <Box key={course.id}>
                                {/* Revision banner for this course */}
                                {course.status === "revision" && course.adminComment && (
                                    <Box bg="orange.50" px={5} py={3} borderBottom="1px solid" borderColor="orange.100">
                                        <Flex align="center" gap={2}>
                                            <Icon as={LuCircleAlert} color="orange.600" boxSize="16px" />
                                            <Text fontSize="xs" color="orange.800">
                                                <strong>Comentário do admin:</strong> &quot;{course.adminComment}&quot;
                                            </Text>
                                        </Flex>
                                    </Box>
                                )}
                                <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                    <Box flex="1" minW="200px">
                                        <Flex align="center" gap={2} mb={1}>
                                            <Text fontWeight="600" fontSize="sm">{course.title}</Text>
                                            <Badge colorPalette={statusColors[course.status]} fontSize="xs">
                                                {statusLabels[course.status]}
                                            </Badge>
                                        </Flex>
                                        <Text fontSize="xs" color="fg.muted" lineClamp={1}>
                                            {course.description || course.goal || "Sem descrição"}
                                        </Text>
                                        <Flex gap={4} mt={1}>
                                            <Text fontSize="xs" color="fg.muted">
                                                {course.modules?.length || 0} módulos
                                            </Text>
                                            <Text fontSize="xs" color="fg.muted">
                                                {course.enrollmentCount || 0} alunos
                                            </Text>
                                            {course.categories && course.categories.length > 0 && (
                                                <Text fontSize="xs" color="fg.muted">
                                                    {course.categories.join(", ")}
                                                </Text>
                                            )}
                                        </Flex>
                                    </Box>
                                    <Flex gap={2} flexWrap="wrap">
                                        {/* View — only if approved */}
                                        {course.status === "approved" && (
                                            <Link href={`/learn/${course.id}`}>
                                                <Button size="xs" variant="outline">
                                                    <Icon as={LuEye} mr={2} /> Ver
                                                </Button>
                                            </Link>
                                        )}

                                        {/* Edit Content — only if draft, revision, or approved */}
                                        {(course.status === "draft" || course.status === "revision" || course.status === "approved") && (
                                            <Link href={`/my-courses/${course.id}`}>
                                                <Button size="xs" variant="outline" colorPalette="purple">
                                                    <Icon as={LuPencil} mr={2} /> Editar Conteúdo
                                                </Button>
                                            </Link>
                                        )}

                                        {/* Edit Info — only if draft, revision, or approved */}
                                        {(course.status === "draft" || course.status === "revision" || course.status === "approved") && (
                                            <Button
                                                size="xs"
                                                variant="outline"
                                                onClick={() => handleEdit(course)}
                                            >
                                                <Icon as={LuPencil} mr={2} /> Editar Informações
                                            </Button>
                                        )}

                                        {/* Submit for Review — only if draft or revision */}
                                        {(course.status === "draft" || course.status === "revision") && (
                                            <Button
                                                size="xs"
                                                bg="blue.500"
                                                color="white"
                                                _hover={{ bg: "blue.600" }}
                                                onClick={() => handleSubmitForReview(course.id)}
                                            >
                                                <Icon as={LuSend} mr={2} />
                                                Enviar para Revisão
                                            </Button>
                                        )}

                                        {/* Delete — only if not approved or pending_review */}
                                        {course.status !== "approved" && course.status !== "pending_review" && course.status !== "pending_registration" && (
                                            <Button
                                                size="xs"
                                                variant="outline"
                                                colorPalette="red"
                                                onClick={() => handleDelete(course.id)}
                                            >
                                                <Icon as={LuTrash2} />
                                            </Button>
                                        )}
                                    </Flex>
                                </Flex>
                                {idx < courses.length - 1 && <Separator />}
                            </Box>
                        ))}
                    </Box>
                ) : null}
            </Container>
        </Box>
    );
}
