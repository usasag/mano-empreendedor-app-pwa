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
    Separator,
    Input,
    Textarea,
    Image,
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuShieldCheck,
    LuStore,
    LuBookOpen,
    LuUsers,
    LuCheck,
    LuX,
    LuSearch,
    LuEye,
    LuMessageCircle,
    LuClock,
    LuPhone,
    LuMail,
    LuUser,
    LuCircleAlert,
} from "react-icons/lu";
import { useRequireRole } from "@/features/auth/hooks";
import {
    listAllStores,
    updateStoreStatus,
    listAllProductsAdmin,
    updateProductStatus,
} from "@/features/marketplace/services";
import { listAllCourses, updateCourseStatus } from "@/features/learn/services";
import { collection, getDocs, query, orderBy, limit, doc, updateDoc, startAfter, QueryDocumentSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toaster } from "@/components/ui/toaster";
import type { Store, Product } from "@/types/store";
import type { StoreStatus } from "@/types/store";
import type { Course, CourseStatus } from "@/types/course";
import type { UserProfile } from "@/types/user";
import Link from "next/link";
import { createLogger } from "@/lib/logger";
import { useColorMode } from "@/components/ui/color-mode";

const log = createLogger("admin");

const MotionBox = motion.create(Box);

const storeStatusColors: Record<StoreStatus, string> = {
    pending_registration: "blue",
    draft: "gray",
    pending_review: "yellow",
    approved: "green",
    revision: "orange",
    rejected: "red",
};

const storeStatusLabels: Record<StoreStatus, string> = {
    pending_registration: "Aguardando Aprovacao",
    draft: "Rascunho",
    pending_review: "Em Revisao",
    approved: "Aprovado",
    revision: "Revisao Solicitada",
    rejected: "Rejeitado",
};

const courseStatusColors: Record<CourseStatus, string> = {
    pending_registration: "blue",
    draft: "gray",
    pending_review: "yellow",
    approved: "green",
    revision: "orange",
    rejected: "red",
};

const courseStatusLabels: Record<CourseStatus, string> = {
    pending_registration: "Aguardando Aprovacao",
    draft: "Rascunho",
    pending_review: "Em Revisao",
    approved: "Aprovado",
    revision: "Revisao Solicitada",
    rejected: "Rejeitado",
};

const productStatusLabels: Record<string, string> = {
    pending: "Pendente",
    approved: "Aprovado",
    rejected: "Rejeitado",
};

const productStatusColors: Record<string, string> = {
    pending: "yellow",
    approved: "green",
    rejected: "red",
};

type AdminTab = "registrations" | "reviews" | "products" | "users";

