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
    LuSend,
    LuCircleAlert,
    LuChartNoAxesCombined,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useRouter } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import {
    registerCourse,
    submitCourseForReview,
    getCoursesByInstructor,
    getCourseEnrollments,
    updateCourse,
    deleteCourse,
} from "@/features/learn/services";
import { CDU_COURSE_CATEGORIES, COURSE_CATEGORIES, isCasaDaUniaoUser } from "@/lib/constants";
import type { Course, CourseLevel, CourseStatus } from "@/types/course";
import Link from "next/link";
import { ImageUpload } from "@/features/marketplace/components/ImageUpload";
import { createLogger } from "@/lib/logger";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";

const log = createLogger("my-courses");

const MotionBox = motion.create(Box);

/** Long enough for a real course pitch, short enough to stay readable in lists. */
const MAX_DESCRIPTION = 750;

const statusLabels: Record<CourseStatus, string> = {
    pending_registration: "Aguardando Aprovação",
    draft: "Rascunho",
    pending_review: "Em Revisão",
    approved: "Aprovado",
    revision: "Revisão Solicitada",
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
    const router = useRouter();
    const [courses, setCourses] = useState<Course[]>([]);
    const [loadingCourses, setLoadingCourses] = useState(false);
    const [pendingByCourse, setPendingByCourse] = useState<Record<string, number>>({});
    const [totalPendingEnrollments, setTotalPendingEnrollments] = useState(0);

    // Registration form state
    const [showRegForm, setShowRegForm] = useState(false);
    const [regName, setRegName] = useState("");
    const [regGoal, setRegGoal] = useState("");
    const [regCategories, setRegCategories] = useState<string[]>([]);
    const [regIsFree, setRegIsFree] = useState(true);
    const [regPrice, setRegPrice] = useState(0);
    const [regModality, setRegModality] = useState<"online" | "presencial">("online");
    const [regMeetingUrl, setRegMeetingUrl] = useState("");
    const [regAddress, setRegAddress] = useState("");
    const [submittingReg, setSubmittingReg] = useState(false);

    // Edit info form state
    const [editingCourse, setEditingCourse] = useState<Course | null>(null);
    const [editTitle, setEditTitle] = useState("");
    const [editDescription, setEditDescription] = useState("");
    const [editLevel, setEditLevel] = useState<CourseLevel>("Iniciante");
    const [editTags, setEditTags] = useState("");
    const [editCoverImage, setEditCoverImage] = useState("");
    const [editIsFree, setEditIsFree] = useState(true);
    const [editPrice, setEditPrice] = useState(0);
    const [editModality, setEditModality] = useState<"online" | "presencial">("online");
    const [editMeetingUrl, setEditMeetingUrl] = useState("");
    const [editAddress, setEditAddress] = useState("");
    const [saving, setSaving] = useState(false);

    const isCasaDaUniao = isCasaDaUniaoUser(user?.uid, profile?.email || user?.email);
    const availableCourseCategories = isCasaDaUniao ? CDU_COURSE_CATEGORIES : COURSE_CATEGORIES;

    useEffect(() => {
        setRegCategories((prev) => prev.filter((category) => availableCourseCategories.includes(category)));
    }, [availableCourseCategories]);

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (!authLoading && user && profile) {
            const canAccessInstructorArea =
                profile.role === "instrutor"
                || profile.role === "administrador"
                || profile.interests?.includes("instrutor");

            if (!canAccessInstructorArea) {
                router.push("/profile");
                return;
            }
            loadCourses();
        }
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [user, profile, authLoading]);

    const loadCourses = async () => {
        if (!user) return;
        setLoadingCourses(true);
        try {
            const loadedCourses = await getCoursesByInstructor(user.uid);
            setCourses(loadedCourses);

            const pendingEntries = await Promise.all(
                loadedCourses.map(async (course) => {
                    const enrollments = await getCourseEnrollments(course.id);
                    const pendingCount = enrollments.filter(
                        (e) => e.status === "pending_payment"
                    ).length;
                    return [course.id, pendingCount] as const;
                })
            );

            const nextPendingByCourse: Record<string, number> = {};
            let nextTotalPending = 0;

            for (const [courseId, pendingCount] of pendingEntries) {
                nextPendingByCourse[courseId] = pendingCount;
                nextTotalPending += pendingCount;
            }

            setPendingByCourse(nextPendingByCourse);
            setTotalPendingEnrollments(nextTotalPending);
        } catch (err) {
            log.error("Failed to load courses:", err);
            setPendingByCourse({});
            setTotalPendingEnrollments(0);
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
                isFree: regIsFree,
                price: regIsFree ? 0 : regPrice,
                modality: regModality,
                meetingUrl: regModality === "online" ? regMeetingUrl : undefined,
                address: regModality === "presencial" ? regAddress : undefined,
                owner: {
                    uid: user.uid,
                    displayName: profile.displayName || user.displayName || "",
                    email: profile.email || user.email || "",
                    phone: profile.phone || "",
                    photoURL: profile.photoURL || user.photoURL || "",
                },
            });
            toaster.success({ title: "Curso criado e enviado para revisão!" });
            setShowRegForm(false);
            setRegName("");
            setRegGoal("");
            setRegCategories([]);
            setRegIsFree(true);
            setRegPrice(0);
            setRegModality("online");
            setRegMeetingUrl("");
            setRegAddress("");
            await loadCourses();
        } catch (err) {
            log.error("Failed to register course:", err);
            toaster.error({ title: "Erro ao enviar solicitação." });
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
        setEditIsFree(course.isFree ?? true);
        setEditPrice(course.price || 0);
        setEditModality(course.modality || "online");
        setEditMeetingUrl(course.meetingUrl || "");
        setEditAddress(course.address || "");
    };

    const handleSaveEdit = async () => {
        if (!editingCourse) return;
        if (!editTitle.trim() || !editDescription.trim()) {
            toaster.error({ title: "Preencha título e descrição." });
            return;
        }

        setSaving(true);
        try {
            const tagsArray = editTags
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean);

            await updateCourse(editingCourse.id, {
                title: editTitle,
                description: editDescription,
                level: editLevel,
                tags: tagsArray,
                coverImage: editCoverImage,
                isFree: editIsFree,
                price: editIsFree ? 0 : editPrice,
                modality: editModality,
                meetingUrl: editModality === "online" ? editMeetingUrl : "",
                address: editModality === "presencial" ? editAddress : "",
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
            toaster.success({ title: "Curso enviado para revisão!" });
        } catch {
            toaster.error({ title: "Erro ao enviar para revisão." });
        }
    };

    // --- Delete ---
    const handleDelete = async (courseId: string) => {
        if (!confirm("Tem certeza que deseja excluir este curso?")) return;
        try {
            await deleteCourse(courseId);
            setCourses((prev) => prev.filter((c) => c.id !== courseId));
            toaster.success({ title: "Curso excluído." });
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
                bg="linear-gradient(135deg, #F59E0B 0%, #EA580C 100%)"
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
                        <Flex gap={2}>
                            {courses.length > 0 && (
                                <Link href="/my-courses/metrics">
                                    <Button
                                        bg="whiteAlpha.200"
                                        color="white"
                                        px={4}
                                        py={2}
                                        borderRadius="lg"
                                        _hover={{ bg: "whiteAlpha.300" }}
                                        size="sm"
                                    >
                                        <Icon as={LuChartNoAxesCombined} />
                                        Métricas
                                    </Button>
                                </Link>
                            )}
                            <Button
                                bg="whiteAlpha.200"
                                color="white"
                                px={4}
                                py={2}
                                borderRadius="lg"
                                _hover={{ bg: "whiteAlpha.300" }}
                                size="sm"
                                onClick={() => setShowRegForm(true)}
                            >
                                <Icon as={LuPlus} />
                                Novo Curso
                            </Button>
                        </Flex>
                    </Flex>
                    <Text fontSize="sm" opacity={0.85}>
                        Solicite, crie e gerencie seus cursos para a comunidade.
                    </Text>
                    <Flex mt={3}>
                        <Badge colorPalette="whiteAlpha" fontSize="xs" p={2} borderRadius="lg">
                            Matrículas pendentes: {totalPendingEnrollments}
                        </Badge>
                    </Flex>
                </Container>
            </Box>

            <Container px={4} maxW="container.lg" mt="-30px" position="relative" zIndex={1}>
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
                            <Box data-tour="course-title">
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Nome do Curso *
                                </Text>
                                <Input
                                    value={regName}
                                    onChange={(e) => setRegName(e.target.value)}
                                    placeholder="Ex: Empreendedorismo para Iniciantes"
                                    borderRadius="lg"
                                    size="sm"
                                    px={3}
                                    py={2}
                                />
                            </Box>

                            <Box data-tour="course-description">
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Qual o objetivo principal do curso? *
                                </Text>
                                <Textarea
                                    value={regGoal}
                                    onChange={(e) => setRegGoal(e.target.value.slice(0, MAX_DESCRIPTION))}
                                    placeholder="Descreva o que os alunos vão aprender e como isso pode beneficiar a comunidade..."
                                    borderRadius="lg"
                                    rows={4}
                                    size="sm"
                                    px={3}
                                    py={2}
                                    maxLength={MAX_DESCRIPTION}
                                />
                                <Text fontSize="xs" color="fg.muted" textAlign="right" mt={1} fontVariantNumeric="tabular-nums">
                                    {regGoal.length}/{MAX_DESCRIPTION}
                                </Text>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={2}>
                                    Categorias do Curso *
                                </Text>
                                <Flex gap={2} flexWrap="wrap">
                                    {availableCourseCategories.map((cat) => (
                                        <Button
                                            key={cat}
                                            size="sm"
                                            variant={regCategories.includes(cat) ? "solid" : "outline"}
                                            colorPalette={regCategories.includes(cat) ? "orange" : "gray"}
                                            onClick={() => toggleCategory(cat)}
                                            borderRadius="full"
                                            px={4}
                                            py={2}
                                        >
                                            {cat}
                                        </Button>
                                    ))}
                                </Flex>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    O curso é gratuito?
                                </Text>
                                <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    value={regIsFree ? "true" : "false"}
                                    onChange={(e) => setRegIsFree(e.currentTarget.value === "true")}
                                    px={3}
                                    py={2}
                                    borderRadius="lg"
                                >
                                    <option value="true">Sim, gratuito</option>
                                    <option value="false">Não, pago</option>
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>

                            {!regIsFree && (
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                        Preço (R$) *
                                    </Text>
                                    <Input
                                        type="number"
                                        step="0.01"
                                        min="0"
                                        value={regPrice || ""}
                                        onChange={(e) => setRegPrice(parseFloat(e.target.value))}
                                        placeholder="0.00"
                                        borderRadius="lg"
                                        size="sm"
                                        px={3}
                                        py={2}
                                    />
                                </Box>
                            )}

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Modalidade *
                                </Text>
                                <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    value={regModality}
                                    onChange={(e) => setRegModality(e.currentTarget.value as "online" | "presencial")}
                                    px={3}
                                    py={2}
                                    borderRadius="lg"
                                >
                                    <option value="online">Online</option>
                                    <option value="presencial">Presencial</option>
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>

                            {regModality === "online" && (
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                        Link da Sala (Google Meet, Zoom, etc)
                                    </Text>
                                    <Input
                                        value={regMeetingUrl}
                                        onChange={(e) => setRegMeetingUrl(e.target.value)}
                                        placeholder="https://..."
                                        borderRadius="lg"
                                        size="sm"
                                        px={3}
                                        py={2}
                                    />
                                </Box>
                            )}

                            {regModality === "presencial" && (
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                        Endereço Completo *
                                    </Text>
                                    <Input
                                        value={regAddress}
                                        onChange={(e) => setRegAddress(e.target.value)}
                                        placeholder="Rua, Número, Bairro, Cidade - UF"
                                        borderRadius="lg"
                                        size="sm"
                                        px={3}
                                        py={2}
                                    />
                                </Box>
                            )}

                            <Flex gap={3} mt={2}>
                                <Button
                                    flex="1"
                                    variant="outline"
                                    onClick={() => {
                                        setShowRegForm(false);
                                        setRegName("");
                                        setRegGoal("");
                                        setRegCategories([]);
                                        setRegIsFree(true);
                                        setRegPrice(0);
                                        setRegModality("online");
                                        setRegMeetingUrl("");
                                        setRegAddress("");
                                    }}
                                >
                                    Cancelar
                                </Button>
                                <Button
                                    flex="1"
                                    bg="orange.600"
                                    color="white"
                                    _hover={{ bg: "orange.700" }}
                                    onClick={handleRegister}
                                    loading={submittingReg}
                                    loadingText="Enviando..."
                                    px={4}
                                    py={2}
                                    borderRadius="lg"
                                    data-tour="course-submit"
                                >
                                    <Icon as={LuSend} />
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
                                    size="sm"
                                    px={3}
                                    py={2}
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Descrição *
                                </Text>
                                <Textarea
                                    value={editDescription}
                                    onChange={(e) => setEditDescription(e.target.value.slice(0, MAX_DESCRIPTION))}
                                    placeholder="Descreva o que os alunos vão aprender..."
                                    borderRadius="lg"
                                    rows={4}
                                    size="sm"
                                    px={3}
                                    py={2}
                                    maxLength={MAX_DESCRIPTION}
                                />
                                <Text fontSize="xs" color="fg.muted" textAlign="right" mt={1} fontVariantNumeric="tabular-nums">
                                    {editDescription.length}/{MAX_DESCRIPTION}
                                </Text>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Nível
                                </Text>
                                <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    value={editLevel}
                                    onChange={(e) => setEditLevel(e.currentTarget.value as CourseLevel)}
                                    px={3}
                                    py={2}
                                    borderRadius="lg"
                                >
                                    <option value="Iniciante">Iniciante</option>
                                    <option value="Intermediário">Intermediário</option>
                                    <option value="Avançado">Avançado</option>
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Tags (separadas por vírgula)
                                </Text>
                                <Input
                                    value={editTags}
                                    onChange={(e) => setEditTags(e.target.value)}
                                    placeholder="empreendedorismo, marketing, finanças"
                                    borderRadius="lg"
                                    size="sm"
                                    px={3}
                                    py={2}
                                />
                            </Box>

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Curso Gratuito?
                                </Text>
                                <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    value={editIsFree ? "true" : "false"}
                                    onChange={(e) => setEditIsFree(e.currentTarget.value === "true")}
                                    px={3}
                                    py={2}
                                    borderRadius="lg"
                                >
                                    <option value="true">Sim, é gratuito</option>
                                    <option value="false">Não, é pago</option>
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>

                            {!editIsFree && (
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                        Preço (R$) *
                                    </Text>
                                    <Input
                                        type="number"
                                        value={editPrice}
                                        onChange={(e) => setEditPrice(Number(e.target.value))}
                                        placeholder="0.00"
                                        borderRadius="lg"
                                        min={0}
                                        step="0.01"
                                        size="sm"
                                        px={3}
                                        py={2}
                                    />
                                </Box>
                            )}

                            <Box>
                                <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                    Modalidade
                                </Text>
                                <NativeSelectRoot size="sm">
                                <NativeSelectField
                                    value={editModality}
                                    onChange={(e) => setEditModality(e.currentTarget.value as "online" | "presencial")}
                                    px={3}
                                    py={2}
                                    borderRadius="lg"
                                >
                                    <option value="online">Online</option>
                                    <option value="presencial">Presencial</option>
                                </NativeSelectField>
                                </NativeSelectRoot>
                            </Box>

                            {editModality === "online" && (
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                        Link da Reunião (Zoom, Meet, etc.)
                                    </Text>
                                    <Input
                                        value={editMeetingUrl}
                                        onChange={(e) => setEditMeetingUrl(e.target.value)}
                                        placeholder="https://..."
                                        borderRadius="lg"
                                        size="sm"
                                        px={3}
                                        py={2}
                                    />
                                </Box>
                            )}

                            {editModality === "presencial" && (
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>
                                        Endereço Completo
                                    </Text>
                                    <Textarea
                                        value={editAddress}
                                        onChange={(e) => setEditAddress(e.target.value)}
                                        placeholder="Rua, Número, Bairro, Cidade - Estado"
                                        borderRadius="lg"
                                        rows={2}
                                        size="sm"
                                        px={3}
                                        py={2}
                                    />
                                </Box>
                            )}

                            <Box>
                                <ImageUpload
                                    label="Imagem de Capa"
                                    kind="courseCover"
                                    description="Arraste ou clique para enviar a capa do curso"
                                    path={`courses/${user?.uid}/cover`}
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
                                    bg="orange.600"
                                    color="white"
                                    _hover={{ bg: "orange.700" }}
                                    onClick={handleSaveEdit}
                                    loading={saving}
                                    loadingText="Salvando..."
                                    padding={4}
                                    borderRadius="lg"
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
                        <Spinner size="xl" color="orange.500" />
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
                            bg="orange.600"
                            color="white"
                            p={4}
                            _hover={{ bg: "orange.700" }}
                            size="lg"
                            onClick={() => setShowRegForm(true)}
                            borderRadius="lg"
                        >
                            <Icon as={LuPlus} />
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
                                    <Box colorPalette="orange" bg="colorPalette.subtle" px={5} py={3} borderBottom="1px solid" borderColor="colorPalette.muted">
                                        <Flex align="center" gap={2}>
                                            <Icon as={LuCircleAlert} color="orange.600" boxSize="16px" />
                                            <Text fontSize="xs" color="colorPalette.fg">
                                                <strong>Comentário do admin:</strong> &quot;{course.adminComment}&quot;
                                            </Text>
                                        </Flex>
                                    </Box>
                                )}
                                <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                    <Box flex="1" minW="200px">
                                        <Flex align="center" gap={2} mb={1}>
                                            <Text fontWeight="600" fontSize="sm">{course.title}</Text>
                                            <Badge colorPalette={statusColors[course.status]} fontSize="xs" px={2} borderRadius="lg">
                                                {statusLabels[course.status]}
                                            </Badge>
                                            {pendingByCourse[course.id] > 0 && (
                                                <Badge colorPalette="orange" fontSize="xs" px={2} borderRadius="lg">
                                                    {pendingByCourse[course.id]} pendente(s)
                                                </Badge>
                                            )}
                                        </Flex>
                                        {/* Shown in full: the text is capped at
                                            MAX_DESCRIPTION on input, so it cannot run away,
                                            and cutting it here hid what the author wrote. */}
                                        <Text fontSize="xs" color="fg.muted" whiteSpace="pre-wrap">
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
                                                <Button size="xs" variant="outline" px={4} py={2}>
                                                    <Icon as={LuEye} /> Ver
                                                </Button>
                                            </Link>
                                        )}

                                        {/* Edit Content — also while under review: waiting on an
                                            admin should not freeze the author out of their own course.
                                            Not offered at pending_registration, where no content stage
                                            exists yet. */}
                                        {(course.status === "draft" || course.status === "revision" || course.status === "approved" || course.status === "pending_review") && (
                                            <Link href={`/my-courses/${course.id}`}>
                                                <Button size="xs" variant="outline" colorPalette="orange" px={4} py={2}>
                                                    <Icon as={LuPencil} /> Editar Conteúdo
                                                </Button>
                                            </Link>
                                        )}

                                        {!course.isFree && pendingByCourse[course.id] > 0 && (
                                            <Link href={`/my-courses/${course.id}`}>
                                                <Button size="xs" colorPalette="orange">
                                                    Solicitações ({pendingByCourse[course.id]})
                                                </Button>
                                            </Link>
                                        )}

                                        {/* Edit Info — available in every state, including while
                                            the registration or the review is pending. */}
                                        {course.status !== "rejected" && (
                                            <Button
                                                size="xs"
                                                variant="outline"
                                                onClick={() => handleEdit(course)}
                                                px={4}
                                                py={2}
                                            >
                                                <Icon as={LuPencil} /> Editar Informações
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
                                                px={4}
                                                py={2}
                                            >
                                                <Icon as={LuSend} />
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
