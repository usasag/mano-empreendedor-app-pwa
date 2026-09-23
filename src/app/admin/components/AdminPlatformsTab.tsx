"use client";

import { useState } from "react";
import { Badge, Box, Button, Flex, Icon, Input, Separator, Text, Textarea } from "@chakra-ui/react";
import { LuGlobe, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { DialogBody, DialogCloseTrigger, DialogContent, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui/dialog";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { Platform, PlatformCategory } from "@/types/platform";

interface AdminPlatformsTabProps {
    platforms: Platform[];
    onCreate: (data: Omit<Platform, "id" | "createdAt" | "updatedAt">) => Promise<void>;
    onUpdate: (platformId: string, data: Partial<Platform>) => Promise<void>;
    onDelete: (platformId: string) => Promise<void>;
}

const platformCategories: PlatformCategory[] = [
    "formalizacao",
    "educacao",
    "vendas",
    "financas",
    "marketing",
    "gestao",
];

const emptyForm = {
    name: "",
    description: "",
    url: "",
    logoUrl: "",
    category: "" as string,
    order: 0,
};

export function AdminPlatformsTab({ platforms, onCreate, onUpdate, onDelete }: AdminPlatformsTabProps) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [editingPlatform, setEditingPlatform] = useState<Platform | null>(null);
    const [form, setForm] = useState(emptyForm);

    const openCreate = () => {
        setEditingPlatform(null);
        setForm(emptyForm);
        setOpen(true);
    };

    const openEdit = (platform: Platform) => {
        setEditingPlatform(platform);
        setForm({
            name: platform.name,
            description: platform.description,
            url: platform.url,
            logoUrl: platform.logoUrl || "",
            category: platform.category,
            order: platform.order,
        });
        setOpen(true);
    };

    const missingFields = [
        !form.name.trim() && t("admin.platforms.namePlaceholder"),
        !form.description.trim() && t("admin.platforms.descriptionPlaceholder"),
        !form.url.trim() && t("admin.platforms.urlPlaceholder"),
        !form.category && t("admin.platforms.categoryField"),
    ].filter((field): field is string => Boolean(field));

    const handleSave = async () => {
        const payload = {
            name: form.name.trim(),
            description: form.description.trim(),
            url: form.url.trim(),
            logoUrl: form.logoUrl.trim() || undefined,
            category: form.category as PlatformCategory,
            order: form.order,
        };

        if (!payload.name || !payload.description || !payload.url || !payload.category) {
            return;
        }

        if (editingPlatform) {
            await onUpdate(editingPlatform.id, payload);
        } else {
            await onCreate(payload);
        }

        setOpen(false);
        setEditingPlatform(null);
        setForm(emptyForm);
    };

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Flex align="center" justify="space-between" gap={3} wrap="wrap">
                    <Text fontWeight="700">{t("admin.platforms.header", { count: platforms.length })}</Text>
                    <Button size="sm" bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} px={4} borderRadius="xl" onClick={openCreate}>
                        <Icon as={LuPlus} /> {t("admin.platforms.create")}
                    </Button>
                </Flex>
            </Box>

            {platforms.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{t("admin.platforms.empty")}</Text>
            ) : (
                platforms.map((platform, idx) => (
                    <Box key={platform.id}>
                        <Box px={5} py={4}>
                            <Flex align="center" justify="space-between" gap={3} wrap="wrap" mb={2}>
                                <Flex align="center" gap={2}>
                                    <Icon as={LuGlobe} color="teal.500" />
                                    <Text fontWeight="700" fontSize="sm">{platform.name}</Text>
                                </Flex>
                                <Flex gap={2}>
                                    <Badge colorPalette="teal" borderRadius="full" px={2} py={1} fontSize="xs">{platform.category}</Badge>
                                </Flex>
                            </Flex>
                            <Text fontSize="sm" mb={2}>{platform.description}</Text>
                            {platform.url && (
                                <Text fontSize="xs" color="fg.muted" wordBreak="break-all">{t("admin.platforms.urlLabel", { url: platform.url })}</Text>
                            )}

                            <Flex mt={3} gap={2} wrap="wrap">
                                <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => openEdit(platform)}>
                                    <Icon as={LuPencil} /> {t("admin.platforms.edit")}
                                </Button>
                                <Button size="sm" variant="outline" colorPalette="red" px={4} borderRadius="xl" onClick={() => onDelete(platform.id)}>
                                    <Icon as={LuTrash2} /> {t("admin.platforms.delete")}
                                </Button>
                            </Flex>
                        </Box>
                        {idx < platforms.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)} placement="center">
                <DialogContent maxW="lg" borderRadius="xl" boxShadow="xl">
                    <DialogHeader p={6} pb={2}>
                        <DialogTitle fontSize="lg" fontWeight="700">
                            {editingPlatform ? t("admin.platforms.dialogTitleEdit") : t("admin.platforms.dialogTitleCreate")}
                        </DialogTitle>
                    </DialogHeader>
                    <DialogBody px={6} py={4}>
                        <Flex direction="column" gap={3}>
                            <Input placeholder={t("admin.platforms.namePlaceholder")} p={3} border="1px solid" borderColor="border.default" value={form.name} onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))} borderRadius="lg" />
                            <Textarea placeholder={t("admin.platforms.descriptionPlaceholder")} p={3} border="1px solid" borderColor="border.default" value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} borderRadius="lg" rows={4} />
                            <Input placeholder={t("admin.platforms.urlPlaceholder")} p={3} border="1px solid" borderColor="border.default" value={form.url} onChange={(e) => setForm((prev) => ({ ...prev, url: e.target.value }))} borderRadius="lg" />
                            <Input placeholder={t("admin.platforms.logoUrlPlaceholder")} p={3} border="1px solid" borderColor="border.default" value={form.logoUrl} onChange={(e) => setForm((prev) => ({ ...prev, logoUrl: e.target.value }))} borderRadius="lg" />
                            <NativeSelectRoot>
                                <NativeSelectField
                                    value={form.category}
                                    onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value }))}
                                >
                                    <option value="">{t("admin.platforms.selectCategory")}</option>
                                    {platformCategories.map((category) => (
                                        <option key={category} value={category}>{category}</option>
                                    ))}
                                </NativeSelectField>
                            </NativeSelectRoot>
                            <Input placeholder={t("admin.platforms.orderPlaceholder")} type="number" p={3} border="1px solid" borderColor="border.default" value={form.order} onChange={(e) => setForm((prev) => ({ ...prev, order: Number(e.target.value) }))} borderRadius="lg" />
                            {missingFields.length > 0 && (
                                <Text fontSize="xs" color="fg.muted">
                                    {t("admin.platforms.missingHint", { fields: missingFields.join(", ") })}
                                </Text>
                            )}
                        </Flex>
                    </DialogBody>
                    <DialogFooter p={6} pt={4} gap={3}>
                        <Button variant="outline" px={4} borderRadius="xl" onClick={() => setOpen(false)}>
                            {t("admin.platforms.cancel")}
                        </Button>
                        <Button
                            bg="brand.primary"
                            color="white"
                            _hover={{ bg: "brand.primary.dark" }}
                            px={4}
                            borderRadius="xl"
                            onClick={handleSave}
                            disabled={missingFields.length > 0}
                        >
                            {t("admin.platforms.save")}
                        </Button>
                    </DialogFooter>
                    <DialogCloseTrigger />
                </DialogContent>
            </DialogRoot>
        </Box>
    );
}
