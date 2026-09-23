"use client";

import { useState } from "react";
import { Badge, Box, Button, Flex, Icon, Input, Separator, Text, Textarea } from "@chakra-ui/react";
import { LuFileText, LuPencil, LuPlus, LuTrash2 } from "react-icons/lu";
import { DialogBody, DialogCloseTrigger, DialogContent, DialogFooter, DialogHeader, DialogRoot, DialogTitle } from "@/components/ui/dialog";
import { NativeSelectField, NativeSelectRoot } from "@/components/ui/native-select";
import { RESOURCE_CATEGORIES } from "@/lib/constants";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import type { Resource } from "@/types/resource";

interface AdminResourcesTabProps {
    resources: Resource[];
    onCreate: (data: Omit<Resource, "id" | "createdAt" | "updatedAt">) => Promise<void>;
    onUpdate: (resourceId: string, data: Partial<Resource>) => Promise<void>;
    onDelete: (resourceId: string) => Promise<void>;
}

const fileTypes = ["PDF", "XLS", "DOC", "PPT"];

const emptyForm = {
    title: "",
    description: "",
    category: "",
    type: "PDF",
    url: "",
};

const DRIVE_FILE_ID_REGEX = /\/file\/d\/([a-zA-Z0-9_-]+)/;
const DRIVE_OPEN_ID_REGEX = /[?&]id=([a-zA-Z0-9_-]+)/;

function isGoogleDrivePublicUrl(url: string): boolean {
    const value = url.trim();
    if (!value) return false;
    return DRIVE_FILE_ID_REGEX.test(value) || DRIVE_OPEN_ID_REGEX.test(value);
}

