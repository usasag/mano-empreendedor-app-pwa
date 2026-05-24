"use client";

export const dynamic = "force-dynamic";

import { Suspense, useEffect, useState } from "react";
import {
    Box,
    Container,
    Flex,
    Text,
    Button,
    Icon,
    Spinner,
    Input,
    Textarea,
} from "@chakra-ui/react";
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
    LuHistory,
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
import { listTutorials, createTutorial, updateTutorial, deleteTutorial } from "@/features/tutorials/services";
import { listPlatforms, createPlatform, updatePlatform, deletePlatform } from "@/features/platforms/services";
import {
    listAllMentors,
    listAllMentorshipRequests,
    toggleMentorActive,
} from "@/features/mentorship/services";
import { collection, getDocs, query, orderBy, limit, doc, updateDoc, startAfter, QueryDocumentSnapshot, arrayUnion } from "firebase/firestore";
import { db } from "@/lib/firebase";
import { toaster } from "@/components/ui/toaster";
import type { Store, Product } from "@/types/store";
import type { StoreStatus } from "@/types/store";
import type { Course, CourseStatus } from "@/types/course";
import type { UserProfile } from "@/types/user";
import type { SupportTicket, TicketStatus } from "@/types/ticket";
import type { Event } from "@/types/event";
import type { Resource } from "@/types/resource";
import type { Tutorial } from "@/types/tutorial";
import type { Platform } from "@/types/platform";
import type { MentorProfile, MentorshipRequest } from "@/types/mentorship";
import { createLogger } from "@/lib/logger";
import { useColorMode } from "@/components/ui/color-mode";
import { IconType } from "react-icons/lib";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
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
import { AdminTutorialsTab } from "./components/AdminTutorialsTab";
import { AdminPlatformsTab } from "./components/AdminPlatformsTab";
import { AdminSecondaryNav, type AdminNavItem } from "./components/AdminSecondaryNav";
import { AdminRecentActivityTab, type AdminActivityItem } from "./components/AdminRecentActivityTab";
import { AdminRejectionModal } from "./components/AdminRejectionModal";

interface AuditLogRaw {
    action?: string;
    entityType?: string;
    entityId?: string;
    entityName?: string;
    metadata?: Record<string, unknown>;
    context?: {
        userId?: string;
        userEmail?: string;
        source?: string;
    };
    timestamp?: { toDate?: () => Date };
}

const log = createLogger("admin");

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
    | "tutorials"
    | "platforms"
    | "mentorships"
    | "recent_activity"
    | "users";

const ADMIN_TAB_KEYS: AdminTab[] = [
    "registrations",
    "reviews",
    "stores",
    "courses",
    "products",
    "tickets",
    "events",
    "resources",
    "tutorials",
    "platforms",
    "mentorships",
    "recent_activity",
    "users",
];

function parseAdminTab(value: string | null): AdminTab {
    if (!value) return "registrations";
    return ADMIN_TAB_KEYS.includes(value as AdminTab) ? (value as AdminTab) : "registrations";
}

function parsePeriodDays(value: string | null): 7 | 30 | 90 {
    if (value === "7") return 7;
    if (value === "90") return 90;
    return 30;
}

function parsePage(value: string | null): number {
    const parsed = Number(value || "1");
    if (!Number.isFinite(parsed) || parsed < 1) return 1;
    return Math.floor(parsed);
}

