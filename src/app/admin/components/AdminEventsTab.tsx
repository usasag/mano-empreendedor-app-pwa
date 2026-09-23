"use client";

import { useEffect, useMemo, useState } from "react";
import { Badge, Box, Button, Flex, Icon, Input, Separator, Text, Textarea } from "@chakra-ui/react";
import { LuCalendar, LuMapPin, LuPencil, LuPlus, LuTrash2, LuUsers } from "react-icons/lu";
import { DialogBody, DialogCloseTrigger, DialogContent, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui/dialog";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { EVENT_CATEGORIES, REGIONS } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { Event } from "@/types/event";
import type { EventAttendee } from "@/features/events/services";

interface AdminEventsTabProps {
    events: Event[];
    onCreate: (data: Omit<Event, "id" | "createdAt" | "updatedAt">) => Promise<void>;
    onUpdate: (eventId: string, data: Partial<Event>) => Promise<void>;
    onDelete: (eventId: string) => Promise<void>;
    onFetchRegistrationCounts: (eventIds: string[]) => Promise<Record<string, number>>;
    onFetchAttendees: (eventId: string) => Promise<EventAttendee[]>;
}

const emptyForm = {
    title: "",
    description: "",
    date: "",
    time: "",
    region: "",
    location: "",
    category: "",
};

export function AdminEventsTab({ events, onCreate, onUpdate, onDelete, onFetchRegistrationCounts, onFetchAttendees }: AdminEventsTabProps) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [registrationsByEvent, setRegistrationsByEvent] = useState<Record<string, number>>({});
    const [attendeesEvent, setAttendeesEvent] = useState<Event | null>(null);
    const [attendees, setAttendees] = useState<EventAttendee[] | null>(null);

    const eventIdsKey = events.map((e) => e.id).sort().join(",");

    // The count is the number an admin scanning this list actually wants, so it
    // loads with the list instead of hiding behind a click. The parent memoises
    // the fetcher, so this runs once per set of events.
    useEffect(() => {
        const ids = eventIdsKey ? eventIdsKey.split(",") : [];
        if (ids.length === 0) return;
        let cancelled = false;
        onFetchRegistrationCounts(ids).then((counts) => {
            if (!cancelled) setRegistrationsByEvent(counts);
        });
        return () => { cancelled = true; };
    }, [eventIdsKey, onFetchRegistrationCounts]);

    const openAttendees = async (event: Event) => {
        setAttendeesEvent(event);
        setAttendees(null);
        setAttendees(await onFetchAttendees(event.id));
    };

    const sortedEvents = useMemo(() => {
        return [...events].sort((a, b) => `${a.date} ${a.time}`.localeCompare(`${b.date} ${b.time}`));
    }, [events]);

    const openCreate = () => {
        setEditingEvent(null);
        setForm(emptyForm);
        setOpen(true);
    };

    const openEdit = (event: Event) => {
        setEditingEvent(event);
        setForm({
            title: event.title,
            description: event.description,
            date: event.date,
            time: event.time,
            region: event.region,
            location: event.location,
            category: event.category,
        });
        setOpen(true);
    };

    const handleSave = async () => {
        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            date: form.date,
            time: form.time,
            region: form.region as Event["region"],
            location: form.location.trim(),
            category: form.category,
        };

        if (!payload.title || !payload.description || !payload.date || !payload.time || !payload.region || !payload.location || !payload.category) {
            return;
        }

        if (editingEvent) {
            await onUpdate(editingEvent.id, payload);
        } else {
            await onCreate(payload);
        }

        setOpen(false);
        setEditingEvent(null);
        setForm(emptyForm);
    };

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Flex align="center" justify="space-between" gap={3} wrap="wrap">
                    <Text fontWeight="700">{t("admin.events.eventsCount", { count: events.length })}</Text>
                    <Button size="sm" bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} px={4} borderRadius="xl" onClick={openCreate}>
                        <Icon as={LuPlus} /> {t("admin.events.newEvent")}
                    </Button>
                </Flex>
            </Box>

            {sortedEvents.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{t("admin.events.noEvents")}</Text>
            ) : (
                sortedEvents.map((event, idx) => (
                    <Box key={event.id}>
                        <Box px={5} py={4}>
                            <Flex justify="space-between" align="start" gap={3} wrap="wrap" mb={2}>
                                <Flex align="center" gap={2}>
                                    <Icon as={LuCalendar} color="blue.500" />
                                    <Text fontWeight="700" fontSize="sm">{event.title}</Text>
                                </Flex>
                                <Badge colorPalette="blue" borderRadius="full" px={2} py={1} fontSize="xs">{event.category}</Badge>
                            </Flex>
                            <Text fontSize="sm" mb={2}>{event.description}</Text>
                            <Flex gap={3} wrap="wrap" color="fg.muted">
                                <Text fontSize="xs">{t("admin.events.dateAtTime", { date: new Date(event.date).toLocaleDateString("pt-BR"), time: event.time })}</Text>
                                <Text fontSize="xs"><Icon as={LuMapPin} /> {event.location}</Text>
                                <Text fontSize="xs">{event.region}</Text>
                            </Flex>

                            <Flex mt={3} gap={2} wrap="wrap">
                                <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => openEdit(event)}>
                                    <Icon as={LuPencil} /> {t("admin.events.edit")}
                                </Button>
                                <Button size="sm" variant="outline" colorPalette="red" px={4} borderRadius="xl" onClick={() => onDelete(event.id)}>
                                    <Icon as={LuTrash2} /> {t("admin.events.delete")}
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    px={4}
                                    borderRadius="xl"
                                    gap="8px"
                                    onClick={() => void openAttendees(event)}
                                    disabled={(registrationsByEvent[event.id] ?? 0) === 0}
                                    title={
                                        (registrationsByEvent[event.id] ?? 0) === 0
                                            ? t("admin.events.noAttendees")
                                            : t("admin.events.seeAttendees")
                                    }
                                >
                                    <Icon as={LuUsers} />
                                    {t("admin.events.registrationsLabel", { count: registrationsByEvent[event.id] ?? 0 })}
                                </Button>
                            </Flex>
                        </Box>
                        {idx < sortedEvents.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            {/* Attendee list */}
            <DialogRoot
                open={attendeesEvent !== null}
                onOpenChange={(e) => { if (!e.open) { setAttendeesEvent(null); setAttendees(null); } }}
                placement="center"
                scrollBehavior="inside"
            >
                <DialogContent maxW="md" maxH="80dvh" borderRadius="xl" boxShadow="xl">
                    <DialogHeader p={6} pb={3} borderBottomWidth="1px" borderColor="border.default">
                        <DialogTitle fontSize="lg" fontWeight="700">
                            {t("admin.events.attendeesTitle")}
                        </DialogTitle>
                        <Text fontSize="sm" color="fg.muted" lineClamp={1}>
                            {attendeesEvent?.title}
                        </Text>
                    </DialogHeader>
                    <DialogCloseTrigger />
                    <DialogBody p={6} overflowY="auto">
                        {attendees === null ? (
                            <Text fontSize="sm" color="fg.muted">{t("common.loading")}</Text>
                        ) : attendees.length === 0 ? (
                            <Text fontSize="sm" color="fg.muted">{t("admin.events.noAttendees")}</Text>
                        ) : (
                            <Flex direction="column" gap={3}>
                                {attendees.map((person, i) => (
                                    <Flex key={person.uid} align="center" gap={3}>
                                        <Flex
                                            align="center"
                                            justify="center"
                                            w="28px"
                                            h="28px"
                                            flexShrink={0}
                                            borderRadius="full"
                                            bg="bg.muted"
                                            fontSize="xs"
                                            color="fg.muted"
                                            fontVariantNumeric="tabular-nums"
                                        >
                                            {i + 1}
                                        </Flex>
                                        <Box minW={0}>
                                            <Text fontSize="sm" fontWeight="600" wordBreak="break-word">
                                                {person.displayName}
                                            </Text>
                                            {person.email && (
                                                <Text fontSize="xs" color="fg.muted" wordBreak="break-all">
                                                    {person.email}
                                                </Text>
                                            )}
                                        </Box>
                                    </Flex>
                                ))}
                            </Flex>
                        )}
                    </DialogBody>
                </DialogContent>
            </DialogRoot>

            <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)} placement="center">
                <DialogContent maxW="lg" borderRadius="xl" boxShadow="xl">
                    <DialogHeader p={6} pb={2}>
                        <DialogTitle fontSize="lg" fontWeight="700">
                            {editingEvent ? t("admin.events.editEvent") : t("admin.events.newEvent")}
                        </DialogTitle>
                    </DialogHeader>
                    <DialogBody px={6} py={4}>
                        <Flex direction="column" gap={3}>
                            <Input placeholder={t("admin.events.titlePlaceholder")} value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} borderRadius="lg" />
                            <Textarea placeholder={t("admin.events.descriptionPlaceholder")} value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} borderRadius="lg" rows={4} />
                            <Flex gap={2} direction={{ base: "column", md: "row" }}>
                                <Input type="date" value={form.date} onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))} borderRadius="lg" />
                                <Input type="time" value={form.time} onChange={(e) => setForm((prev) => ({ ...prev, time: e.target.value }))} borderRadius="lg" />
                            </Flex>
                            <Input placeholder={t("admin.events.locationPlaceholder")} value={form.location} onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))} borderRadius="lg" />
                            <Flex gap={2} direction={{ base: "column", md: "row" }}>
                                <NativeSelectRoot>
                                    <NativeSelectField value={form.region} onChange={(e) => setForm((prev) => ({ ...prev, region: e.currentTarget.value }))}>
                                        <option value="">{t("admin.events.selectRegion")}</option>
                                        {REGIONS.map((region) => (
                                            <option key={region} value={region}>{region}</option>
                                        ))}
                                    </NativeSelectField>
                                </NativeSelectRoot>
                                <NativeSelectRoot>
                                    <NativeSelectField value={form.category} onChange={(e) => setForm((prev) => ({ ...prev, category: e.currentTarget.value }))}>
                                        <option value="">{t("admin.events.selectCategory")}</option>
                                        {EVENT_CATEGORIES.map((category) => (
                                            <option key={category} value={category}>{category}</option>
                                        ))}
                                    </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                        </Flex>
                    </DialogBody>
                    <DialogFooter p={6} pt={4} gap={3}>
                        <Button variant="outline" px={4} borderRadius="xl" onClick={() => setOpen(false)}>
                            {t("admin.events.cancel")}
                        </Button>
                        <Button bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} px={4} borderRadius="xl" onClick={handleSave}>
                            {t("admin.events.save")}
                        </Button>
                    </DialogFooter>
                    <DialogCloseTrigger />
                </DialogContent>
            </DialogRoot>
        </Box>
    );
}
