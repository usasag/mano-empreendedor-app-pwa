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
    AspectRatio,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    checkVideoUrl,
    getYouTubeEmbedUrl,
    isYouTubeUrl,
    VIDEO_URL_HELP,
} from "@/features/learn/video-url";
import {
    LuArrowLeft,
    LuPlus,
    LuPencil,
    LuTrash2,
    LuGripVertical,
    LuVideo,
    LuSave,
    LuCircleAlert,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { useParams, useRouter } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import type { Course, CourseModule, Lesson, Enrollment, CourseMaterial } from "@/types";
import Link from "next/link";
import { createLogger } from "@/lib/logger";
import { getCourse, updateCourse, getCourseEnrollments, approveEnrollment, rejectEnrollment } from "@/features/learn/services";

const log = createLogger("course-editor");

const MotionBox = motion.create(Box);

/**
 * Shared look for the module/lesson editor fields.
 *
 * These sit on `bg.panel`, and with only the theme's default outline they read
 * as plain text — people could not tell there was anything to type into. A
 * surface colour that contrasts with the panel, a real border, and a focus ring
 * make them look like the inputs they are.
 */
const fieldStyles = {
    bg: "bg.surface",
    borderWidth: "1px",
    borderColor: "border.emphasized",
    borderRadius: "lg",
    px: 3,
    py: 2,
    _hover: { borderColor: "purple.400" },
    _focus: {
        borderColor: "purple.500",
        boxShadow: "0 0 0 1px var(--chakra-colors-purple-500)",
        outline: "none",
    },
    _placeholder: { color: "fg.muted" },
} as const;

function generateId(): string {
    return crypto.randomUUID();
}

export default function CourseEditorPage() {
    const params = useParams();
    const courseId = params?.courseId as string;
    const router = useRouter();
    const { user, loading: authLoading } = useAuthStore();

    const [course, setCourse] = useState<Course | null>(null);
    const [loadingCourse, setLoadingCourse] = useState(true);
    const [saving, setSaving] = useState(false);
    const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
    const [loadingEnrollments, setLoadingEnrollments] = useState(false);

    // Module being edited
    const [editingModuleIdx, setEditingModuleIdx] = useState<number | null>(null);
    const [moduleTitle, setModuleTitle] = useState("");
    const [moduleDesc, setModuleDesc] = useState("");

    // Lesson being edited
    const [editingLessonKey, setEditingLessonKey] = useState<string | null>(null); // "moduleIdx-lessonIdx"
    const [lessonTitle, setLessonTitle] = useState("");
    const [lessonDesc, setLessonDesc] = useState("");
    const [lessonVideoUrl, setLessonVideoUrl] = useState("");
    const [lessonDuration, setLessonDuration] = useState(0);
    const [lessonMaterials, setLessonMaterials] = useState("");

    // Validated with the same parser the player uses, so the editor can never
    // accept a link the lesson page will refuse.
    const videoUrlProblem = lessonVideoUrl.trim() ? checkVideoUrl(lessonVideoUrl) : null;
    const lessonVideoPreview =
        !videoUrlProblem && lessonVideoUrl.trim() && isYouTubeUrl(lessonVideoUrl)
            ? getYouTubeEmbedUrl(lessonVideoUrl, typeof window !== "undefined" ? window.location.origin : undefined)
            : null;

    useEffect(() => {
        if (!authLoading && !user) {
            router.push("/login");
        }
    }, [user, authLoading, router]);

    useEffect(() => {
        if (courseId && user) {
            loadCourse();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [courseId, user]);

    const loadCourse = async () => {
        setLoadingCourse(true);
        try {
            const data = await getCourse(courseId);
            if (data) {
                // Verify ownership
                if (data.instructorId !== user?.uid) {
                    toaster.error({ title: "Você não tem permissão para editar este curso." });
                    router.push("/my-courses");
                    return;
                }
                setCourse(data);
                await loadEnrollments();
            } else {
                toaster.error({ title: "Curso não encontrado." });
                router.push("/my-courses");
            }
        } catch (err) {
            log.error("Failed to load course:", err);
            toaster.error({ title: "Erro ao carregar curso." });
        } finally {
            setLoadingCourse(false);
        }
    };

    const loadEnrollments = async () => {
        setLoadingEnrollments(true);
        try {
            const data = await getCourseEnrollments(courseId);
            setEnrollments(data);
        } catch (err) {
            log.error("Failed to load enrollments:", err);
        } finally {
            setLoadingEnrollments(false);
        }
    };

    const handleApproveEnrollment = async (enrollmentId: string) => {
        try {
            await approveEnrollment(courseId, enrollmentId);
            await loadEnrollments();
            toaster.success({ title: "Matrícula aprovada." });
        } catch (err) {
            log.error("Failed to approve enrollment:", err);
            toaster.error({ title: "Erro ao aprovar matrícula." });
        }
    };

    const handleRejectEnrollment = async (enrollmentId: string) => {
        try {
            await rejectEnrollment(courseId, enrollmentId);
            await loadEnrollments();
            toaster.success({ title: "Matrícula rejeitada." });
        } catch (err) {
            log.error("Failed to reject enrollment:", err);
            toaster.error({ title: "Erro ao rejeitar matrícula." });
        }
    };

    const saveCourse = async (updatedModules: CourseModule[]) => {
        if (!course) return;
        setSaving(true);
        try {
            await updateCourse(course.id, { modules: updatedModules });
            setCourse({ ...course, modules: updatedModules });
            toaster.success({ title: "Conteúdo salvo!" });
        } catch (err) {
            log.error("Failed to save course:", err);
            toaster.error({ title: "Erro ao salvar." });
        } finally {
            setSaving(false);
        }
    };

    // Module operations
    const addModule = () => {
        if (!course) return;
        const newModule: CourseModule = {
            id: generateId(),
            title: "Novo Módulo",
            description: "",
            order: course.modules.length + 1,
            lessons: [],
        };
        const updatedModules = [...course.modules, newModule];
        saveCourse(updatedModules);
    };

    const updateModule = (idx: number) => {
        if (!course) return;
        const updatedModules = course.modules.map((m, i) =>
            i === idx ? { ...m, title: moduleTitle, description: moduleDesc } : m
        );
        saveCourse(updatedModules);
        setEditingModuleIdx(null);
    };

    const removeModule = (idx: number) => {
        if (!course) return;
        if (!confirm("Excluir este modulo e todas suas aulas?")) return;
        const updatedModules = course.modules
            .filter((_, i) => i !== idx)
            .map((m, i) => ({ ...m, order: i + 1 }));
        saveCourse(updatedModules);
    };

    // Lesson operations
    const addLesson = (moduleIdx: number) => {
        if (!course) return;
        const newLesson: Lesson = {
            id: generateId(),
            title: "Nova Aula",
            description: "",
            videoUrl: "",
            duration: 0,
            order: course.modules[moduleIdx].lessons.length + 1,
            materials: [],
            rating_avg: 0,
            rating_count: 0,
        };
        const updatedModules = course.modules.map((m, i) =>
            i === moduleIdx ? { ...m, lessons: [...m.lessons, newLesson] } : m
        );
        saveCourse(updatedModules);
    };

    const updateLesson = (moduleIdx: number, lessonIdx: number) => {
        if (!course) return;
        // Refuse to store a link the player cannot open. Saving it would push
        // the failure onto every student instead of the one person who can fix it.
        if (videoUrlProblem) {
            toaster.error({
                title: "Link do vídeo inválido",
                description: VIDEO_URL_HELP[videoUrlProblem],
            });
            return;
        }
        const updatedModules = course.modules.map((m, mi) =>
            mi === moduleIdx
                ? {
                      ...m,
                      lessons: m.lessons.map((l, li) =>
                          li === lessonIdx
                              ? {
                                    ...l,
                                    title: lessonTitle,
                                    description: lessonDesc,
                                    videoUrl: lessonVideoUrl,
                                    duration: lessonDuration,
                                    materials: lessonMaterials ? [{
                                        id: generateId(),
                                        title: "Material",
                                        type: "external_link" as const,
                                        url: lessonMaterials,
                                    }] : [],
                                }
                              : l
                      ),
                  }
                : m
        );
        saveCourse(updatedModules);
        setEditingLessonKey(null);
    };

    const removeLesson = (moduleIdx: number, lessonIdx: number) => {
        if (!course) return;
        if (!confirm("Excluir esta aula?")) return;
        const updatedModules = course.modules.map((m, mi) =>
            mi === moduleIdx
                ? {
                      ...m,
                      lessons: m.lessons
                          .filter((_, li) => li !== lessonIdx)
                          .map((l, i) => ({ ...l, order: i + 1 })),
                  }
                : m
        );
        saveCourse(updatedModules);
    };

    if (authLoading || loadingCourse) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="purple.500" />
            </Flex>
        );
    }

    if (!course) return null;

    const totalLessons = course.modules.reduce((acc, m) => acc + m.lessons.length, 0);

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
                    <Link href="/my-courses">
                        <Button variant="ghost" color="whiteAlpha.800" _hover={{ bg: "whiteAlpha.200" }} mb={4} px={4}>
                            <Icon as={LuArrowLeft} />
                            Voltar
                        </Button>
                    </Link>
                    <Text fontSize="2xl" fontWeight="800" mb={1}>
                        {course.title}
                    </Text>
                    <Flex gap={3} flexWrap="wrap">
                        <Badge colorPalette="whiteAlpha" fontSize="xs" px={2} py={1}>
                            {course.modules.length} {course.modules.length === 1 ? "módulo" : "módulos"}
                        </Badge>
                        <Badge colorPalette="whiteAlpha" fontSize="xs" px={2} py={1}>
                            {totalLessons} aulas
                        </Badge>
                        <Badge colorPalette="whiteAlpha" fontSize="xs" textTransform="capitalize" px={2} py={1}>
                            {course.level}
                        </Badge>
                    </Flex>
                </Container>
            </Box>

            <Container px={4} maxW="container.lg" mt="-30px" position="relative" zIndex={1}>
                {!course.isFree && (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" mb={4} overflow="hidden">
                        <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                            <Text fontWeight="700">Solicitações de matrícula ({enrollments.filter((item) => item.status === "pending_payment").length})</Text>
                            <Text fontSize="xs" color="fg.muted">Aprove ou rejeite manualmente as matrículas pagas após confirmação.</Text>
                        </Box>
                        <Box px={5} py={4}>
                            {loadingEnrollments ? (
                                <Text color="fg.muted" fontSize="sm">Carregando solicitações...</Text>
                            ) : enrollments.filter((item) => item.status === "pending_payment").length === 0 ? (
                                <Text color="fg.muted" fontSize="sm">Nenhuma solicitação pendente no momento.</Text>
                            ) : (
                                <Flex direction="column" gap={3}>
                                    {enrollments
                                        .filter((item) => item.status === "pending_payment")
                                        .map((enrollment) => (
                                            <Flex key={enrollment.id} justify="space-between" align="center" gap={3} wrap="wrap" p={3} border="1px solid" borderColor="border.default" borderRadius="lg">
                                                <Box>
                                                    <Text fontSize="sm" fontWeight="600">{enrollment.userId}</Text>
                                                    <Text fontSize="xs" color="fg.muted">Status: aguardando pagamento</Text>
                                                </Box>
                                                <Flex gap={2}>
                                                    <Button size="sm" colorPalette="green" px={4} py={2} borderRadius="xl" onClick={() => handleApproveEnrollment(enrollment.id)}>
                                                        Aprovar
                                                    </Button>
                                                    <Button size="sm" variant="outline" colorPalette="red" px={4} py={2} borderRadius="xl" onClick={() => handleRejectEnrollment(enrollment.id)}>
                                                        Rejeitar
                                                    </Button>
                                                </Flex>
                                            </Flex>
                                        ))}
                                </Flex>
                            )}
                        </Box>
                    </Box>
                )}

                {/* Add Module Button */}
                <Flex justify="flex-end" mb={4}>
                    <Button
                        bg="purple.600"
                        color="white"
                        _hover={{ bg: "purple.700" }}
                        size="sm"
                        gap="8px"
                        onClick={addModule}
                        loading={saving}
                        px={4}
                        py={2}
                        borderRadius="lg"
                        mt={12}
                    >
                        <Icon as={LuPlus} />
                        Adicionar Módulo
                    </Button>
                </Flex>

                {course.modules.length === 0 ? (
                    <MotionBox
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        bg="bg.surface"
                        borderRadius="xl"
                        boxShadow="sm"
                        p={10}
                        textAlign="center"
                    >
                        <Text fontSize="lg" fontWeight="bold" mb={2}>
                            Nenhum módulo ainda
                        </Text>
                        <Text color="fg.muted" mb={4}>
                            Adicione módulos e aulas para construir o conteúdo do seu curso.
                        </Text>
                        <Button
                            bg="purple.600"
                            color="white"
                            _hover={{ bg: "purple.700" }}
                            gap="8px"
                            onClick={addModule}
                        >
                            <Icon as={LuPlus} />
                            Primeiro Módulo
                        </Button>
                    </MotionBox>
                ) : (
                    course.modules
                        .sort((a, b) => a.order - b.order)
                        .map((module, moduleIdx) => (
                            <MotionBox
                                key={module.id}
                                initial={{ opacity: 0, y: 20 }}
                                animate={{ opacity: 1, y: 0 }}
                                transition={{ delay: moduleIdx * 0.05 }}
                                bg="bg.surface"
                                borderRadius="xl"
                                boxShadow="sm"
                                mb={4}
                                overflow="hidden"
                            >
                                {/* Module Header */}
                                <Flex
                                    px={5}
                                    py={4}
                                    bg="bg.panel"
                                    borderBottom="1px solid"
                                    borderColor="border.default"
                                    align="center"
                                    gap={3}
                                >
                                    <Icon as={LuGripVertical} color="fg.muted" cursor="grab" />
                                    {editingModuleIdx === moduleIdx ? (
                                        <Flex flex="1" direction="column" gap={2}>
                                            <Input
                                                value={moduleTitle}
                                                onChange={(e) => setModuleTitle(e.target.value)}
                                                size="sm"
                                                fontWeight="600"
                                                {...fieldStyles}
                                            />
                                            <Input
                                                value={moduleDesc}
                                                onChange={(e) => setModuleDesc(e.target.value)}
                                                size="sm"
                                                placeholder="Descrição do módulo"
                                                {...fieldStyles}
                                            />
                                            <Flex gap={2}>
                                                <Button size="xs" bg="purple.600" color="white" _hover={{ bg: "purple.700" }} px={4} py={2} gap="6px" onClick={() => updateModule(moduleIdx)}>
                                                    <Icon as={LuSave} />Salvar
                                                </Button>
                                                <Button size="xs" variant="outline" px={4} py={2} onClick={() => setEditingModuleIdx(null)}>
                                                    Cancelar
                                                </Button>
                                            </Flex>
                                        </Flex>
                                    ) : (
                                        <>
                                            <Box flex="1">
                                                <Text fontWeight="700" fontSize="sm">
                                                    Módulo {moduleIdx + 1}: {module.title}
                                                </Text>
                                                {module.description && (
                                                    <Text fontSize="xs" color="fg.muted">{module.description}</Text>
                                                )}
                                                <Text fontSize="xs" color="fg.muted">
                                                    {module.lessons.length} aulas
                                                </Text>
                                            </Box>
                                            <Flex gap={2}>
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    onClick={() => {
                                                        setEditingModuleIdx(moduleIdx);
                                                        setModuleTitle(module.title);
                                                        setModuleDesc(module.description || "");
                                                    }}
                                                >
                                                    <Icon as={LuPencil} />
                                                </Button>
                                                <Button
                                                    size="xs"
                                                    variant="outline"
                                                    colorPalette="red"
                                                    onClick={() => removeModule(moduleIdx)}
                                                >
                                                    <Icon as={LuTrash2} />
                                                </Button>
                                            </Flex>
                                        </>
                                    )}
                                </Flex>

                                {/* Lessons */}
                                {module.lessons
                                    .sort((a, b) => a.order - b.order)
                                    .map((lesson, lessonIdx) => {
                                        const lessonKey = `${moduleIdx}-${lessonIdx}`;
                                        const isEditing = editingLessonKey === lessonKey;

                                        return (
                                            <Box key={lesson.id}>
                                                {isEditing ? (
                                                    <Box px={5} py={4} bg="bg.panel">
                                                        <Flex direction="column" gap={3}>
                                                            <Input
                                                                value={lessonTitle}
                                                                onChange={(e) => setLessonTitle(e.target.value)}
                                                                placeholder="Título da aula"
                                                                size="sm"
                                                                {...fieldStyles}
                                                            />
                                                            <Textarea
                                                                value={lessonDesc}
                                                                onChange={(e) => setLessonDesc(e.target.value)}
                                                                placeholder="Descrição da aula"
                                                                size="sm"
                                                                rows={2}
                                                                {...fieldStyles}
                                                            />
                                                            <Input
                                                                value={lessonVideoUrl}
                                                                onChange={(e) => setLessonVideoUrl(e.target.value)}
                                                                placeholder="URL do vídeo (YouTube ou link direto)"
                                                                size="sm"
                                                                {...fieldStyles}
                                                                borderColor={videoUrlProblem ? "red.500" : fieldStyles.borderColor}
                                                            />

                                                            {/* An invalid link used to surface only to students, as a broken
                                                                player. Catching it here, with the exact steps to get a good
                                                                one, keeps the problem where it can be fixed. */}
                                                            {videoUrlProblem && (
                                                                <Flex align="flex-start" gap={2} mt={-1}>
                                                                    <Icon as={LuCircleAlert} boxSize="14px" color="red.500" mt="2px" flexShrink={0} />
                                                                    <Text fontSize="xs" color="red.500">
                                                                        {VIDEO_URL_HELP[videoUrlProblem]}
                                                                    </Text>
                                                                </Flex>
                                                            )}

                                                            {/* Seeing the actual video is the only real proof it works. */}
                                                            {lessonVideoPreview && (
                                                                <Box>
                                                                    <Text fontSize="xs" color="fg.muted" mb={1}>
                                                                        Pré-visualização — confirme se é o vídeo certo:
                                                                    </Text>
                                                                    <AspectRatio ratio={16 / 9} maxW="360px" borderRadius="lg" overflow="hidden">
                                                                        <iframe
                                                                            src={lessonVideoPreview}
                                                                            title="Pré-visualização da aula"
                                                                            allow="accelerometer; clipboard-write; encrypted-media; picture-in-picture"
                                                                            allowFullScreen
                                                                            style={{ width: "100%", height: "100%", border: 0 }}
                                                                        />
                                                                    </AspectRatio>
                                                                </Box>
                                                            )}
                                                            <Flex align="center" gap={2}>
                                                                <Text fontSize="xs" color="fg.muted">Duração (min):</Text>
                                                                <Input
                                                                    type="number"
                                                                    value={lessonDuration}
                                                                    onChange={(e) => setLessonDuration(parseInt(e.target.value) || 0)}
                                                                    size="sm"
                                                                    w="100px"
                                                                    {...fieldStyles}
                                                                />
                                                            </Flex>
                                                            <Input
                                                                value={lessonMaterials}
                                                                onChange={(e) => setLessonMaterials(e.target.value)}
                                                                placeholder="Material (URL,PDF,DOC)"
                                                                size="sm"
                                                                {...fieldStyles}
                                                            />
                                                            <Flex gap={2}>
                                                                <Button size="xs" bg="purple.600" color="white" _hover={{ bg: "purple.700" }} px={4} py={2} gap="6px" onClick={() => updateLesson(moduleIdx, lessonIdx)}>
                                                                    <Icon as={LuSave} />Salvar
                                                                </Button>
                                                                <Button size="xs" variant="outline" px={4} py={2} onClick={() => setEditingLessonKey(null)}>
                                                                    Cancelar
                                                                </Button>
                                                            </Flex>
                                                        </Flex>
                                                    </Box>
                                                ) : (
                                                    <Flex px={5} py={3} align="center" gap={3}>
                                                        <Icon as={LuGripVertical} color="fg.muted" cursor="grab" boxSize="14px" />
                                                        <Icon
                                                            as={LuVideo}
                                                            color={lesson.videoUrl ? "purple.500" : "fg.muted"}
                                                            boxSize="16px"
                                                        />
                                                        <Box flex="1">
                                                            <Text fontSize="sm" fontWeight="500">
                                                                {lessonIdx + 1}. {lesson.title}
                                                            </Text>
                                                            {lesson.duration > 0 && (
                                                                <Text fontSize="xs" color="fg.muted">
                                                                    {lesson.duration} min
                                                                </Text>
                                                            )}
                                                        </Box>
                                                        <Flex gap={1}>
                                                            <Button
                                                                size="xs"
                                                                variant="ghost"
                                                                minW="44px"
                                                                minH="44px"
                                                                aria-label="Editar aula"
                                                                onClick={() => {
                                                                    setEditingLessonKey(lessonKey);
                                                                    setLessonTitle(lesson.title);
                                                                    setLessonDesc(lesson.description || "");
                                                                    setLessonVideoUrl(lesson.videoUrl || "");
                                                                    setLessonDuration(lesson.duration || 0);
                                                                    const firstMaterial = lesson.materials?.[0];
                                                                    const materialUrl = typeof firstMaterial === "string" ? firstMaterial : (firstMaterial as CourseMaterial | undefined)?.url || "";
                                                                    setLessonMaterials(materialUrl);
                                                                }}
                                                            >
                                                                <Icon as={LuPencil} boxSize="14px" />
                                                            </Button>
                                                            <Button
                                                                size="xs"
                                                                variant="ghost"
                                                                color="red.400"
                                                                minW="44px"
                                                                minH="44px"
                                                                aria-label="Remover aula"
                                                                onClick={() => removeLesson(moduleIdx, lessonIdx)}
                                                            >
                                                                <Icon as={LuTrash2} boxSize="14px" />
                                                            </Button>
                                                        </Flex>
                                                    </Flex>
                                                )}
                                                {lessonIdx < module.lessons.length - 1 && <Separator mx={5} />}
                                            </Box>
                                        );
                                    })}

                                {/* Add Lesson Button */}
                                <Box px={5} py={3} borderTop="1px solid" borderColor="border.default">
                                    <Button
                                        variant="outline"
                                        size="sm"
                                        colorPalette="purple"
                                        px={4}
                                        gap="6px"
                                        onClick={() => addLesson(moduleIdx)}
                                    >
                                        <Icon as={LuPlus} />
                                        Adicionar Aula
                                    </Button>
                                </Box>
                            </MotionBox>
                        ))
                )}
            </Container>
        </Box>
    );
}
