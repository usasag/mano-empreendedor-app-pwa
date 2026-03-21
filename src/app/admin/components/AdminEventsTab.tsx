"use client";

import { useMemo, useState } from "react";
import { Badge, Box, Button, Flex, Icon, Input, Separator, Text, Textarea } from "@chakra-ui/react";
import { LuCalendar, LuMapPin, LuPencil, LuPlus, LuTrash2, LuUsers } from "react-icons/lu";
import { DialogBody, DialogCloseTrigger, DialogContent, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui/dialog";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { EVENT_CATEGORIES, REGIONS } from "@/lib/constants";
import type { Event } from "@/types/event";

interface AdminEventsTabProps {
    events: Event[];
    onCreate: (data: Omit<Event, "id" | "createdAt" | "updatedAt">) => Promise<void>;
    onUpdate: (eventId: string, data: Partial<Event>) => Promise<void>;
    onDelete: (eventId: string) => Promise<void>;
    onFetchRegistrations: (eventId: string) => Promise<number>;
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

export function AdminEventsTab({ events, onCreate, onUpdate, onDelete, onFetchRegistrations }: AdminEventsTabProps) {
    const [open, setOpen] = useState(false);
    const [editingEvent, setEditingEvent] = useState<Event | null>(null);
    const [form, setForm] = useState(emptyForm);
    const [registrationsByEvent, setRegistrationsByEvent] = useState<Record<string, number>>({});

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
                    <Text fontWeight="700">Eventos ({events.length})</Text>
                    <Button size="sm" bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} px={4} borderRadius="xl" onClick={openCreate}>
                        <Icon as={LuPlus} mr={2} /> Novo evento
                    </Button>
                </Flex>
            </Box>

            {sortedEvents.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">Nenhum evento cadastrado.</Text>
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
                                <Text fontSize="xs">{new Date(event.date).toLocaleDateString("pt-BR")} às {event.time}</Text>
                                <Text fontSize="xs"><Icon as={LuMapPin} /> {event.location}</Text>
                                <Text fontSize="xs">{event.region}</Text>
                            </Flex>

                            <Flex mt={3} gap={2} wrap="wrap">
                                <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => openEdit(event)}>
                                    <Icon as={LuPencil} mr={2} /> Editar
                                </Button>
                                <Button size="sm" variant="outline" colorPalette="red" px={4} borderRadius="xl" onClick={() => onDelete(event.id)}>
                                    <Icon as={LuTrash2} mr={2} /> Excluir
                                </Button>
                                <Button
                                    size="sm"
                                    variant="outline"
                                    px={4}
                                    borderRadius="xl"
                                    onClick={async () => {
                                        const count = await onFetchRegistrations(event.id);
                                        setRegistrationsByEvent((prev) => ({ ...prev, [event.id]: count }));
                                    }}
                                >
                                    <Icon as={LuUsers} mr={2} />
                                    Inscritos: {registrationsByEvent[event.id] ?? "ver"}
                                </Button>
                            </Flex>
                        </Box>
                        {idx < sortedEvents.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)} placement="center">
                <DialogContent maxW="lg" borderRadius="xl" boxShadow="xl">
                    <DialogHeader p={6} pb={2}>
                        <DialogTitle fontSize="lg" fontWeight="700">
                            {editingEvent ? "Editar evento" : "Novo evento"}
                        </DialogTitle>
                    </DialogHeader>
                    <DialogBody px={6} py={4}>
                        <Flex direction="column" gap={3}>
                            <Input placeholder="Título" value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} borderRadius="lg" />
                            <Textarea placeholder="Descrição" value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} borderRadius="lg" rows={4} />
                            <Flex gap={2} direction={{ base: "column", md: "row" }}>
                                <Input type="date" value={form.date} onChange={(e) => setForm((prev) => ({ ...prev, date: e.target.value }))} borderRadius="lg" />
                                <Input type="time" value={form.time} onChange={(e) => setForm((prev) => ({ ...prev, time: e.target.value }))} borderRadius="lg" />
                            </Flex>
                            <Input placeholder="Local (Cidade, Estado)" value={form.location} onChange={(e) => setForm((prev) => ({ ...prev, location: e.target.value }))} borderRadius="lg" />
                            <Flex gap={2} direction={{ base: "column", md: "row" }}>
                                <NativeSelectRoot>
                                    <NativeSelectField value={form.region} onChange={(e) => setForm((prev) => ({ ...prev, region: e.currentTarget.value }))}>
                                        <option value="">Selecione a região</option>
                                        {REGIONS.map((region) => (
                                            <option key={region} value={region}>{region}</option>
                                        ))}
                                    </NativeSelectField>
                                </NativeSelectRoot>
                                <NativeSelectRoot>
                                    <NativeSelectField value={form.category} onChange={(e) => setForm((prev) => ({ ...prev, category: e.currentTarget.value }))}>
                                        <option value="">Selecione a categoria</option>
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
                            Cancelar
                        </Button>
                        <Button bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} px={4} borderRadius="xl" onClick={handleSave}>
                            Salvar
                        </Button>
                    </DialogFooter>
                    <DialogCloseTrigger />
                </DialogContent>
            </DialogRoot>
        </Box>
    );
}