export function AdminResourcesTab({ resources, onCreate, onUpdate, onDelete }: AdminResourcesTabProps) {
    const { t } = useLanguage();
    const [open, setOpen] = useState(false);
    const [editingResource, setEditingResource] = useState<Resource | null>(null);
    const [form, setForm] = useState(emptyForm);

    const openCreate = () => {
        setEditingResource(null);
        setForm(emptyForm);
        setOpen(true);
    };

    const openEdit = (resource: Resource) => {
        setEditingResource(resource);
        setForm({
            title: resource.title,
            description: resource.description,
            category: resource.category,
            type: resource.type,
            url: resource.url || "",
        });
        setOpen(true);
    };

    const missingFields = [
        !form.title.trim() && t("admin.resources.titlePlaceholder"),
        !form.description.trim() && t("admin.resources.descriptionPlaceholder"),
        !form.category && t("admin.resources.categoryField"),
        !form.type && t("admin.resources.typeField"),
        !isGoogleDrivePublicUrl(form.url) && t("admin.resources.urlField"),
    ].filter((field): field is string => Boolean(field));

    const handleSave = async () => {
        const payload = {
            title: form.title.trim(),
            description: form.description.trim(),
            category: form.category,
            type: form.type,
            url: form.url.trim(),
        };

        if (!payload.title || !payload.description || !payload.category || !payload.type || !payload.url) {
            return;
        }

        if (!isGoogleDrivePublicUrl(payload.url)) {
            return;
        }

        if (editingResource) {
            await onUpdate(editingResource.id, payload);
        } else {
            await onCreate(payload);
        }

        setOpen(false);
        setEditingResource(null);
        setForm(emptyForm);
    };

    const handleCategoryChange = (value: string) => {
        setForm((prev) => ({ ...prev, category: value }));
    };

    const handleTypeChange = (value: string) => {
        setForm((prev) => ({ ...prev, type: value }));
    };

    return (
        <Box>
            <Box px={5} py={4} bg="bg.panel" borderBottom="1px solid" borderColor="border.default">
                <Flex align="center" justify="space-between" gap={3} wrap="wrap">
                    <Text fontWeight="700">{t("admin.resources.header", { count: resources.length })}</Text>
                    <Button size="sm" bg="brand.primary" color="white" _hover={{ bg: "brand.primary.dark" }} px={4} borderRadius="xl" onClick={openCreate}>
                        <Icon as={LuPlus} /> {t("admin.resources.create")}
                    </Button>
                </Flex>
            </Box>

            {resources.length === 0 ? (
                <Text p={8} textAlign="center" color="fg.muted">{t("admin.resources.empty")}</Text>
            ) : (
                resources.map((resource, idx) => (
                    <Box key={resource.id}>
                        <Box px={5} py={4}>
                            <Flex align="center" justify="space-between" gap={3} wrap="wrap" mb={2}>
                                <Flex align="center" gap={2}>
                                    <Icon as={LuFileText} color="teal.500" />
                                    <Text fontWeight="700" fontSize="sm">{resource.title}</Text>
                                </Flex>
                                <Flex gap={2}>
                                    <Badge colorPalette="teal" borderRadius="full" px={2} py={1} fontSize="xs">{resource.category}</Badge>
                                    <Badge variant="outline" borderRadius="full" px={2} py={1} fontSize="xs">{resource.type}</Badge>
                                </Flex>
                            </Flex>
                            <Text fontSize="sm" mb={2}>{resource.description}</Text>
                            {resource.url && (
                                <Text fontSize="xs" color="fg.muted" wordBreak="break-all">{t("admin.resources.urlLabel", { url: resource.url })}</Text>
                            )}

                            <Flex mt={3} gap={2} wrap="wrap">
                                <Button size="sm" variant="outline" px={4} borderRadius="xl" onClick={() => openEdit(resource)}>
                                    <Icon as={LuPencil} /> {t("admin.resources.edit")}
                                </Button>
                                <Button size="sm" variant="outline" colorPalette="red" px={4} borderRadius="xl" onClick={() => onDelete(resource.id)}>
                                    <Icon as={LuTrash2} /> {t("admin.resources.delete")}
                                </Button>
                            </Flex>
                        </Box>
                        {idx < resources.length - 1 && <Separator />}
                    </Box>
                ))
            )}

            <DialogRoot open={open} onOpenChange={(e) => setOpen(e.open)} placement="center">
                <DialogContent maxW="lg" borderRadius="xl" boxShadow="xl">
                    <DialogHeader p={6} pb={2}>
                        <DialogTitle fontSize="lg" fontWeight="700">
                            {editingResource ? t("admin.resources.dialogTitleEdit") : t("admin.resources.dialogTitleCreate")}
                        </DialogTitle>
                    </DialogHeader>
                    <DialogBody px={6} py={4}>
                        <Flex direction="column" gap={3}>
                            <Input placeholder={t("admin.resources.titlePlaceholder")} p={3} border="1px solid" borderColor="border.default" value={form.title} onChange={(e) => setForm((prev) => ({ ...prev, title: e.target.value }))} borderRadius="lg" />
                            <Textarea placeholder={t("admin.resources.descriptionPlaceholder")} p={3} border="1px solid" borderColor="border.default" value={form.description} onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))} borderRadius="lg" rows={4} />
                            <Flex gap={2} direction={{ base: "column", md: "row" }}>
                                <NativeSelectRoot>
                                    <NativeSelectField
                                        value={form.category}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            handleCategoryChange(value);
                                        }}
                                    >
                                        <option value="">{t("admin.resources.selectCategory")}</option>
                                        {RESOURCE_CATEGORIES.map((category) => (
                                            <option key={category} value={category}>{category}</option>
                                        ))}
                                    </NativeSelectField>
                                </NativeSelectRoot>
                                <NativeSelectRoot>
                                    <NativeSelectField
                                        value={form.type}
                                        onChange={(e) => {
                                            const value = e.target.value;
                                            handleTypeChange(value);
                                        }}
                                    >
                                        {fileTypes.map((type) => (
                                            <option key={type} value={type}>{type}</option>
                                        ))}
                                    </NativeSelectField>
                                </NativeSelectRoot>
                            </Flex>
                            <Input placeholder={t("admin.resources.urlPlaceholder")} p={3} border="1px solid" borderColor="border.default" value={form.url} onChange={(e) => setForm((prev) => ({ ...prev, url: e.target.value }))} borderRadius="lg" />
                            <Text fontSize="xs" color="fg.muted">
                                {t("admin.resources.urlHelp")}
                            </Text>
                            {missingFields.length > 0 && (
                                <Text fontSize="xs" color="fg.muted">
                                    {t("admin.resources.missingHint", { fields: missingFields.join(", ") })}
                                </Text>
                            )}
                        </Flex>
                    </DialogBody>
                    <DialogFooter p={6} pt={4} gap={3}>
                        <Button variant="outline" px={4} borderRadius="xl" onClick={() => setOpen(false)}>
                            {t("admin.resources.cancel")}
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
                            {t("admin.resources.save")}
                        </Button>
                    </DialogFooter>
                    <DialogCloseTrigger />
                </DialogContent>
            </DialogRoot>
        </Box>
    );
}