function AdminPageInner() {
    const { loading, initialized, profile } = useRequireRole(["administrador"]);
    useColorMode();
    const router = useRouter();
    const pathname = usePathname();
    const searchParams = useSearchParams();
    const [activeTab, setActiveTab] = useState<AdminTab>(parseAdminTab(searchParams.get("tab")));
    const [activityPeriodDays, setActivityPeriodDays] = useState<7 | 30 | 90>(parsePeriodDays(searchParams.get("activityPeriod")));
    const [activityActionFilter, setActivityActionFilter] = useState<string>(searchParams.get("activityAction") || "");
    const [activityEntityFilter, setActivityEntityFilter] = useState<string>(searchParams.get("activityEntity") || "");
    const [activityApprovalPage, setActivityApprovalPage] = useState<number>(parsePage(searchParams.get("activityApprovalPage")));
    const [activityGeneralPage, setActivityGeneralPage] = useState<number>(parsePage(searchParams.get("activityGeneralPage")));
    const [stores, setStores] = useState<Store[]>([]);
    const [courses, setCourses] = useState<Course[]>([]);
    const [products, setProducts] = useState<Product[]>([]);
    const [users, setUsers] = useState<UserProfile[]>([]);
    const [tickets, setTickets] = useState<SupportTicket[]>([]);
    const [events, setEvents] = useState<Event[]>([]);
    const [resources, setResources] = useState<Resource[]>([]);
    const [tutorials, setTutorials] = useState<Tutorial[]>([]);
    const [platforms, setPlatforms] = useState<Platform[]>([]);
    const [mentors, setMentors] = useState<MentorProfile[]>([]);
    const [mentorshipRequests, setMentorshipRequests] = useState<MentorshipRequest[]>([]);
    const [recentActivities, setRecentActivities] = useState<AdminActivityItem[]>([]);
    const [approvalActivities, setApprovalActivities] = useState<AdminActivityItem[]>([]);
    const [loadingData, setLoadingData] = useState(false);
    const [searchTerm, setSearchTerm] = useState("");

    // Admin comment state for revision requests
    const [commentTarget, setCommentTarget] = useState<{ id: string; type: "store" | "course" } | null>(null);
    const [adminComment, setAdminComment] = useState("");

    // Rejection modal state
    const [rejectionTarget, setRejectionTarget] = useState<{
        id: string;
        type: "store" | "course" | "product";
        name: string;
        storeId?: string; // for products
    } | null>(null);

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

    useEffect(() => {
        const tab = parseAdminTab(searchParams.get("tab"));
        setActiveTab(tab);
        setActivityPeriodDays(parsePeriodDays(searchParams.get("activityPeriod")));
        setActivityActionFilter(searchParams.get("activityAction") || "");
        setActivityEntityFilter(searchParams.get("activityEntity") || "");
        setActivityApprovalPage(parsePage(searchParams.get("activityApprovalPage")));
        setActivityGeneralPage(parsePage(searchParams.get("activityGeneralPage")));
    }, [searchParams]);

    const updateUrlParams = (changes: Record<string, string | null | undefined>) => {
        const params = new URLSearchParams(searchParams.toString());
        Object.entries(changes).forEach(([key, value]) => {
            if (!value) {
                params.delete(key);
            } else {
                params.set(key, value);
            }
        });
        const next = params.toString() ? `${pathname}?${params.toString()}` : pathname;
        router.replace(next);
    };

    const handleTabSelect = (tab: AdminTab) => {
        if (tab !== "reviews" && commentTarget) {
            setCommentTarget(null);
            setAdminComment("");
        }
        setActiveTab(tab);
        const params = new URLSearchParams(searchParams.toString());
        if (tab === "registrations") {
            params.delete("tab");
        } else {
            params.set("tab", tab);
        }
        const next = params.toString() ? `${pathname}?${params.toString()}` : pathname;
        router.replace(next);
    };

    useEffect(() => {
        if (activeTab !== "reviews" && commentTarget) {
            setCommentTarget(null);
            setAdminComment("");
        }
    }, [activeTab, commentTarget]);

    const handleActivityPeriodChange = (value: 7 | 30 | 90) => {
        setActivityPeriodDays(value);
        setActivityApprovalPage(1);
        setActivityGeneralPage(1);
        updateUrlParams({
            activityPeriod: String(value),
            activityApprovalPage: "1",
            activityGeneralPage: "1",
        });
    };

    const handleActivityActionChange = (value: string) => {
        setActivityActionFilter(value);
        setActivityApprovalPage(1);
        setActivityGeneralPage(1);
        updateUrlParams({
            activityAction: value || null,
            activityApprovalPage: "1",
            activityGeneralPage: "1",
        });
    };

    const handleActivityEntityChange = (value: string) => {
        setActivityEntityFilter(value);
        setActivityApprovalPage(1);
        setActivityGeneralPage(1);
        updateUrlParams({
            activityEntity: value || null,
            activityApprovalPage: "1",
            activityGeneralPage: "1",
        });
    };

    const handleActivityApprovalPageChange = (value: number) => {
        setActivityApprovalPage(value);
        updateUrlParams({ activityApprovalPage: String(value) });
    };

    const handleActivityGeneralPageChange = (value: number) => {
        setActivityGeneralPage(value);
        updateUrlParams({ activityGeneralPage: String(value) });
    };

    const loadData = async () => {
        setLoadingData(true);
        try {
            const [storesData, coursesData, productsData, usersData, ticketsData, eventsData, resourcesData, tutorialsData, platformsData, mentorsData, mentorshipRequestsData] = await Promise.all([
                listAllStores(100),
                listAllCourses(100),
                listAllProductsAdmin(100),
                loadAllUsers(),
                listTicketsForAdmin(),
                listEvents(),
                listResources(),
                listTutorials(),
                listPlatforms(),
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
            setTutorials(tutorialsData);
            setPlatforms(platformsData);
            setMentors(mentorsData);
            setMentorshipRequests(mentorshipRequestsData);
            await loadRecentActivities();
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
            const previousStore = stores.find((item) => item.id === storeId);
            await updateStoreStatus(storeId, status, comment);
            setStores((prev) =>
                prev.map((s) => (s.id === storeId ? { ...s, status, adminComment: comment || s.adminComment } : s))
            );
            const action = status === "approved"
                ? "STORE_APPROVED"
                : status === "rejected"
                    ? "STORE_REJECTED"
                    : status === "revision"
                        ? "STORE_REVISION_REQUESTED"
                        : "STORE_STATUS_UPDATED";

            await log.audit({
                action,
                entityType: "store",
                entityId: storeId,
                metadata: {
                    status,
                    previousStatus: previousStore?.status || null,
                    newStatus: status,
                    reason: comment || null,
                },
                context: {
                    userId: profile?.uid,
                    userEmail: profile?.email,
                    userRole: profile?.role,
                    region: profile?.region,
                },
            });

            setCommentTarget(null);
            setAdminComment("");
            await loadRecentActivities();
            toaster.success({ title: `Loja ${storeStatusLabels[status].toLowerCase()}.` });
        } catch (err) {
            log.error("Failed to update store status:", err);
            toaster.error({ title: "Erro ao atualizar status da loja." });
        }
    };

    // --- Course Actions ---
    const handleCourseAction = async (courseId: string, status: CourseStatus, comment?: string) => {
        try {
            const previousCourse = courses.find((item) => item.id === courseId);
            await updateCourseStatus(courseId, status, comment);
            setCourses((prev) =>
                prev.map((c) => (c.id === courseId ? { ...c, status, adminComment: comment || c.adminComment } : c))
            );
            const action = status === "approved"
                ? "COURSE_APPROVED"
                : status === "rejected"
                    ? "COURSE_REJECTED"
                    : status === "revision"
                        ? "COURSE_REVISION_REQUESTED"
                        : "COURSE_STATUS_UPDATED";

            await log.audit({
                action,
                entityType: "course",
                entityId: courseId,
                metadata: {
                    status,
                    previousStatus: previousCourse?.status || null,
                    newStatus: status,
                    reason: comment || null,
                },
                context: {
                    userId: profile?.uid,
                    userEmail: profile?.email,
                    userRole: profile?.role,
                    region: profile?.region,
                },
            });

            setCommentTarget(null);
            setAdminComment("");
            await loadRecentActivities();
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

    // --- Rejection Modal Handlers ---
    const handleRequestRejection = (id: string, type: "store" | "course" | "product", name: string, storeId?: string) => {
        setRejectionTarget({ id, type, name, storeId });
    };

    const handleConfirmRejection = async (reason: string) => {
        if (!rejectionTarget) return;
        const { id, type, storeId } = rejectionTarget;

        if (type === "store") {
            await handleStoreAction(id, "rejected", reason);
        } else if (type === "course") {
            await handleCourseAction(id, "rejected", reason);
        } else if (type === "product" && storeId) {
            await updateProductStatus(storeId, id, "rejected");
            setProducts((prev) =>
                prev.map((p) => (p.id === id ? { ...p, status: "rejected" as Product["status"], adminComment: reason } : p))
            );
            toaster.success({ title: "Produto rejeitado." });
        }

        setRejectionTarget(null);
    };

    // --- User Actions ---
    const handleUserRole = async (uid: string, role: string) => {
        try {
            const docRef = doc(db, "users", uid);

            if (role === "vendedor" || role === "instrutor") {
                await updateDoc(docRef, {
                    interests: arrayUnion(role),
                });
                setUsers((prev) =>
                    prev.map((u) => {
                        if (u.uid !== uid) return u;
                        const interests = u.interests || [];
                        return interests.includes(role)
                            ? u
                            : { ...u, interests: [...interests, role] };
                    })
                );
                toaster.success({ title: `${role === "vendedor" ? "Vendedor" : "Instrutor"} adicionado aos interesses do usuário.` });
                return;
            }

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

    // --- Tutorial Actions ---
    const handleCreateTutorial = async (data: Omit<Tutorial, "id" | "createdAt" | "updatedAt">) => {
        try {
            await createTutorial(data);
            setTutorials(await listTutorials());
            toaster.success({ title: "Tutorial criado com sucesso." });
        } catch (err) {
            log.error("Failed to create tutorial:", err);
            toaster.error({ title: "Erro ao criar tutorial." });
        }
    };

    const handleUpdateTutorial = async (tutorialId: string, data: Partial<Tutorial>) => {
        try {
            await updateTutorial(tutorialId, data);
            setTutorials(await listTutorials());
            toaster.success({ title: "Tutorial atualizado com sucesso." });
        } catch (err) {
            log.error("Failed to update tutorial:", err);
            toaster.error({ title: "Erro ao atualizar tutorial." });
        }
    };

    const handleDeleteTutorial = async (tutorialId: string) => {
        try {
            await deleteTutorial(tutorialId);
            setTutorials((prev) => prev.filter((t) => t.id !== tutorialId));
            toaster.success({ title: "Tutorial excluído com sucesso." });
        } catch (err) {
            log.error("Failed to delete tutorial:", err);
            toaster.error({ title: "Erro ao excluir tutorial." });
        }
    };

    // --- Platform Actions ---
    const handleCreatePlatform = async (data: Omit<Platform, "id" | "createdAt" | "updatedAt">) => {
        try {
            await createPlatform(data);
            setPlatforms(await listPlatforms());
            toaster.success({ title: "Plataforma criada com sucesso." });
        } catch (err) {
            log.error("Failed to create platform:", err);
            toaster.error({ title: "Erro ao criar plataforma." });
        }
    };

    const handleUpdatePlatform = async (platformId: string, data: Partial<Platform>) => {
        try {
            await updatePlatform(platformId, data);
            setPlatforms(await listPlatforms());
            toaster.success({ title: "Plataforma atualizada com sucesso." });
        } catch (err) {
            log.error("Failed to update platform:", err);
            toaster.error({ title: "Erro ao atualizar plataforma." });
        }
    };

    const handleDeletePlatform = async (platformId: string) => {
        try {
            await deletePlatform(platformId);
            setPlatforms((prev) => prev.filter((p) => p.id !== platformId));
            toaster.success({ title: "Plataforma excluída com sucesso." });
        } catch (err) {
            log.error("Failed to delete platform:", err);
            toaster.error({ title: "Erro ao excluir plataforma." });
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

    const loadRecentActivities = async () => {
        try {
            const snapshot = await getDocs(
                query(collection(db, "audit_logs"), orderBy("timestamp", "desc"), limit(300))
            );

            const parsed = snapshot.docs.map((docSnap) => {
                const data = docSnap.data() as AuditLogRaw;
                const metadata = data.metadata || {};
                return {
                    id: docSnap.id,
                    action: data.action || "UNKNOWN",
                    entityType: data.entityType || "unknown",
                    entityId: data.entityId || "",
                    entityName: data.entityName || undefined,
                    status: typeof metadata.status === "string" ? metadata.status : undefined,
                    reason: typeof metadata.reason === "string" ? metadata.reason : undefined,
                    fromStatus: typeof metadata.previousStatus === "string" ? metadata.previousStatus : undefined,
                    toStatus: typeof metadata.newStatus === "string"
                        ? metadata.newStatus
                        : typeof metadata.status === "string"
                            ? metadata.status
                            : undefined,
                    actor: data.context?.userEmail || data.context?.userId,
                    source: data.context?.source,
                    timestamp: data.timestamp?.toDate?.() || null,
                    rawMetadata: metadata,
                    rawContext: data.context,
                } as AdminActivityItem;
            });

            const approvalActions = new Set([
                "STORE_APPROVED",
                "STORE_REJECTED",
                "STORE_REVISION_REQUESTED",
                "COURSE_APPROVED",
                "COURSE_REJECTED",
                "COURSE_REVISION_REQUESTED",
                "STORE_STATUS_UPDATED",
                "COURSE_STATUS_UPDATED",
            ]);

            const approvalItems = parsed
                .filter((item) => approvalActions.has(item.action))
                .map((item) => {
                    if (item.status) return item;
                    if (item.action.includes("APPROVED")) return { ...item, status: "approved" };
                    if (item.action.includes("REJECTED")) return { ...item, status: "rejected" };
                    if (item.action.includes("REVISION")) return { ...item, status: "revision" };
                    return item;
                });

            const generalActions = new Set([
                "STORE_CREATED",
                "STORE_SUBMITTED",
                "COURSE_CREATED",
                "COURSE_SUBMITTED",
                "USER_REGISTERED",
                "EVENT_CREATED",
                "RESOURCE_CREATED",
                "MENTORSHIP_REQUESTED",
            ]);

            const generalItems = parsed.filter((item) => generalActions.has(item.action));

            setApprovalActivities(approvalItems);
            setRecentActivities(generalItems);
        } catch (err) {
            log.error("Failed to load recent activities:", err);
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
        { key: "tutorials", label: "Tutoriais", icon: LuBookOpen, count: tutorials.length, pending: 0 },
        { key: "platforms", label: "Plataformas", icon: LuStore, count: platforms.length, pending: 0 },
        { key: "mentorships", label: "Mentorias", icon: LuHandshake, count: filteredMentorshipRequests.length, pending: filteredMentorshipRequests.filter((request) => request.status === "pending").length },
        { key: "recent_activity", label: "Atividade Recente", icon: LuHistory, count: recentActivities.length, pending: approvalActivities.filter((item) => item.status === "rejected" || item.status === "revision").length },
        { key: "users", label: "Usuários", icon: LuUsers, count: users.length, pending: 0 },
    ];

    const navigationItems: AdminNavItem[] = tabs;
    const notificationCount = tabs.reduce((acc, item) => acc + item.pending, 0);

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

            <Container maxW="container.2xl" mt="-30px" position="relative" zIndex={1}>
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
                            p={4}
                            rows={3}
                            mb={3}
                        />
                        <Flex gap={3}>
                            <Button
                                variant="outline"
                                size="sm"
                                borderRadius="lg"
                                px={3}
                                onClick={() => { setCommentTarget(null); setAdminComment(""); }}
                            >
                                Cancelar
                            </Button>
                            <Button
                                size="sm"
                                bg="orange.500"
                                color="white"
                                borderRadius="lg"
                                px={3}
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
                    <Flex align="start" gap={4} direction={{ base: "column", lg: "row" }}>
                        <Box w={{ base: "full", lg: "290px" }} position={{ lg: "sticky" }} top={{ lg: "88px" }}>
                            <AdminSecondaryNav
                                title="Navegação do admin"
                                items={navigationItems}
                                activeKey={activeTab}
                                notificationCount={notificationCount}
                                onSelect={(key) => handleTabSelect(key as AdminTab)}
                            />
                        </Box>

                        <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" overflow="visible" flex="1" w="full">
                            <Box px={4} py={3} borderBottom="1px solid" borderColor="border.default" bg="bg.panel">
                                <Flex gap={3} align="center" wrap="wrap">
                                    <Box position="relative" flex="1" minW={{ base: "full", md: "320px" }}>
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
                            </Box>

                            {/* ===== REGISTRATIONS TAB ===== */}
                            {activeTab === "registrations" && (
                                <AdminRegistrationsTab
                                    registrations={registrations}
                                    onStoreAction={handleStoreAction}
                                    onCourseAction={handleCourseAction}
                                    onRequestRejection={handleRequestRejection}
                                />
                            )}

                            {/* ===== REVIEWS TAB ===== */}
                            {activeTab === "reviews" && (
                                <AdminReviewsTab
                                    reviews={reviews}
                                    onStoreAction={handleStoreAction}
                                    onCourseAction={handleCourseAction}
                                    onRequestRevision={setCommentTarget}
                                    onRequestRejection={handleRequestRejection}
                                />
                            )}

                            {/* ===== STORES TAB ===== */}
                            {activeTab === "stores" && (
                                <AdminStoresTab stores={filteredStores} onStoreAction={handleStoreAction} onRequestRejection={handleRequestRejection} />
                            )}

                            {/* ===== COURSES TAB ===== */}
                            {activeTab === "courses" && (
                                <AdminCoursesTab courses={filteredCourses} onCourseAction={handleCourseAction} onRequestRejection={handleRequestRejection} />
                            )}

                            {/* ===== PRODUCTS TAB ===== */}
                            {activeTab === "products" && (
                                <AdminProductsTab products={filteredProducts} onProductStatus={handleProductStatus} onRequestRejection={handleRequestRejection} />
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

                            {/* ===== TUTORIALS TAB ===== */}
                            {activeTab === "tutorials" && (
                                <AdminTutorialsTab
                                    tutorials={tutorials}
                                    onCreate={handleCreateTutorial}
                                    onUpdate={handleUpdateTutorial}
                                    onDelete={handleDeleteTutorial}
                                />
                            )}

                            {/* ===== PLATFORMS TAB ===== */}
                            {activeTab === "platforms" && (
                                <AdminPlatformsTab
                                    platforms={platforms}
                                    onCreate={handleCreatePlatform}
                                    onUpdate={handleUpdatePlatform}
                                    onDelete={handleDeletePlatform}
                                />
                            )}

                            {/* ===== MENTORSHIPS TAB ===== */}
                            {activeTab === "mentorships" && (
                                <AdminMentorshipsTab
                                    mentors={filteredMentors}
                                    requests={filteredMentorshipRequests}
                                    onToggleMentorActive={handleToggleMentorActive}
                                />
                            )}

                            {/* ===== RECENT ACTIVITY TAB ===== */}
                            {activeTab === "recent_activity" && (
                                <AdminRecentActivityTab
                                    activities={recentActivities}
                                    approvalsAndRejections={approvalActivities}
                                    periodDays={activityPeriodDays}
                                    actionFilter={activityActionFilter}
                                    entityFilter={activityEntityFilter}
                                    approvalPage={activityApprovalPage}
                                    activityPage={activityGeneralPage}
                                    onPeriodDaysChange={handleActivityPeriodChange}
                                    onActionFilterChange={handleActivityActionChange}
                                    onEntityFilterChange={handleActivityEntityChange}
                                    onApprovalPageChange={handleActivityApprovalPageChange}
                                    onActivityPageChange={handleActivityGeneralPageChange}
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
                    </Flex>
                )}
            </Container>

            {/* Rejection Modal */}
            <AdminRejectionModal
                open={!!rejectionTarget}
                onClose={() => setRejectionTarget(null)}
                onConfirm={handleConfirmRejection}
                itemName={rejectionTarget?.name || ""}
                itemType={rejectionTarget?.type === "store" ? "loja" : rejectionTarget?.type === "course" ? "curso" : "produto"}
            />
        </Box>
    );
}

export default function AdminPage() {
    return (
        <Suspense fallback={(
            <Flex h="100vh" align="center" justify="center">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        )}>
            <AdminPageInner />
        </Suspense>
    );
}
