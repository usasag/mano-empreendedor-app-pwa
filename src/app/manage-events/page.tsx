"use client";

export const dynamic = "force-dynamic";

import { useCallback, useEffect, useState } from "react";
import { Box, Container, Flex, Heading, Icon, Spinner, Text } from "@chakra-ui/react";
import { LuCalendarDays } from "react-icons/lu";
import { AdminEventsTab } from "@/app/admin/components/AdminEventsTab";
import { AccessDenied } from "@/components/AccessDenied";
import { useRequireAuth } from "@/features/auth/hooks";
import {
    listEvents,
    createEvent,
    updateEvent,
    deleteEvent,
    getEventRegistrationCounts,
    getEventAttendees,
} from "@/features/events/services";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { Event } from "@/types/event";

const log = createLogger("manage-events");

/**
 * Event management for people who are not administrators.
 *
 * Reuses the admin events tab rather than cloning a second CRUD screen, so the
 * two never drift apart. Authorisation is enforced server-side by
 * requireEventManager() in the event services — this page only decides what to
 * render.
 */
export default function ManageEventsPage() {
    const { profile, loading, initialized } = useRequireAuth();
    const { t } = useLanguage();
    const [events, setEvents] = useState<Event[]>([]);
    const [loadingEvents, setLoadingEvents] = useState(true);

    const canManage = profile?.role === "organizador" || profile?.role === "administrador";

    useEffect(() => {
        if (!canManage) return;
        let cancelled = false;
        listEvents()
            .then((list) => { if (!cancelled) setEvents(list); })
            .catch((err) => log.error("Failed to load events:", err))
            .finally(() => { if (!cancelled) setLoadingEvents(false); });
        return () => { cancelled = true; };
    }, [canManage]);

    const handleCreate = async (data: Omit<Event, "id" | "createdAt" | "updatedAt">) => {
        try {
            await createEvent(data);
            setEvents(await listEvents());
            toaster.success({ title: t("admin.dashboard.eventCreated") });
        } catch (err) {
            log.error("Failed to create event:", err);
            toaster.error({ title: t("admin.dashboard.errorCreatingEvent") });
        }
    };

    const handleUpdate = async (eventId: string, data: Partial<Event>) => {
        try {
            await updateEvent(eventId, data);
            setEvents(await listEvents());
            toaster.success({ title: t("admin.dashboard.eventUpdated") });
        } catch (err) {
            log.error("Failed to update event:", err);
            toaster.error({ title: t("admin.dashboard.errorUpdatingEvent") });
        }
    };

    const handleDelete = async (eventId: string) => {
        try {
            await deleteEvent(eventId);
            setEvents((prev) => prev.filter((event) => event.id !== eventId));
            toaster.success({ title: t("admin.dashboard.eventDeleted") });
        } catch (err) {
            log.error("Failed to delete event:", err);
            toaster.error({ title: t("admin.dashboard.errorDeletingEvent") });
        }
    };

    const handleFetchCounts = useCallback(async (eventIds: string[]) => {
        try {
            return await getEventRegistrationCounts(eventIds);
        } catch (err) {
            log.error("Failed to fetch registration counts:", err);
            return {};
        }
    }, []);

    const handleFetchAttendees = useCallback(async (eventId: string) => {
        try {
            return await getEventAttendees(eventId);
        } catch (err) {
            log.error("Failed to fetch attendees:", err);
            toaster.error({ title: t("admin.dashboard.errorLoadingRegistrations") });
            return [];
        }
    }, [t]);

    if (!initialized || loading) {
        return (
            <Flex justify="center" py="80px">
                <Spinner size="xl" color="brand.primary" />
            </Flex>
        );
    }

    if (!canManage) {
        return (
            <AccessDenied
                area="Gerenciar Eventos"
                who="organizadores de eventos e administradores"
            />
        );
    }

    return (
        <Box as="main" pb="80px">
            <Box
                bg="linear-gradient(135deg, #3B82F6 0%, #2563EB 60%, #14B8A6 100%)"
                color="white"
                px={{ base: "20px", md: "40px" }}
                pt={{ base: "32px", md: "40px" }}
                pb={{ base: "48px", md: "56px" }}
                borderRadius={{ base: "0 0 28px 28px", md: "20px" }}
            >
                <Flex align="center" gap={3}>
                    <Icon as={LuCalendarDays} boxSize="28px" />
                    <Box>
                        <Heading as="h1" fontSize={{ base: "2xl", md: "3xl" }} fontWeight="900">
                            Gerenciar Eventos
                        </Heading>
                        <Text fontSize="sm" opacity={0.9}>
                            Crie e organize encontros da sua região para a comunidade.
                        </Text>
                    </Box>
                </Flex>
            </Box>

            <Container px={4} maxW="container.lg" mt="-24px">
                <Box bg="bg.surface" borderRadius="xl" boxShadow="sm" p={{ base: 4, md: 6 }}>
                    {loadingEvents ? (
                        <Flex justify="center" py="40px">
                            <Spinner color="brand.primary" />
                        </Flex>
                    ) : (
                        <AdminEventsTab
                            events={events}
                            onCreate={handleCreate}
                            onUpdate={handleUpdate}
                            onDelete={handleDelete}
                            onFetchRegistrationCounts={handleFetchCounts}
                            onFetchAttendees={handleFetchAttendees}
                        />
                    )}
                </Box>
            </Container>
        </Box>
    );
}