export default function AdminPage() {
    const { loading, initialized, profile } = useRequireRole(["administrador"]);
    const { colorMode } = useColorMode();
    const [activeTab, setActiveTab] = useState<AdminTab>("registrations");
    const [stores, setStores] = useState<Store[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [loadingData, setLoadingData] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    const selectStyle = {
        padding: "4px 8px",
        borderRadius: "6px",
        border: "1px solid var(--chakra-colors-border-default, #e2e8f0)",
        fontSize: "12px",
        background: "var(--chakra-colors-bg-surface, white)",
        colorScheme: colorMode as "light" | "dark",
    };

    // Admin comment state for revision requests
    const [commentTarget, setCommentTarget] = useState<{ id: string; type: "store" | "course" } | null>(null);
    const [adminComment, setAdminComment] = useState("");

    // User pagination state
    const USERS_PER_PAGE = 20;
    const [userLastDoc, setUserLastDoc] = useState<QueryDocumentSnapshot | null>(null);
    const [hasMoreUsers, setHasMoreUsers] = useState(true);
    const [loadingMoreUsers, setLoadingMoreUsers] = useState(false);

    useEffect(() => {
        if (initialized && !loading && profile?.role === "administrador") {
            loadData();
        }
    // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [initialized, loading, profile]);

    const loadData = async () => {
        setLoadingData(true);
        try {
            const [storesData, coursesData, productsData, usersData] = await Promise.all([
                listAllStores(100),
                listAllCourses(100),
                listAllProductsAdmin(100),
                loadAllUsers(),
            ]);
            setStores(storesData);
            setCourses(coursesData);
            setProducts(productsData);
            setUsers(usersData);
        } catch (err) {
            log.error("Failed to load admin data:", err);
            toaster.error({ title: "Erro ao carregar dados." });
        } finally {
            setLoadingData(false);
        }
    };

    const loadAllUsers = async (): Promise<UserProfile[]> => {
        const q = query(collection(db, "users"), orderBy("createdAt", "desc"), limit(USERS_PER_PAGE));
        const snap = await getDocs(q);
        if (snap.docs.length < USERS_PER_PAGE) {
            setHasMoreUsers(false);
        } else {
            setHasMoreUsers(true);
        }
        if (snap.docs.length > 0) {
            setUserLastDoc(snap.docs[snap.docs.length - 1]);
        }
        return snap.docs.map((d) => ({ uid: d.id, ...d.data() })) as UserProfile[];
    };

    const loadMoreUsers = async () => {
        if (!userLastDoc || !hasMoreUsers) return;
        setLoadingMoreUsers(true);
        try {
            const q = query(
                collection(db, "users"),
                orderBy("createdAt", "desc"),
                startAfter(userLastDoc),
                limit(USERS_PER_PAGE)
            );
            const snap = await getDocs(q);
            const newUsers = snap.docs.map((d) => ({ uid: d.id, ...d.data() })) as UserProfile[];
            setUsers((prev) => [...prev, ...newUsers]);
            if (snap.docs.length < USERS_PER_PAGE) {
                setHasMoreUsers(false);
            }
            if (snap.docs.length > 0) {
                setUserLastDoc(snap.docs[snap.docs.length - 1]);
            }
        } catch (err) {
            log.error("Failed to load more users:", err);
        } finally {
            setLoadingMoreUsers(false);
        }
    };

    // --- Store Actions ---
    const handleStoreAction = async (storeId: string, status: StoreStatus, comment?: string) => {
        try {
            await updateStoreStatus(storeId, status, comment);
            setStores((prev) =>
                prev.map((s) => (s.id === storeId ? { ...s, status, adminComment: comment || s.adminComment } : s))
            );
            setCommentTarget(null);
            setAdminComment("");
            toaster.success({ title: `Loja ${storeStatusLabels[status].toLowerCase()}.` });
        } catch (err) {
            log.error("Failed to update store status:", err);
            toaster.error({ title: "Erro ao atualizar status da loja." });
        }
    };

    // --- Course Actions ---
    const handleCourseAction = async (courseId: string, status: CourseStatus, comment?: string) => {
        try {
            await updateCourseStatus(courseId, status, comment);
            setCourses((prev) =>
                prev.map((c) => (c.id === courseId ? { ...c, status, adminComment: comment || c.adminComment } : c))
            );
            setCommentTarget(null);
            setAdminComment("");
            toaster.success({ title: `Curso ${courseStatusLabels[status].toLowerCase()}.` });
        } catch (err) {
            log.error("Failed to update course status:", err);
            toaster.error({ title: "Erro ao atualizar status do curso." });
        }
    };

    // --- Product Actions ---
    const handleProductStatus = async (storeId: string, productId: string, status: Product["status"]) => {
        try {
            await updateProductStatus(storeId, productId, status);
            setProducts((prev) =>
                prev.map((p) => (p.id === productId ? { ...p, status } : p))
            );
            toaster.success({ title: `Produto ${productStatusLabels[status]?.toLowerCase() || status}.` });
        } catch (err) {
            log.error("Failed to update product status:", err);
            toaster.error({ title: "Erro ao atualizar status do produto." });
        }
    };

    // --- User Actions ---
    const handleUserRole = async (uid: string, role: string) => {
        try {
            const docRef = doc(db, "users", uid);
            await updateDoc(docRef, { role });
            setUsers((prev) =>
                prev.map((u) => (u.uid === uid ? { ...u, role: role as UserProfile["role"] } : u))
            );
            toaster.success({ title: `Papel do usuario atualizado para ${role}.` });
        } catch (err) {
            log.error("Failed to update user role:", err);
            toaster.error({ title: "Erro ao atualizar papel do usuario." });
        }
    };

    if (loading || !initialized) {
        return (
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    // --- Filtered Data ---
    const search = searchTerm.toLowerCase();

    // Stage 1: Registration applications
    const pendingRegStores = stores.filter((s) => s.status === "pending_registration");
    const pendingRegCourses = courses.filter((c) => c.status === "pending_registration");
    const registrations = [
        ...pendingRegStores.map((s) => ({ ...s, _type: "store" as const })),
        ...pendingRegCourses.map((c) => ({ ...c, _type: "course" as const })),
    ].filter((item) => {
        const name = item._type === "store" ? (item as Store).name : (item as Course).title;
        return name.toLowerCase().includes(search);
    });

    // Stage 2: Review submissions
    const reviewStores = stores.filter((s) => s.status === "pending_review");
    const reviewCourses = courses.filter((c) => c.status === "pending_review");
    const reviews = [
        ...reviewStores.map((s) => ({ ...s, _type: "store" as const })),
        ...reviewCourses.map((c) => ({ ...c, _type: "course" as const })),
    ].filter((item) => {
        const name = item._type === "store" ? (item as Store).name : (item as Course).title;
        return name.toLowerCase().includes(search);
    });

    const filteredProducts = products.filter((p) =>
        p.title.toLowerCase().includes(search)
    );
    const filteredUsers = users.filter(
        (u) =>
            u.displayName?.toLowerCase().includes(search) ||
            u.email?.toLowerCase().includes(search)
    );

    const tabs: { key: AdminTab; label: string; icon: any; count: number; pending: number }[] = [
        { key: "registrations", label: "Solicitacoes", icon: LuClock, count: registrations.length, pending: registrations.length },
        { key: "reviews", label: "Revisoes", icon: LuEye, count: reviews.length, pending: reviews.length },
        { key: "products", label: "Produtos", icon: LuStore, count: products.length, pending: 0 },
        { key: "users", label: "Usuarios", icon: LuUsers, count: users.length, pending: 0 },
    ];

    // --- Owner Info Component ---
    const OwnerInfo = ({ owner }: { owner?: { displayName?: string; email?: string; phone?: string; photoURL?: string } }) => (
        <Flex
            bg="bg.panel"
            p={3}
            borderRadius="lg"
            gap={3}
            align="center"
            border="1px solid"
            borderColor="border.default"
        >
            {owner?.photoURL ? (
                <Image
                    src={owner.photoURL}
                    alt={owner.displayName || ""}
                    boxSize="40px"
                    borderRadius="full"
                    objectFit="cover"
                />
            ) : (
                <Flex
                    boxSize="40px"
                    borderRadius="full"
                    bg="bg.panel"
                    align="center"
                    justify="center"
                >
                    <Icon as={LuUser} color="fg.muted" boxSize="20px" />
                </Flex>
            )}
            <Box flex="1">
                <Text fontSize="sm" fontWeight="600">{owner?.displayName || "Sem nome"}</Text>
                <Flex gap={3} flexWrap="wrap">
                    {owner?.email && (
                        <Flex align="center" gap={1}>
                            <Icon as={LuMail} boxSize="12px" color="fg.muted" />
                            <Text fontSize="xs" color="fg.muted">{owner.email}</Text>
                        </Flex>
                    )}
                    {owner?.phone && (
                        <Flex align="center" gap={1}>
                            <Icon as={LuPhone} boxSize="12px" color="fg.muted" />
                            <Text fontSize="xs" color="fg.muted">{owner.phone}</Text>
                        </Flex>
                    )}
                </Flex>
            </Box>
        </Flex>
    );

    return (
        <Box pb="100px">
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, var(--chakra-colors-brand-error) 0%, var(--chakra-colors-brand-error-dark) 100%)"
                color="white"
                pt={8}
                pb={14}
                px={4}
                borderRadius={{ base: "0 0 28px 28px", md: "0 0 32px 32px" }}
            >
                <Container maxW="container.xl">
                    <Flex align="center" gap={3} mb={2}>
                        <Icon as={LuShieldCheck} boxSize="28px" />
                        <Text fontSize="2xl" fontWeight="800">
                            Painel Administrativo
                        </Text>
                    </Flex>
                    <Text fontSize="sm" opacity={0.85}>
                        Gerencie solicitacoes, revisoes, produtos e usuarios da plataforma.
                    </Text>
                </Container>
            </Box>

            <Container maxW="container.xl" mt="-30px" position="relative" zIndex={1}>
                {/* Stats */}
                <MotionBox
                    initial={{ opacity: 0, y: 20 }}
                    animate={{ opacity: 1, y: 0 }}
                    bg="bg.surface"
                    borderRadius="xl"
                    boxShadow="sm"
                    p={4}
                    mb={6}
                >
                    <SimpleGrid columns={{ base: 2, md: 4 }} gap={4}>
                        {tabs.map((tab) => (
                            <Flex
                                key={tab.key}
                                as="button"
                                direction="column"
                                align="center"
                                p={4}
                                borderRadius="lg"
                                bg={activeTab === tab.key ? "brand.primary/10" : "transparent"}
                                border={activeTab === tab.key ? "2px solid" : "2px solid transparent"}
                                borderColor={activeTab === tab.key ? "brand.primary" : "transparent"}
                                cursor="pointer"
                                onClick={() => setActiveTab(tab.key)}
                                transition="all 0.15s"
                                _hover={{ bg: "bg.panel" }}
                            >
                                <Icon as={tab.icon} boxSize="24px" color="fg.muted" mb={2} />
                                <Text fontWeight="800" fontSize="xl">{tab.count}</Text>
                                <Text fontSize="xs" color="fg.muted">{tab.label}</Text>
                                {tab.pending > 0 && (
                                    <Badge colorPalette="yellow" padding={2} borderRadius="xl" mt={1} fontSize="xs">
                                        {tab.pending} {tab.pending === 1 ? "pendente" : "pendentes"}
                                    </Badge>
                                )}
                            </Flex>
                        ))}
                    </SimpleGrid>
                </MotionBox>

                {/* Search */}
                <Flex mb={4} gap={3} align="center">
                    <Box position="relative" flex="1">
                        <Icon as={LuSearch} position="absolute" left={3} top="50%" transform="translateY(-50%)" color="fg.muted" boxSize="18px" />
                        <Input
                            pl={10}
                            placeholder="Buscar..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            borderRadius="xl"
                            bg="bg.surface"
                        />
                    </Box>
                    <Button variant="outline" size="sm" padding={4} borderRadius="xl" onClick={loadData} loading={loadingData}>
                        Atualizar
                    </Button>
                </Flex>

                {/* Comment Modal (inline) */}
                {commentTarget && (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="md" p={5} mb={4} border="2px solid" borderColor="orange.200">
                        <Flex align="center" gap={2} mb={3}>
                            <Icon as={LuMessageCircle} color="orange.500" />
                            <Text fontWeight="600" fontSize="sm">
                                Solicitar Revisao — Comentario para o {commentTarget.type === "store" ? "vendedor" : "instrutor"}
                            </Text>
                        </Flex>
                        <Textarea
                            value={adminComment}
                            onChange={(e) => setAdminComment(e.target.value)}
                            placeholder="Descreva o que precisa ser alterado ou melhorado..."
                            borderRadius="lg"
                            rows={3}
                            mb={3}
                        />
                        <Flex gap={3}>
                            <Button
                                variant="outline"
                                size="sm"
                                onClick={() => { setCommentTarget(null); setAdminComment(""); }}
                            >
                                Cancelar
                            </Button>
                            <Button
                                size="sm"
                                bg="orange.500"
                                color="white"
                                _hover={{ bg: "orange.600" }}
                                onClick={() => {
                                    if (commentTarget.type === "store") {
                                        handleStoreAction(commentTarget.id, "revision", adminComment);
                                    } else {
                                        handleCourseAction(commentTarget.id, "revision", adminComment);
                                    }
                                }}
                            >
                                Enviar Revisao
                            </Button>
                        </Flex>
                    </Box>
                )}

                {loadingData ? (
                    <Flex justify="center" py={20}>
                        <Spinner size="xl" color="brand.primary" />
                    </Flex>
                ) : (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" overflow="hidden">

                        {/* ===== REGISTRATIONS TAB (Stage 1) ===== */}
                        {activeTab === "registrations" && (
                            <Box>
                                <Box px={5} py={4} bg="blue.50" borderBottom="1px solid" borderColor="blue.100">
                                    <Flex align="center" gap={2}>
                                        <Icon as={LuClock} color="blue.600" />
                                        <Text fontWeight="700" color="blue.800">
                                            Solicitacoes de Registro ({registrations.length})
                                        </Text>
                                    </Flex>
                                    <Text fontSize="xs" color="blue.600" mt={1}>
                                        Novas solicitacoes de lojas e cursos aguardando aprovacao inicial.
                                    </Text>
                                </Box>
                                {registrations.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhuma solicitacao pendente.</Text>
                                ) : (
                                    registrations.map((item, idx) => {
                                        const isStore = item._type === "store";
                                        const name = isStore ? (item as Store).name : (item as Course).title;
                                        const goal = isStore ? (item as Store).goal : (item as Course).goal;
                                        const categories = isStore ? (item as Store).categories : (item as Course).categories;
                                        const ownerRef = isStore ? (item as Store).owner : (item as Course).owner;
                                        const id = isStore ? (item as Store).id : (item as Course).id;

                                        return (
                                            <Box key={id}>
                                                <Box px={5} py={4}>
                                                    <Flex align="center" gap={2} mb={3}>
                                                        <Icon as={isStore ? LuStore : LuBookOpen} boxSize="18px" color={isStore ? "brand.primary" : "purple.500"} />
                                                        <Text fontWeight="700" fontSize="sm">{name}</Text>
                                                        <Badge padding={1} borderRadius="xl" colorPalette={isStore ? "blue" : "purple"} fontSize="xs">
                                                            {isStore ? "Loja" : "Curso"}
                                                        </Badge>
                                                    </Flex>

                                                    {/* Owner Info */}
                                                    <OwnerInfo owner={ownerRef} />

                                                    {/* Registration details */}
                                                    <Box mt={3} p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                                                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>Objetivo:</Text>
                                                        <Text fontSize="sm" mb={2}>{goal || "Não informado"}</Text>
                                                        <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>Categorias:</Text>
                                                        <Flex gap={1} flexWrap="wrap">
                                                            {categories?.map((cat) => (
                                                                <Badge key={cat} fontSize="xs" padding={2} borderRadius="xl" colorPalette="gray">{cat}</Badge>
                                                            ))}
                                                        </Flex>
                                                    </Box>

                                                    {/* Actions */}
                                                    <Flex gap={2} mt={3}>
                                                        <Button
                                                            size="sm"
                                                            bg="green.500"
                                                            color="white"
                                                            padding={2}
                                                            borderRadius="xl"
                                                            _hover={{ bg: "green.600" }}
                                                            onClick={() => {
                                                                if (isStore) {
                                                                    handleStoreAction(id, "draft");
                                                                } else {
                                                                    handleCourseAction(id, "draft");
                                                                }
                                                            }}
                                                        >
                                                            <Icon as={LuCheck} mr={2} /> Aprovar para Rascunho
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            bg="red.500"
                                                            color="white"
                                                            borderRadius="xl"
                                                            padding={2}
                                                            _hover={{ bg: "red.600" }}
                                                            onClick={() => {
                                                                if (isStore) {
                                                                    handleStoreAction(id, "rejected");
                                                                } else {
                                                                    handleCourseAction(id, "rejected");
                                                                }
                                                            }}
                                                        >
                                                            <Icon as={LuX} mr={2} /> Rejeitar
                                                        </Button>
                                                    </Flex>
                                                </Box>
                                                {idx < registrations.length - 1 && <Separator />}
                                            </Box>
                                        );
                                    })
                                )}
                            </Box>
                        )}

                        {/* ===== REVIEWS TAB (Stage 2) ===== */}
                        {activeTab === "reviews" && (
                            <Box>
                                <Box px={5} py={4} bg="yellow.50" borderBottom="1px solid" borderColor="yellow.100">
                                    <Flex align="center" gap={2}>
                                        <Icon as={LuEye} color="yellow.700" />
                                        <Text fontWeight="700" color="yellow.800">
                                            Revisao Final ({reviews.length})
                                        </Text>
                                    </Flex>
                                    <Text fontSize="xs" color="yellow.600" mt={1}>
                                        Lojas e cursos preenchidos aguardando aprovacao final.
                                    </Text>
                                </Box>
                                {reviews.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhuma revisao pendente.</Text>
                                ) : (
                                    reviews.map((item, idx) => {
                                        const isStore = item._type === "store";
                                        const store = isStore ? (item as Store) : null;
                                        const course = !isStore ? (item as Course) : null;
                                        const name = store ? store.name : course!.title;
                                        const id = store ? store.id : course!.id;

                                        return (
                                            <Box key={id}>
                                                <Box px={5} py={4}>
                                                    <Flex align="center" gap={2} mb={3}>
                                                        <Icon as={isStore ? LuStore : LuBookOpen} boxSize="18px" color={isStore ? "brand.primary" : "purple.500"} />
                                                        <Text fontWeight="700" fontSize="sm">{name}</Text>
                                                        <Badge p={1} colorPalette={isStore ? "blue" : "purple"} fontSize="xs">
                                                            {isStore ? "Loja" : "Curso"}
                                                        </Badge>
                                                    </Flex>

                                                    {/* Owner Info */}
                                                    <OwnerInfo owner={store?.owner || course?.owner} />

                                                    {/* Content summary */}
                                                    <Box mt={3} p={3} bg="bg.panel" borderRadius="lg" border="1px solid" borderColor="border.default">
                                                        {store && (
                                                            <>
                                                                <Text fontSize="xs" color="fg.muted">
                                                                    <strong>Descricao:</strong> {store.description || "Não preenchida"}
                                                                </Text>
                                                                <Text fontSize="xs" color="fg.muted">
                                                                    <strong>Regiao:</strong> {store.region || "Não informada"} | <strong>WhatsApp:</strong> {store.whatsappPhone || "Não informado"}
                                                                </Text>
                                                                <Text fontSize="xs" color="fg.muted">
                                                                    <strong>Categorias:</strong> {store.categories?.join(", ") || "Nenhuma"}
                                                                </Text>
                                                            </>
                                                        )}
                                                        {course && (
                                                            <>
                                                                <Text fontSize="xs" color="fg.muted">
                                                                    <strong>Descricao:</strong> {course.description || "Não preenchida"}
                                                                </Text>
                                                                <Text fontSize="xs" color="fg.muted">
                                                                    <strong>Nivel:</strong> {course.level} | <strong>Modulos:</strong> {course.modules?.length || 0} | <strong>Alunos:</strong> {course.enrollmentCount || 0}
                                                                </Text>
                                                                <Text fontSize="xs" color="fg.muted">
                                                                    <strong>Categorias:</strong> {course.categories?.join(", ") || "Nenhuma"}
                                                                </Text>
                                                            </>
                                                        )}
                                                    </Box>

                                                    {/* Actions */}
                                                    <Flex gap={2} mt={3} flexWrap="wrap">
                                                        {isStore && (
                                                            <Link href={`/marketplace/${id}`}>
                                                                <Button size="sm" variant="outline">
                                                                    <Icon as={LuEye} mr={2} /> Ver Loja
                                                                </Button>
                                                            </Link>
                                                        )}
                                                        {!isStore && (
                                                            <Link href={`/learn/${id}`}>
                                                                <Button size="sm" variant="outline">
                                                                    <Icon as={LuEye} mr={2} /> Ver Curso
                                                                </Button>
                                                            </Link>
                                                        )}
                                                        <Button
                                                            size="sm"
                                                            bg="green.500"
                                                            color="white"
                                                            _hover={{ bg: "green.600" }}
                                                            onClick={() => {
                                                                if (isStore) {
                                                                    handleStoreAction(id, "approved");
                                                                } else {
                                                                    handleCourseAction(id, "approved");
                                                                }
                                                            }}
                                                        >
                                                            <Icon as={LuCheck} mr={2} /> Aprovar
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            bg="orange.500"
                                                            color="white"
                                                            _hover={{ bg: "orange.600" }}
                                                            onClick={() => setCommentTarget({ id, type: isStore ? "store" : "course" })}
                                                        >
                                                            <Icon as={LuMessageCircle} mr={2} /> Solicitar Revisao
                                                        </Button>
                                                        <Button
                                                            size="sm"
                                                            bg="red.500"
                                                            color="white"
                                                            padding={2}
                                                            _hover={{ bg: "red.600" }}
                                                            onClick={() => {
                                                                if (isStore) {
                                                                    handleStoreAction(id, "rejected");
                                                                } else {
                                                                    handleCourseAction(id, "rejected");
                                                                }
                                                            }}
                                                        >
                                                            <Icon as={LuX} mr={2} /> Rejeitar
                                                        </Button>
                                                    </Flex>
                                                </Box>
                                                {idx < reviews.length - 1 && <Separator />}
                                            </Box>
                                        );
                                    })
                                )}
                            </Box>
                        )}

                        {/* ===== PRODUCTS TAB ===== */}
                        {activeTab === "products" && (
                            <Box>
                                <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                                    <Text fontWeight="700">Produtos ({filteredProducts.length})</Text>
                                </Box>
                                {filteredProducts.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhum produto encontrado.</Text>
                                ) : (
                                    filteredProducts.map((product, idx) => (
                                        <Box key={product.id}>
                                            <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                                <Box flex="1" minW="200px">
                                                    <Flex align="center" gap={2}>
                                                        <Text fontWeight="600" fontSize="sm">{product.title}</Text>
                                                        <Badge p={1} colorPalette={productStatusColors[product.status]} fontSize="xs">
                                                            {productStatusLabels[product.status]}
                                                        </Badge>
                                                    </Flex>
                                                    <Text fontSize="xs" color="fg.muted">
                                                        Loja: {product.storeName} | R$ {product.price?.toFixed(2)}
                                                    </Text>
                                                </Box>
                                                <Flex gap={2}>
                                                    {product.status !== "approved" && (
                                                        <Button
                                                            size="xs"
                                                            bg="green.500"
                                                            color="white"
                                                            _hover={{ bg: "green.600" }}
                                                            onClick={() => handleProductStatus(product.storeId, product.id, "approved")}
                                                        >
                                                            <Icon as={LuCheck} mr={2} /> Aprovar
                                                        </Button>
                                                    )}
                                                    {product.status !== "rejected" && (
                                                        <Button
                                                            size="xs"
                                                            bg="red.500"
                                                            padding={2}
                                                            color="white"
                                                            _hover={{ bg: "red.600" }}
                                                            onClick={() => handleProductStatus(product.storeId, product.id, "rejected")}
                                                        >
                                                            <Icon as={LuX} mr={2} /> Rejeitar
                                                        </Button>
                                                    )}
                                                </Flex>
                                            </Flex>
                                            {idx < filteredProducts.length - 1 && <Separator />}
                                        </Box>
                                    ))
                                )}
                            </Box>
                        )}

                        {/* ===== USERS TAB ===== */}
                        {activeTab === "users" && (
                            <Box>
                                <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                                    <Text fontWeight="700">Usuarios ({filteredUsers.length})</Text>
                                </Box>
                                {filteredUsers.length === 0 ? (
                                    <Text p={8} textAlign="center" color="fg.muted">Nenhum usuario encontrado.</Text>
                                ) : (
                                    filteredUsers.map((u, idx) => (
                                        <Box key={u.uid}>
                                            <Flex px={5} py={4} align="center" gap={4} flexWrap="wrap">
                                                <Box flex="1" minW="200px">
                                                    <Text fontWeight="600" fontSize="sm">{u.displayName || "Sem nome"}</Text>
                                                    <Text fontSize="xs" color="fg.muted">
                                                        {u.email} | {u.region || "Sem regiao"}
                                                    </Text>
                                                </Box>
                                                <Flex gap={2} align="center">
                                                    <Badge p={1} colorPalette="blue" fontSize="xs" textTransform="capitalize">
                                                        {u.role}
                                                    </Badge>
                                                    <select
                                                        value={u.role}
                                                        onChange={(e) => handleUserRole(u.uid, e.target.value)}
                                                        style={selectStyle}
                                                    >
                                                        <option value="membro">Membro</option>
                                                        <option value="vendedor">Vendedor</option>
                                                        <option value="instrutor">Instrutor</option>
                                                        <option value="moderador">Moderador</option>
                                                        <option value="administrador">Administrador</option>
                                                    </select>
                                                </Flex>
                                            </Flex>
                                            {idx < filteredUsers.length - 1 && <Separator />}
                                        </Box>
                                    ))
                                )}
                                {hasMoreUsers && !searchTerm && (
                                    <Flex justify="center" py={4} borderTop="1px solid" borderColor="border.default">
                                        <Button
                                            variant="outline"
                                            size="sm"
                                            onClick={loadMoreUsers}
                                            loading={loadingMoreUsers}
                                            loadingText="Carregando..."
                                        >
                                            Carregar mais
                                        </Button>
                                    </Flex>
                                )}
                            </Box>
                        )}
                    </Box>
                )}
            </Container>
        </Box>
    );
}
