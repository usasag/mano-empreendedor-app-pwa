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
} from "@chakra-ui/react";
import { createProduct, updateProduct } from "../services";
import { Product } from "@/types/store";
import type { UDVRegion } from "@/types/user";
import { MultiImageUpload } from "./MultiImageUpload";
import { useState } from "react";
import { useRouter } from "next/navigation";
import { toaster } from "@/components/ui/toaster";
import { createLogger } from "@/lib/logger";
import { validateProhibitedContent } from "@/lib/constants";

const log = createLogger("product-form");

const productSchema = z.object({
    title: z.string().min(3, "Título deve ter pelo menos 3 caracteres"),
    description: z.string().min(10, "Descrição deve ter pelo menos 10 caracteres"),
    price: z.string().min(1, "Preço é obrigatório"), // Tratando como string no input, convertendo depois
}).superRefine((data, ctx) => {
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
        formState: { errors },
    } = useForm<ProductFormData>({
        resolver: zodResolver(productSchema),
        defaultValues: {
            title: initialData?.title || "",
            description: initialData?.description || "",
            price: initialData?.price ? String(initialData.price) : "",
        },
    });

    const onSubmit = async (data: ProductFormData) => {
        if (!storeId) return;
        setLoading(true);

        try {
            const productData = {
                title: data.title,
                description: data.description,
                price: parseFloat(data.price),
                images: images,
                storeId,
                storeName,
                region,
                tags: [],
                is_featured: false,
            };

            if (initialData) {
                await updateProduct(storeId, initialData.id, productData);
                toaster.success({
                    title: "Produto atualizado!",
                });
            } else {
                await createProduct(storeId, productData);
                toaster.success({
                    title: "Produto criado com sucesso!",
                });
            }
            router.push("/my-store");
        } catch (error) {
            log.error("Failed to save product:", error);
            toaster.error({
                title: "Erro ao salvar produto.",
            });
        } finally {
            setLoading(false);
        }
    };

    return (
        <VStack as="form" onSubmit={handleSubmit(onSubmit)} gap={6} align="stretch" w="100%">
            <MultiImageUpload
                label="Fotos do Produto"
                basePath={`products/${storeId}`}
                currentImages={images}
                onImagesChanged={setImages}
                maxImages={5}
            />

            <Box>
                <Text fontWeight="medium" mb={2}>Título do Produto</Text>
                <Input p={4} {...register("title")} placeholder="Ex: Bolo de Pote" />
                {errors.title && <Text color="red.500" fontSize="sm" mt={1}>{errors.title.message}</Text>}
            </Box>

            <Box>
                <Text fontWeight="medium" mb={2}>Preço (R$)</Text>
                <Input
                    p={4}
                    {...register("price")}
                    type="number"
                    step="0.01"
                    placeholder="0.00"
                />
                {errors.price && <Text color="red.500" fontSize="sm" mt={1}>{errors.price.message}</Text>}
            </Box>

            <Box>
                <Text fontWeight="medium" mb={2}>Descrição</Text>
                <Textarea p={4} {...register("description")} placeholder="Detalhes do produto..." rows={4} />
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
                {initialData ? "Atualizar Produto" : "Criar Produto"}
            </Button>
        </VStack>
    );
}
