"use client";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import * as z from "zod";
import {
    Box,
    Button,
    chakra,
    Input,
    Textarea,
    VStack,
    Text,
} from "@chakra-ui/react";
import { createProduct, updateProduct } from "../services";
import { Product } from "@/types/store";
import type { UDVRegion } from "@/types/user";
import { MultiImageUpload } from "./MultiImageUpload";
import { deleteFromR2 } from "@/lib/storage/r2";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";
import { validateProhibitedContent } from "@/lib/constants";

const log = createLogger("product-form");

const productSchema = z.object({
    title: z.string().min(3, "Título deve ter pelo menos 3 caracteres"),
    description: z.string().min(10, "Descrição deve ter pelo menos 10 caracteres"),
    // Kept as a string here and converted on submit; empty is allowed only
    // when the seller says the value is agreed per job.
    price: z.string(),
    priceOnRequest: z.boolean(),
}).superRefine((data, ctx) => {
    if (!data.priceOnRequest) {
        const value = Number(data.price.replace(",", "."));
        if (!data.price.trim()) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "Informe o preço, ou marque “Preço a combinar”.",
                path: ["price"],
            });
        } else if (!Number.isFinite(value) || value <= 0) {
            ctx.addIssue({
                code: z.ZodIssueCode.custom,
                message: "O preço deve ser maior que zero.",
                path: ["price"],
            });
        }
    }
    const titleViolations = validateProhibitedContent(data.title);
    if (titleViolations.length > 0) {
        ctx.addIssue({
            code: z.ZodIssueCode.custom,
            message: `Título contém termos proibidos: ${titleViolations.join(", ")}. Bebidas alcoólicas, sex shop e itens similares não são permitidos.`,
            path: ["title"],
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

type ProductFormData = z.infer<typeof productSchema>;

interface ProductFormProps {
    storeId: string;
    storeName: string;
    region: UDVRegion | "";
    initialData?: Product;
}

export function ProductForm({ storeId, storeName, region, initialData }: ProductFormProps) {
    const [images, setImages] = useState<string[]>(initialData?.images || []);
    const [loading, setLoading] = useState(false);
    const router = useRouter();

    const {
        register,
        handleSubmit,
        watch,
        formState: { errors },
    } = useForm<ProductFormData>({
        resolver: zodResolver(productSchema),
        defaultValues: {
            title: initialData?.title || "",
            description: initialData?.description || "",
            price: initialData?.price ? String(initialData.price) : "",
            priceOnRequest: initialData?.priceOnRequest ?? false,
        },
    });

    // Watched rather than read on submit: the price field has to disappear the
    // moment the seller ticks the box, not when they try to save.
    const priceOnRequest = watch("priceOnRequest");

    const onSubmit = async (data: ProductFormData) => {
        if (!storeId) return;
        setLoading(true);

        try {
            const productData = {
                title: data.title,
                description: data.description,
                // An item to be quoted carries no number; storing 0 keeps every
                // total honest, and `priceOnRequest` stops it being printed.
                price: data.priceOnRequest ? 0 : parseFloat(data.price.replace(",", ".")),
                priceOnRequest: data.priceOnRequest,
                images: images,
                storeId,
                storeName,
                region,
                tags: [],
                is_featured: false,
            };

            if (initialData) {
                await updateProduct(storeId, initialData.id, productData);
                // Saved photos removed in the form are only deleted once the
                // product no longer points at them.
                (initialData.images || [])
                    .filter((url) => !images.includes(url))
                    .forEach((url) =>
                        deleteFromR2(url).catch((error) => log.warn("Failed to delete R2 object:", url, error))
                    );
                toaster.success({
                    title: "Item atualizado!",
                });
            } else {
                await createProduct(storeId, productData);
                toaster.success({
                    title: "Item criado com sucesso!",
                });
            }
            router.push("/my-store");
        } catch (error) {
            log.error("Failed to save product:", error);
            toaster.error({
                title: "Erro ao salvar.",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <VStack as="form" onSubmit={handleSubmit(onSubmit)} gap={6} align="stretch" w="100%">
            <MultiImageUpload
                label="Fotos do Produto ou Serviço"
                basePath={`products/${storeId}`}
                currentImages={images}
                onImagesChanged={setImages}
                maxImages={5}
            />

            <Box>
                <Text fontWeight="medium" mb={2}>Título do Produto ou Serviço</Text>
                <Input p={4} {...register("title")} placeholder="Ex: Bolo de Pote" />
                {errors.title && <Text color="red.500" fontSize="sm" mt={1}>{errors.title.message}</Text>}
            </Box>

            <Box>
                <Text fontWeight="medium" mb={2}>Preço</Text>
                {!priceOnRequest && (
                    <>
                        <Input
                            p={4}
                            {...register("price")}
                            type="number"
                            step="0.01"
                            min="0"
                            placeholder="0,00"
                            aria-label="Preço em reais"
                        />
                        {errors.price && (
                            <Text color="red.500" fontSize="sm" mt={1}>{errors.price.message}</Text>
                        )}
                    </>
                )}

                {/* A real row with its own surface and border: a bare checkbox on
                    the card background does not read as something you can tap. */}
                <chakra.label
                    htmlFor="priceOnRequest"
                    display="flex"
                    alignItems="flex-start"
                    gap={3}
                    mt={priceOnRequest ? 0 : 3}
                    minH="44px"
                    px={4}
                    py={3}
                    bg="bg.muted"
                    borderWidth="1px"
                    borderColor={priceOnRequest ? "brand.primary" : "border.default"}
                    borderRadius="lg"
                    cursor="pointer"
                    _hover={{ borderColor: "brand.primary" }}
                >
                    <chakra.input
                        id="priceOnRequest"
                        type="checkbox"
                        {...register("priceOnRequest")}
                        w="20px"
                        h="20px"
                        mt="2px"
                        flexShrink={0}
                        accentColor="var(--chakra-colors-brand-primary)"
                        cursor="pointer"
                    />
                    <Box>
                        <Text fontWeight="600" color="fg.default">Preço a combinar</Text>
                        <Text fontSize="xs" color="fg.muted">
                            Para serviços que dependem de orçamento — arquitetura, reformas,
                            consultoria. O item aparece como “A combinar” e o valor é acertado
                            com o cliente pelo WhatsApp.
                        </Text>
                    </Box>
                </chakra.label>
            </Box>

            <Box>
                <Text fontWeight="medium" mb={2}>Descrição</Text>
                <Textarea p={4} {...register("description")} placeholder="Detalhes do produto ou serviço..." rows={4} />
                {errors.description && <Text color="red.500" fontSize="sm" mt={1}>{errors.description.message}</Text>}
            </Box>

            <Button
                type="submit"
                colorPalette="blue"
                size="lg"
                loading={loading}
                loadingText="Salvando..."
                bg="brand.primary"
                _hover={{ bg: "brand.primary.dark" }}
            >
                {initialData ? "Atualizar" : "Cadastrar"}
            </Button>
        </VStack>
    );
}
