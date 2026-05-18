"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Box,
    Button,
    Input,
    Textarea,
    VStack,
    Text,
    SimpleGrid,
    Flex,
    Icon,
} from "@chakra-ui/react";
import { LuPhone } from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { registerStore, updateStore } from "../services";
import { Store } from "@/types/store";
import type { OwnerRef, UDVRegion } from "@/types/user";
import { ImageUpload } from "./ImageUpload";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import { REGIONS, CATEGORIES, validateProhibitedContent } from "@/lib/constants";
import { createLogger } from "@/lib/logger";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";

const log = createLogger("store-form");

const storeSchema = z.object({
    name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
    description: z.string().min(10, "Descrição deve ter pelo menos 10 caracteres"),
    region: z.string().min(1, "Selecione uma região"),
    categories: z.string().min(1, "Selecione pelo menos uma categoria"),
    whatsappPhone: z.string().min(10, "WhatsApp deve ter pelo menos 10 dígitos (ex: 11999998888)").max(15, "Número inválido"),
}).superRefine((data, ctx) => {
    const nameViolations = validateProhibitedContent(data.name);
    if (nameViolations.length > 0) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Nome contém termos proibidos: ${nameViolations.join(", ")}. Bebidas alcoólicas, sex shop e itens similares não são permitidos.`,
            path: ["name"],
        });
    }
    const descViolations = validateProhibitedContent(data.description);
    if (descViolations.length > 0) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Descrição contém termos proibidos: ${descViolations.join(", ")}. Bebidas alcoólicas, sex shop e itens similares não são permitidos.`,
            path: ["description"],
        });
    }
});

type StoreFormData = z.infer<typeof storeSchema>;

interface StoreFormProps {
    initialData?: Store;
    onSuccess?: () => void;
}

export function StoreForm({ initialData, onSuccess }: StoreFormProps) {
    const { user, profile } = useAuthStore();
    const [logoUrl, setLogoUrl] = useState(initialData?.logoImage || "");
    const [coverUrl, setCoverUrl] = useState(initialData?.coverImage || "");
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const {
        register,
        handleSubmit,
        formState: { errors },
    } = useForm<StoreFormData>({
        resolver: zodResolver(storeSchema),
        defaultValues: {
            name: initialData?.name || "",
            description: initialData?.description || "",
            region: initialData?.region || "",
            categories: initialData?.categories?.[0] || "",
            whatsappPhone: initialData?.whatsappPhone || "",
        },
    });

    const onSubmit = async (data: StoreFormData) => {
        if (!user) return;
        setLoading(true);

        try {
            const photoURL = profile?.photoURL || user.photoURL;
            const owner: OwnerRef = {
                uid: user.uid,
                displayName: profile?.displayName || user.displayName || "",
                email: profile?.email || user.email || "",
                phone: profile?.phone,
                ...(photoURL && { photoURL }),
            };

            const storeData = {
                name: data.name,
                description: data.description,
                region: data.region as UDVRegion,
                categories: [data.categories],
                whatsappPhone: data.whatsappPhone.replace(/\D/g, ""),
                logoImage: logoUrl,
                coverImage: coverUrl,
                owner,
            };

            if (initialData) {
                await updateStore(initialData.id, storeData);
                toaster.success({
                    title: "Loja atualizada!",
                });
                if (onSuccess) onSuccess();
            } else {
                // Use the new registerStore flow instead of legacy createStore
                const storeId = await registerStore(user.uid, {
                    name: storeData.name,
                    goal: "", // Default goal for full form creation
                    categories: storeData.categories,
                    owner: storeData.owner,
                });

                // Update with additional fields not handled by registerStore
                await updateStore(storeId, storeData);

                toaster.success({
                    title: "Loja criada com sucesso!",
                });
                router.push("/my-store");
            }
        } catch (error) {
            log.error("Failed to save store:", error);
            toaster.error({
                title: "Erro ao salvar loja.",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <VStack as="form" onSubmit={handleSubmit(onSubmit)} gap={6} align="stretch" w="100%">
            {/* Images */}
            <SimpleGrid columns={{ base: 1, md: 2 }} gap={6}>
                <ImageUpload
                    label="Logotipo da Loja"
                    path={`stores/${user?.uid}/logo`}
                    currentImage={logoUrl}
                    onImageUploaded={setLogoUrl}
                />
                <ImageUpload
                    label="Imagem de Capa"
                    path={`stores/${user?.uid}/cover`}
                    currentImage={coverUrl}
                    onImageUploaded={setCoverUrl}
                />
            </SimpleGrid>

            {/* Basic Info */}
            <Box>
                <Text fontWeight="medium" mb={2}>Nome da Loja</Text>
                <Input p={3} {...register("name")} placeholder="Ex: Artesanatos da Maria" />
                {errors.name && <Text color="error" fontSize="sm" mt={1}>{errors.name.message}</Text>}
            </Box>

            <Box>
                <Text fontWeight="medium" mb={2}>Descrição</Text>
                <Textarea p={3} {...register("description")} placeholder="Descreva sua loja..." rows={4} />
                {errors.description && <Text color="error" fontSize="sm" mt={1}>{errors.description.message}</Text>}
            </Box>

            {/* WhatsApp Phone - prominent field */}
            <Box>
                <Flex align="center" gap="6px" mb={2}>
                    <Icon as={LuPhone} boxSize="16px" color="green.500" />
                    <Text fontWeight="medium">WhatsApp da Loja</Text>
                </Flex>
                <Text fontSize="xs" color="fg.muted" mb={2}>
                    Este número será usado pelos compradores para enviar pedidos via WhatsApp
                </Text>
                <Input
                    p={3}
                    {...register("whatsappPhone")}
                    type="tel"
                    placeholder="Ex: 11999998888 (apenas números)"
                />
                {errors.whatsappPhone && <Text color="error" fontSize="sm" mt={1}>{errors.whatsappPhone.message}</Text>}
            </Box>

            <SimpleGrid columns={{ base: 1, md: 2 }} gap={4}>
                <Box>
                    <Text fontWeight="medium" mb={2}>Região</Text>
                    <Box border="1px solid" borderColor="border.default" borderRadius="md" px={3} py={2}>
                        <NativeSelectRoot size="sm">
                        <NativeSelectField
                            {...register("region")}
                        >
                            <option value="">Selecione a região</option>
                            {REGIONS.map((r) => (
                                <option key={r} value={r}>
                                    {r}
                                </option>
                            ))}
                        </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                    {errors.region && <Text color="error" fontSize="sm" mt={1}>{errors.region.message}</Text>}
                </Box>

                <Box>
                    <Text fontWeight="medium" mb={2}>Categoria Principal</Text>
                    <Box border="1px solid" borderColor="border.default" borderRadius="md" px={3} py={2}>
                        <NativeSelectRoot size="sm">
                        <NativeSelectField
                            {...register("categories")}
                        >
                            <option value="">Selecione uma categoria</option>
                            {CATEGORIES.map((c) => (
                                <option key={c} value={c}>
                                    {c}
                                </option>
                            ))}
                        </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                    {errors.categories && <Text color="error" fontSize="sm" mt={1}>{errors.categories.message}</Text>}
                </Box>
            </SimpleGrid>

            <Button
                type="submit"
                colorPalette="blue"
                size="lg"
                loading={loading}
                loadingText="Salvando..."
                bg="brand.primary"
                _hover={{ bg: "brand.primary.dark" }}
                mt={4}
            >
                {initialData ? "Atualizar Loja" : "Criar Loja"}
            </Button>
        </VStack>
    );
}
