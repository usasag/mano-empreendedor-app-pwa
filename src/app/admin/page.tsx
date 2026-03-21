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
} from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuShieldCheck,
    LuStore,
    LuBookOpen,
    LuUsers,
    LuSearch,
    LuEye,
    LuMessageCircle,
    LuClock,
    LuLifeBuoy,
    LuCalendarDays,
    LuFileText,
    LuHandshake,
} from "react-icons/lu";
import { useRequireRole } from "@/features/auth/hooks";
import {
    listAllStores,
    updateStoreStatus,
    listAllProductsAdmin,
    updateProductStatus,
} from "@/features/marketplace/services";
import { listAllCourses, updateCourseStatus } from "@/features/learn/services";
import {
    listTicketsForAdmin,
    updateTicketStatus,
    addTicketMessage,
} from "@/features/tickets/services";
import { listEvents, createEvent, updateEvent, deleteEvent, getEventRegistrations } from "@/features/events/services";
import { listResources, createResource, updateResource, deleteResource } from "@/features/resources/services";
import {
    listAllMentors,
    listAllMentorshipRequests,
    toggleMentorActive,
    updateMentorshipRequestStatus,
} from "@/features/mentorship/services";
import { collection, getDocs, query, orderBy, limit, doc, updateDoc, startAfter, QueryDocumentSnapshot } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toaster } from "@/components/ui/toaster";
import type { Store, Product } from "@/types/store";
import type { StoreStatus } from "@/types/store";
import type { Course, CourseStatus } from "@/types/course";
import type { UserProfile } from "@/types/user";
import type { SupportTicket, TicketStatus } from "@/types/ticket";
import type { Event } from "@/types/event";
import type { Resource } from "@/types/resource";
import type { MentorProfile, MentorshipRequest, MentorshipStatus } from "@/types/mentorship";
import { createLogger } from "@/lib/logger";
import { useColorMode } from "@/components/ui/color-mode";
import { IconType } from "react-icons/lib";
import { AdminRegistrationsTab } from "./components/AdminRegistrationsTab";
import { AdminReviewsTab } from "./components/AdminReviewsTab";
import { AdminProductsTab } from "./components/AdminProductsTab";
import { AdminUsersTab } from "./components/AdminUsersTab";
import { AdminStoresTab } from "./components/AdminStoresTab";
import { AdminCoursesTab } from "./components/AdminCoursesTab";
import { AdminTicketsTab } from "./components/AdminTicketsTab";
import { AdminEventsTab } from "./components/AdminEventsTab";
import { AdminResourcesTab } from "./components/AdminResourcesTab";
import { AdminMentorshipsTab } from "./components/AdminMentorshipsTab";

const log = createLogger("admin");

const MotionBox = motion.create(Box);

const storeStatusLabels: Record<StoreStatus, string> = {
    pending_registration: "Aguardando aprovação",
    draft: "Rascunho",
    pending_review: "Em Revisão",
    approved: "Aprovado",
    revision: "Revisão Solicitada",
    rejected: "Rejeitado",
};

const courseStatusLabels: Record<CourseStatus, string> = {
    pending_registration: "Aguardando aprovação",
    draft: "Rascunho",
    pending_review: "Em Revisão",
    approved: "Aprovado",
    revision: "Revisão Solicitada",
    rejected: "Rejeitado",
};

const productStatusLabels: Record<string, string> = {
    pending: "Pendente",
    approved: "Aprovado",
    rejected: "Rejeitado",
};

type AdminTab =
    | "registrations"
    | "reviews"
    | "stores"
    | "courses"
    | "products"
    | "tickets"
    | "events"
    | "resources"
    | "mentorships"
    | "users";

