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
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import { REGIONS, CATEGORIES, isOutsideBrazilRegion, validateProhibitedContent } from "@/lib/constants";
import { createLogger } from "@/lib/logger";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { fetchStates, fetchCitiesByStateSigla, type IBGEState, type IBGECity } from "@/lib/ibge";

const log = createLogger("store-form");

const storeSchema = z.object({
    name: z.string().min(3, "Nome deve ter pelo menos 3 caracteres"),
    description: z.string().min(10, "Descrição deve ter pelo menos 10 caracteres"),
    region: z.string().min(1, "Selecione uma região"),
    categories: z.string().min(1, "Selecione pelo menos uma categoria"),
    whatsappPhone: z.string().min(10, "WhatsApp deve ter pelo menos 10 dígitos (ex: 11999998888)").max(15, "Número inválido"),
    // Optional so that saving an existing shop never becomes impossible, but
    // this is what the "cidade/estado" filter in the Mercado searches on: a
    // shop that leaves it blank will not show up under any city.
    state: z.string(),
    city: z.string(),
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
        watch,
        setValue,
        formState: { errors },
    } = useForm<StoreFormData>({
        resolver: zodResolver(storeSchema),
        defaultValues: {
            name: initialData?.name || "",
            description: initialData?.description || "",
            region: initialData?.region || "",
            categories: initialData?.categories?.[0] || "",
            whatsappPhone: initialData?.whatsappPhone || "",
            // Prefilled from the owner's own address when the shop has none,
            // so most sellers only have to confirm it.
            state: initialData?.state || profile?.state || "",
            city: initialData?.city || profile?.city || "",
        },
    });

    const selectedState = watch("state");
    const selectedCity = watch("city");
    // The 18ª and 19ª Regiões are outside Brazil, so the IBGE list has nothing
    // for them. Without this they saw a state picker that could not contain
    // their state, a city picker locked shut, and a note telling them to fill
    // in an address they had no way to enter.
    const outsideBrazil = isOutsideBrazilRegion(watch("region") as UDVRegion | "");
    const [states, setStates] = useState<IBGEState[]>([]);
    const [cities, setCities] = useState<IBGECity[]>([]);
    const [loadingCities, setLoadingCities] = useState(false);

    useEffect(() => {
        fetchStates()
            .then(setStates)
            .catch((err) => log.error("Failed to load states:", err));
    }, []);

    useEffect(() => {
        if (outsideBrazil || !selectedState) {
            setCities([]);
            return;
        }
        let cancelled = false;
        setLoadingCities(true);
        fetchCitiesByStateSigla(selectedState)
            .then((list) => {
                if (!cancelled) setCities(list);
            })
            .catch((err) => log.error("Failed to load cities:", err))
            .finally(() => {
                if (!cancelled) setLoadingCities(false);
            });
        return () => {
            cancelled = true;
        };
    }, [outsideBrazil, selectedState]);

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
                state: data.state,
                city: data.city,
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
                    kind="storeLogo"
                    path={`stores/${user?.uid}/logo`}
                    currentImage={logoUrl}
                    onImageUploaded={setLogoUrl}
                />
                <ImageUpload
                    label="Imagem de Capa"
                    kind="storeCover"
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

                {outsideBrazil ? (
                    <Box gridColumn={{ md: "span 2" }}>
                        <Text fontWeight="medium" mb={2}>Cidade e país</Text>
                        <Input
                            p={3}
                            value={selectedCity}
                            onChange={(e) => {
                                setValue("city", e.target.value);
                                // No UF exists outside Brazil; keeping a stale
                                // one would file the shop under a Brazilian state.
                                setValue("state", "");
                            }}
                            placeholder="Ex: Amsterdã, Holanda"
                            aria-label="Cidade e país da loja"
                        />
                    </Box>
                ) : (
                <>
                <Box>
                    <Text fontWeight="medium" mb={2}>Estado</Text>
                    <Box border="1px solid" borderColor="border.default" borderRadius="md" px={3} py={2}>
                        <NativeSelectRoot size="sm">
                            <NativeSelectField
                                aria-label="Estado da loja"
                                value={selectedState}
                                onChange={(e) => {
                                    // A city belongs to one state; keeping the old
                                    // one would save a pair that does not exist.
                                    setValue("state", e.target.value);
                                    setValue("city", "");
                                }}
                            >
                                <option value="">Selecione o estado</option>
                                {states.map((uf) => (
                                    <option key={uf.id} value={uf.sigla}>
                                        {uf.nome} ({uf.sigla})
                                    </option>
                                ))}
                            </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                </Box>

                <Box>
                    <Text fontWeight="medium" mb={2}>Cidade</Text>
                    <Box border="1px solid" borderColor="border.default" borderRadius="md" px={3} py={2}>
                        <NativeSelectRoot size="sm" disabled={!selectedState || loadingCities}>
                            <NativeSelectField
                                aria-label="Cidade da loja"
                                value={selectedCity}
                                onChange={(e) => setValue("city", e.target.value)}
                            >
                                <option value="">
                                    {!selectedState
                                        ? "Selecione o estado primeiro"
                                        : loadingCities
                                            ? "Carregando cidades..."
                                            : "Selecione a cidade"}
                                </option>
                                {cities.map((c) => (
                                    <option key={c.id} value={c.nome}>
                                        {c.nome}
                                    </option>
                                ))}
                            </NativeSelectField>
                        </NativeSelectRoot>
                    </Box>
                </Box>
                </>
                )}
            </SimpleGrid>

            <Box colorPalette="blue" bg="colorPalette.subtle" borderWidth="1px" borderColor="colorPalette.muted" borderRadius="lg" px={4} py={3}>
                <Text fontSize="xs" color="fg.default">
                    Informe a cidade e o estado para que sua loja apareça quando alguém
                    filtrar o Mercado por localização. Sem isso, ela só aparece em buscas
                    sem filtro de cidade.
                </Text>
            </Box>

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
