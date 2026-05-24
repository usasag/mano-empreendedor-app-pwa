"use client";

import { useState } from "react";
import { Badge, Box, Button, Flex, Icon, Input, Separator, Text, Textarea } from "@chakra-ui/react";
import { LuPencil, LuPlay, LuPlus, LuTrash2 } from "react-icons/lu";
import { DialogBody, DialogCloseTrigger, DialogContent, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui/dialog";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import type { Tutorial, TutorialCategory } from "@/types/tutorial";

interface AdminTutorialsTabProps {
    tutorials: Tutorial[];
    onCreate: (data: Omit<Tutorial, "id" | "createdAt" | "updatedAt">) => Promise<void>;
    onUpdate: (tutorialId: string, data: Partial<Tutorial>) => Promise<void>;
    onDelete: (tutorialId: string) => Promise<void>;
}

const tutorialCategories: TutorialCategory[] = [
    "loja",
    "cursos",
    "compras",
    "mentoria",
    "suporte",
    "admin",
    "perfil",
    "desapega",
    "recursos",
    "eventos",
    "notificacoes",
];

const emptyForm = {
    title: "",
    description: "",
    videoUrl: "",
    category: "" as string,
    adminOnly: false,
    order: 0,
};

export function AdminTutorialsTab({ tutorials, onCreate, onUpdate, onDelete }: AdminTutorialsTabProps) {
    const [open, setOpen] = useState(false);
    const [editingTutorial, setEditingTutorial] = useState<Tutorial | null>(null);
    const [form, setForm] = useState(emptyForm);

    const openCreate = () => {
        setEditingTutorial(null);
        setForm(emptyForm);
        setOpen(true);
    };

    const openEdit = (tutorial: Tutorial) => {
        setEditingTutorial(tutorial);
        setForm({
            title: tutorial.title,
            description: tutorial.description,
            videoUrl: tutorial.videoUrl,
            category: tutorial.category,
            adminOnly: tutorial.adminOnly,
            order: tutorial.order,
        });
        setOpen(true);
    };

    const handleSave = async () => {
        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            videoUrl: form.videoUrl.trim(),
            category: form.category as TutorialCategory,
            adminOnly: form.adminOnly,
            order: form.order,
        };

        if (!payload.title || !payload.description || !payload.videoUrl || !payload.category) {
            return;
        }

        if (editingTutorial) {
            await onUpdate(editingTutorial.id, payload);
        } else {
            await onCreate(payload);
        }

        setOpen(false);
        setEditingTutorial(null);
        setForm(emptyForm);
    };

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Flex align="center" justify="space-between" gap={3} wrap="wrap">
                    <Text fontWeight="700">Tutoriais ({tutorials.length})</Text>
                    <Button size="sm" bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} px={4} borderRadius="xl" onClick={openCreate}>
                        <Icon as={LuPlus} mr={2} /> Novo tutorial
                    </Button>
                </Flex>
            </Box>

            {tutorials.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">Nenhum tutorial cadastrado.</Text>
            ) : (
                tutorials.map((tutorial, idx) => (
                    <Box key={tutorial.id}>
                        <Box px={5} py={4}>
                            <Flex align="center" justify="space-between" gap={3} wrap="wrap" mb={2}>
                                <Flex align="center" gap={2}>
                                    <Icon as={LuPlay} color="teal.500" />
                                    <Text fontWeight="700" fontSize="sm">{tutorial.title}</Text>
                                </Flex>
                                <Flex gap={2}>
                                    <Badge colorPalette="teal" borderRadius="full" px={2} py={1} fontSize="xs">{tutorial.category}</Badge>
                                    {tutorial.adminOnly && (
                                        <Badge colorPalette="red" borderRadius="full" px={2} py={1} fontSize="xs">Admin</Badge>
                                    )}
                                </Flex>
                            </Flex>
                            <Text fontSize="sm" mb={2}>{tutorial.description}</Text>
                            {tutorial.videoUrl && (
                                <Text fontSize="xs" color="fg.muted" lineClamp={1}>URL: {tutorial.videoUrl}</Text>
                            )}

                            <Flex mt={3} gap={2} wrap="wrap">
                                <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => openEdit(tutorial)}>
                                    <Icon as={LuPencil} mr={2} /> Editar
                                </Button>
                                <Button size="sm" variant="outline" colorPalette="red" px={4} borderRadius="xl" onClick={() => onDelete(tutorial.id)}>
                                    <Icon as={LuTrash2} mr={2} /> Excluir
                                </Button>
                            </Flex>
                        </Box>
                        {idx < tutorials.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)} placement="center">
                <DialogContent maxW="lg" borderRadius="xl" boxShadow="xl">
                    <DialogHeader p={6} pb={2}>
                        <DialogTitle fontSize="lg" fontWeight="700">
                            {editingTutorial ? "Editar tutorial" : "Novo tutorial"}
                        </DialogTitle>
                    </DialogHeader>
                    <DialogBody px={6} py={4}>
                        <Flex direction="column" gap={3}>
                            <Input placeholder="Título" p={3} border="1px solid" borderColor="border.default" value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} borderRadius="lg" />
                            <Textarea placeholder="Descrição" p={3} border="1px solid" borderColor="border.default" value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} borderRadius="lg" rows={4} />
                            <Input placeholder="URL do YouTube" p={3} border="1px solid" borderColor="border.default" value={form.videoUrl} onChange={(e) => setForm((prev) => ({ ...prev, videoUrl: e.target.value }))} borderRadius="lg" />
                            <NativeSelectRoot>
                                <NativeSelectField
                                    value={form.category}
                                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                                >
                                    <option value="">Selecione a categoria</option>
                                    {tutorialCategories.map((category) => (
                                        <option key={category} value={category}>{category}</option>
                                    ))}
                                </NativeSelectField>
                            </NativeSelectRoot>
                            <Flex align="center" gap={2}>
                                <Badge
                                    colorPalette={form.adminOnly ? "red" : "gray"}
                                    borderRadius="full"
                                    px={3}
                                    py={1}
                                    fontSize="xs"
                                    cursor="pointer"
                                    onClick={() => setForm((prev) => ({ ...prev, adminOnly: !prev.adminOnly }))}
                                >
                                    {form.adminOnly ? "Admin Only: Sim" : "Admin Only: Não"}
                                </Badge>
                            </Flex>
                            <Input placeholder="Ordem" type="number" p={3} border="1px solid" borderColor="border.default" value={form.order} onChange={(e) => setForm((prev) => ({ ...prev, order: Number(e.target.value) }))} borderRadius="lg" />
                        </Flex>
                    </DialogBody>
                    <DialogFooter p={6} pt={4} gap={3}>
                        <Button variant="outline" px={4} borderRadius="xl" onClick={() => setOpen(false)}>
                            Cancelar
                        </Button>
                        <Button
                            bg="brand.primary"
                            color="white"
                            _hover={{ bg: "brand.primary.dark" }}
                            px={4}
                            borderRadius="xl"
                            onClick={handleSave}
                            disabled={!form.title.trim() || !form.description.trim() || !form.videoUrl.trim() || !form.category}
                        >
                            Salvar
                        </Button>
                    </DialogFooter>
                    <DialogCloseTrigger />
                </DialogContent>
            </DialogRoot>
        </Box>
    );
}