export default function AdminPage() {
    const { loading, initialized, profile } = useRequireRole(["administrador"]);
    useColorMode();
    const [activeTab, setActiveTab] = useState<AdminTab>("registrations");
    const [stores, setStores] = useState<Store[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [tickets, setTickets] = useState<SupportTicket[]>([]);
    const [events, setEvents] = useState<Event[]>([]);
    const [resources, setResources] = useState<Resource[]>([]);
    const [mentors, setMentors] = useState<MentorProfile[]>([]);
    const [mentorshipRequests, setMentorshipRequests] = useState<MentorshipRequest[]>([]);
    const [loadingData, setLoadingData] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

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
            const [storesData, coursesData, productsData, usersData, ticketsData, eventsData, resourcesData, mentorsData, mentorshipRequestsData] = await Promise.all([
                listAllStores(100),
                listAllCourses(100),
                listAllProductsAdmin(100),
                loadAllUsers(),
                listTicketsForAdmin(),
                listEvents(),
                listResources(),
                listAllMentors(200),
                listAllMentorshipRequests(300),
            ]);
            setStores(storesData);
            setCourses(coursesData);
            setProducts(productsData);
            setUsers(usersData);
            setTickets(ticketsData);
            setEvents(eventsData);
            setResources(resourcesData);
            setMentors(mentorsData);
            setMentorshipRequests(mentorshipRequestsData);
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
            toaster.success({ title: `Papel do usuário atualizado para ${role}.` });
        } catch (err) {
            log.error("Failed to update user role:", err);
            toaster.error({ title: "Erro ao atualizar papel do usuário." });
        }
    };

    // --- Ticket Actions ---
    const handleTicketStatus = async (ticketId: string, status: TicketStatus) => {
        try {
            await updateTicketStatus(ticketId, status, {
                uid: profile?.uid || "admin",
                displayName: profile?.displayName || "Administração",
            });
            setTickets((prev) => prev.map((ticket) => (ticket.id === ticketId ? { ...ticket, status } : ticket)));
            toaster.success({ title: "Status do ticket atualizado." });
        } catch (err) {
            log.error("Failed to update ticket status:", err);
            toaster.error({ title: "Erro ao atualizar ticket." });
        }
    };

    const handleTicketReply = async (ticketId: string, message: string) => {
        try {
            await addTicketMessage({
                ticketId,
                authorId: profile?.uid || "admin",
                authorName: profile?.displayName || "Administração",
                authorType: "administracao",
                message,
            });
            const ticketsData = await listTicketsForAdmin();
            setTickets(ticketsData);
            toaster.success({ title: "Resposta enviada com sucesso." });
        } catch (err) {
            log.error("Failed to reply ticket:", err);
            toaster.error({ title: "Erro ao enviar resposta do ticket." });
        }
    };

    // --- Events Actions ---
    const handleCreateEvent = async (data: Omit<Event, "id" | "createdAt" | "updatedAt">) => {
        try {
            await createEvent(data);
            setEvents(await listEvents());
            toaster.success({ title: "Evento criado com sucesso." });
        } catch (err) {
            log.error("Failed to create event:", err);
            toaster.error({ title: "Erro ao criar evento." });
        }
    };

    const handleUpdateEvent = async (eventId: string, data: Partial<Event>) => {
        try {
            await updateEvent(eventId, data);
            setEvents(await listEvents());
            toaster.success({ title: "Evento atualizado com sucesso." });
        } catch (err) {
            log.error("Failed to update event:", err);
            toaster.error({ title: "Erro ao atualizar evento." });
        }
    };

    const handleDeleteEvent = async (eventId: string) => {
        try {
            await deleteEvent(eventId);
            setEvents((prev) => prev.filter((event) => event.id !== eventId));
            toaster.success({ title: "Evento excluído com sucesso." });
        } catch (err) {
            log.error("Failed to delete event:", err);
            toaster.error({ title: "Erro ao excluir evento." });
        }
    };

    const handleFetchEventRegistrations = async (eventId: string): Promise<number> => {
        try {
            const registrations = await getEventRegistrations(eventId);
            return registrations.length;
        } catch (err) {
            log.error("Failed to fetch event registrations:", err);
            toaster.error({ title: "Erro ao carregar inscritos do evento." });
            return 0;
        }
    };

    // --- Resource Actions ---
    const handleCreateResource = async (data: Omit<Resource, "id" | "createdAt" | "updatedAt">) => {
        try {
            await createResource(data);
            setResources(await listResources());
            toaster.success({ title: "Recurso criado com sucesso." });
        } catch (err) {
            log.error("Failed to create resource:", err);
            toaster.error({ title: "Erro ao criar recurso." });
        }
    };

    const handleUpdateResource = async (resourceId: string, data: Partial<Resource>) => {
        try {
            await updateResource(resourceId, data);
            setResources(await listResources());
            toaster.success({ title: "Recurso atualizado com sucesso." });
        } catch (err) {
            log.error("Failed to update resource:", err);
            toaster.error({ title: "Erro ao atualizar recurso." });
        }
    };

    const handleDeleteResource = async (resourceId: string) => {
        try {
            await deleteResource(resourceId);
            setResources((prev) => prev.filter((resource) => resource.id !== resourceId));
            toaster.success({ title: "Recurso excluído com sucesso." });
        } catch (err) {
            log.error("Failed to delete resource:", err);
            toaster.error({ title: "Erro ao excluir recurso." });
        }
    };

    // --- Mentorship Actions ---
    const handleToggleMentorActive = async (userId: string, isActive: boolean) => {
        try {
            await toggleMentorActive(userId, isActive);
            setMentors((prev) => prev.map((mentor) => {
                if ((mentor.userId || mentor.id) !== userId) {
                    return mentor;
                }
                return { ...mentor, isActive };
            }));
            toaster.success({ title: `Mentor ${isActive ? "ativado" : "desativado"} com sucesso.` });
        } catch (err) {
            log.error("Failed to toggle mentor status:", err);
            toaster.error({ title: "Erro ao atualizar status do mentor." });
        }
    };

    const handleMentorshipRequestStatus = async (requestId: string, status: MentorshipStatus) => {
        try {
            await updateMentorshipRequestStatus(requestId, status);
            setMentorshipRequests((prev) => prev.map((request) => (
                request.id === requestId ? { ...request, status } : request
            )));
            toaster.success({ title: "Status da solicitação atualizado." });
        } catch (err) {
            log.error("Failed to update mentorship request:", err);
            toaster.error({ title: "Erro ao atualizar solicitação de mentoria." });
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
    const filteredStores = stores.filter((store) =>
        store.name.toLowerCase().includes(search) ||
        (store.owner?.displayName || "").toLowerCase().includes(search) ||
        (store.region || "").toLowerCase().includes(search)
    );
    const filteredCourses = courses.filter((course) =>
        course.title.toLowerCase().includes(search) ||
        (course.owner?.displayName || "").toLowerCase().includes(search) ||
        (course.level || "").toLowerCase().includes(search)
    );
    const filteredTickets = tickets.filter((ticket) =>
        ticket.title.toLowerCase().includes(search) ||
        ticket.requesterName.toLowerCase().includes(search) ||
        ticket.requesterEmail.toLowerCase().includes(search)
    );
    const filteredEvents = events.filter((event) =>
        event.title.toLowerCase().includes(search) ||
        event.location.toLowerCase().includes(search) ||
        event.category.toLowerCase().includes(search)
    );
    const filteredResources = resources.filter((resource) =>
        resource.title.toLowerCase().includes(search) ||
        resource.category.toLowerCase().includes(search)
    );
    const filteredMentors = mentors.filter((mentor) =>
        mentor.displayName.toLowerCase().includes(search) ||
        mentor.expertise.some((item) => item.toLowerCase().includes(search))
    );
    const filteredMentorshipRequests = mentorshipRequests.filter((request) =>
        (request.mentorName || "").toLowerCase().includes(search) ||
        (request.menteeName || "").toLowerCase().includes(search) ||
        request.message.toLowerCase().includes(search)
    );
    const filteredUsers = users.filter(
        (u) =>
            u.displayName?.toLowerCase().includes(search) ||
            u.email?.toLowerCase().includes(search)
    );

    const tabs: { key: AdminTab; label: string; icon: IconType; count: number; pending: number }[] = [
        { key: "registrations", label: "Solicitações", icon: LuClock, count: registrations.length, pending: registrations.length },
        { key: "reviews", label: "Revisões", icon: LuEye, count: reviews.length, pending: reviews.length },
        { key: "stores", label: "Lojas", icon: LuStore, count: filteredStores.length, pending: 0 },
        { key: "courses", label: "Cursos", icon: LuBookOpen, count: filteredCourses.length, pending: 0 },
        { key: "products", label: "Produtos", icon: LuStore, count: filteredProducts.length, pending: 0 },
        { key: "tickets", label: "Tickets", icon: LuLifeBuoy, count: filteredTickets.length, pending: filteredTickets.filter((ticket) => ticket.status === "aberto" || ticket.status === "em_analise").length },
        { key: "events", label: "Eventos", icon: LuCalendarDays, count: filteredEvents.length, pending: 0 },
        { key: "resources", label: "Recursos", icon: LuFileText, count: filteredResources.length, pending: 0 },
        { key: "mentorships", label: "Mentorias", icon: LuHandshake, count: filteredMentorshipRequests.length, pending: filteredMentorshipRequests.filter((request) => request.status === "pending").length },
        { key: "users", label: "Usuários", icon: LuUsers, count: users.length, pending: 0 },
    ];

    return (
        <Box pb="100px">
            {/* Header */}
            <Box
                bg="linear-gradient(135deg, #EF4444 0%, #DC2626 100%)"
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
                        Gerencie aprovações, conteúdo, suporte e comunidade da plataforma.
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
                    <Box overflowX="auto" pb={2}>
                        <Flex gap={3} minW="max-content" pr={2}>
                            {tabs.map((tab) => (
                                <Flex
                                    key={tab.key}
                                    as="button"
                                    direction="column"
                                    align="center"
                                    minW="140px"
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
                                    <Icon as={tab.icon} boxSize="20px" color="fg.muted" mb={2} />
                                    <Text fontWeight="800" fontSize="lg">{tab.count}</Text>
                                    <Text fontSize="xs" color="fg.muted">{tab.label}</Text>
                                    {tab.pending > 0 && (
                                        <Badge colorPalette="yellow" p={1} borderRadius="xl" mt={1} fontSize="xs">
                                            {tab.pending}
                                        </Badge>
                                    )}
                                </Flex>
                            ))}
                        </Flex>
                    </Box>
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
                    <Button variant="outline" size="sm" px={4} borderRadius="xl" onClick={loadData} loading={loadingData}>
                        Atualizar
                    </Button>
                </Flex>

                {/* Comment Modal (inline) */}
                {commentTarget && (
                    <Box bg="bg.surface" borderRadius="xl" boxShadow="md" p={5} mb={4} border="2px solid" borderColor="orange.200">
                        <Flex align="center" gap={2} mb={3}>
                            <Icon as={LuMessageCircle} color="orange.500" />
                            <Text fontWeight="600" fontSize="sm">
                                Solicitar Revisão — Comentário para o {commentTarget.type === "store" ? "vendedor" : "instrutor"}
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
                                Enviar Revisão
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

                        {/* ===== REGISTRATIONS TAB ===== */}
                        {activeTab === "registrations" && (
                            <AdminRegistrationsTab
                                registrations={registrations}
                                onStoreAction={handleStoreAction}
                                onCourseAction={handleCourseAction}
                            />
                        )}

                        {/* ===== REVIEWS TAB ===== */}
                        {activeTab === "reviews" && (
                            <AdminReviewsTab
                                reviews={reviews}
                                onStoreAction={handleStoreAction}
                                onCourseAction={handleCourseAction}
                                onRequestRevision={setCommentTarget}
                            />
                        )}

                        {/* ===== STORES TAB ===== */}
                        {activeTab === "stores" && (
                            <AdminStoresTab stores={filteredStores} onStoreAction={handleStoreAction} />
                        )}

                        {/* ===== COURSES TAB ===== */}
                        {activeTab === "courses" && (
                            <AdminCoursesTab courses={filteredCourses} onCourseAction={handleCourseAction} />
                        )}

                        {/* ===== PRODUCTS TAB ===== */}
                        {activeTab === "products" && (
                            <AdminProductsTab products={filteredProducts} onProductStatus={handleProductStatus} />
                        )}

                        {/* ===== TICKETS TAB ===== */}
                        {activeTab === "tickets" && (
                            <AdminTicketsTab
                                tickets={filteredTickets}
                                onUpdateStatus={handleTicketStatus}
                                onReply={handleTicketReply}
                            />
                        )}

                        {/* ===== EVENTS TAB ===== */}
                        {activeTab === "events" && (
                            <AdminEventsTab
                                events={filteredEvents}
                                onCreate={handleCreateEvent}
                                onUpdate={handleUpdateEvent}
                                onDelete={handleDeleteEvent}
                                onFetchRegistrations={handleFetchEventRegistrations}
                            />
                        )}

                        {/* ===== RESOURCES TAB ===== */}
                        {activeTab === "resources" && (
                            <AdminResourcesTab
                                resources={filteredResources}
                                onCreate={handleCreateResource}
                                onUpdate={handleUpdateResource}
                                onDelete={handleDeleteResource}
                            />
                        )}

                        {/* ===== MENTORSHIPS TAB ===== */}
                        {activeTab === "mentorships" && (
                            <AdminMentorshipsTab
                                mentors={filteredMentors}
                                requests={filteredMentorshipRequests}
                                onToggleMentorActive={handleToggleMentorActive}
                                onUpdateRequestStatus={handleMentorshipRequestStatus}
                            />
                        )}

                        {/* ===== USERS TAB ===== */}
                        {activeTab === "users" && (
                            <AdminUsersTab
                                users={filteredUsers}
                                hasMoreUsers={hasMoreUsers}
                                loadingMoreUsers={loadingMoreUsers}
                                showLoadMore={!searchTerm}
                                onUserRole={handleUserRole}
                                onLoadMoreUsers={loadMoreUsers}
                            />
                        )}
                    </Box>
                )}
            </Container>
        </Box>
    );
}
