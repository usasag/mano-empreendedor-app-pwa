"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon, Input, Button, Textarea, Image } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuArrowLeft,
    LuImagePlus,
    LuX,
    LuMapPin,
    LuTag,
    LuDollarSign,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { createDesapegaItem } from "@/features/desapega/services";
import { DESAPEGA_CATEGORIES } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { validateProhibitedContent } from "@/lib/constants";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";

const MotionBox = motion.create(Box);

const CONDITIONS = [
    { value: "novo", label: "Novo" },
    { value: "semi-novo", label: "Semi-novo" },
    { value: "usado", label: "Usado" },
];

export default function NewDesapegaItemPage() {
    const router = useRouter();
    const { profile } = useAuthStore();
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [loading, setLoading] = useState(false);
    const [title, setTitle] = useState("");
    const [description, setDescription] = useState("");
    const [price, setPrice] = useState("");
    const [category, setCategory] = useState("");
    const [condition, setCondition] = useState<"novo" | "semi-novo" | "usado">("novo");
    const [images, setImages] = useState<File[]>([]);
    const [imagePreviews, setImagePreviews] = useState<string[]>([]);
    const previewsRef = useRef<string[]>([]);

    // Update ref when state changes to ensure we have the latest list for cleanup
    useEffect(() => {
        previewsRef.current = imagePreviews;
    }, [imagePreviews]);

    // Cleanup object URLs on unmount
    useEffect(() => {
        return () => {
            previewsRef.current.forEach((url) => URL.revokeObjectURL(url));
        };
    }, []);
    const [originalPrice, setOriginalPrice] = useState("");

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (images.length + files.length > 5) {
            toaster.error({ title: "Máximo de 5 imagens" });
            return;
        }
        
        const newPreviews = files.map((file) => URL.createObjectURL(file));

        setImages((prev) => [...prev, ...files]);
        setImagePreviews((prev) => [...prev, ...newPreviews]);
    };

    const removeImage = (index: number) => {
        URL.revokeObjectURL(imagePreviews[index]);
        const newImages = images.filter((_, i) => i !== index);
        const newPreviews = imagePreviews.filter((_, i) => i !== index);
        setImages(newImages);
        setImagePreviews(newPreviews);
    };

    const formatPriceInput = (value: string) => {
        const numeric = value.replace(/\D/g, "");
        const formatted = (Number(numeric) / 100).toLocaleString("pt-BR", {
            style: "currency",
            currency: "BRL",
        });
        return formatted;
    };

    const handleSubmit = async () => {
        if (!title || !description || !price || !category || !profile) {
            toaster.error({ title: "Preencha todos os campos obrigatórios" });
            return;
        }

        if (images.length === 0) {
            toaster.error({ title: "Adicione pelo menos uma imagem" });
            return;
        }

        if (!profile.state || !profile.city) {
            toaster.error({ title: "Complete seu perfil com cidade e estado" });
            return;
        }

        setLoading(true);
        try {
            // Validate prohibited content
            const titleViolations = validateProhibitedContent(title);
            if (titleViolations.length > 0) {
                toaster.error({ title: `Título contém termos proibidos: ${titleViolations.join(", ")}` });
                setLoading(false);
                return;
            }
            const descViolations = validateProhibitedContent(description);
            if (descViolations.length > 0) {
                toaster.error({ title: `Descrição contém termos proibidos: ${descViolations.join(", ")}` });
                setLoading(false);
                return;
            }

            const priceNumber = parseFloat(price.replace(/[R$\s.,]/g, "").replace(",", ".")) / 100;
            const originalPriceNumber = originalPrice
                ? parseFloat(originalPrice.replace(/[R$\s.,]/g, "").replace(",", ".")) / 100
                : undefined;

            await createDesapegaItem(
                {
                    title,
                    description,
                    price: priceNumber,
                    originalPrice: originalPriceNumber,
                    condition,
                    images: [],
                    status: "available",
                    category,
                    sellerId: profile.uid,
                    sellerName: profile.displayName,
                    sellerPhotoURL: profile.photoURL,
                    sellerPhone: profile.phone,
                    region: profile.region,
                    nucleo: profile.nucleo_local,
                    state: profile.state,
                    stateName: profile.stateName || profile.state,
                    city: profile.city,
                },
                images
            );

            toaster.success({ title: "Anúncio criado com sucesso!" });
            router.push("/desapega");
        } catch {
            toaster.error({ title: "Erro ao criar anúncio" });
        } finally {
            setLoading(false);
        }
    };

    return (
        <Box minH="100dvh" bg="bg.canvas">
            {/* Header */}
            <MotionBox
                initial={{ opacity: 0, y: -20 }}
                animate={{ opacity: 1, y: 0 }}
                bg="bg.surface"
                px="24px"
                pt="48px"
                pb="20px"
                borderBottom="1px solid"
                borderColor="border.default"
            >
                <Link href="/desapega">
                    <Flex align="center" gap="6px" mb="16px" opacity={0.7}>
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            Voltar
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="xl" fontWeight="800" color="fg.default">
                    Novo Anúncio
                </Text>
            </MotionBox>

            {/* Form */}
            <Box p="24px">
                <Flex direction="column" gap="20px">
                    {/* Images */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="12px">
                            Imagens (máx. 5)
                        </Text>
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleImageSelect}
                            style={{ display: "none" }}
                        />
                        <Flex gap="12px" wrap="wrap">
                            {imagePreviews.map((preview, index) => (
                                <Box
                                    key={index}
                                    position="relative"
                                    w="80px"
                                    h="80px"
                                    borderRadius="12px"
                                    overflow="hidden"
                                >
                                    <Image
                                        src={preview}
                                        alt={`Preview ${index + 1}`}
                                        w="100%"
                                        h="100%"
                                        objectFit="cover"
                                    />
                                    <Box
                                        position="absolute"
                                        top="4px"
                                        right="4px"
                                        bg="bg.surface"
                                        borderRadius="full"
                                        p="2px"
                                        cursor="pointer"
                                        onClick={() => removeImage(index)}
                                    >
                                        <Icon as={LuX} boxSize="14px" color="fg.default" />
                                    </Box>
                                </Box>
                            ))}
                            {images.length < 5 && (
                                <Box
                                    w="80px"
                                    h="80px"
                                    borderRadius="12px"
                                    border="2px dashed"
                                    borderColor="border.default"
                                    display="flex"
                                    alignItems="center"
                                    justifyContent="center"
                                    cursor="pointer"
                                    onClick={() => fileInputRef.current?.click()}
                                    _hover={{ borderColor: "brand.secondary", bg: "brand.secondary/5" }}
                                >
                                    <Icon as={LuImagePlus} boxSize="24px" color="fg.muted" />
                                </Box>
                            )}
                        </Flex>
                    </Box>

                    {/* Title */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            Título *
                        </Text>
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Ex: iPhone 13 Pro Max 256GB"
                            bg="bg.panel"
                            borderRadius="12px"
                            py="14px"
                            px="16px"
                            border="1.5px solid"
                            borderColor="border.default"
                            _focus={{ borderColor: "brand.secondary" }}
                        />
                    </Box>

                    {/* Description */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            Descrição *
                        </Text>
                        <Textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder="Descreva o item, condições de uso, defeitos (se houver)..."
                            bg="bg.panel"
                            borderRadius="12px"
                            py="14px"
                            px="16px"
                            border="1.5px solid"
                            borderColor="border.default"
                            _focus={{ borderColor: "brand.secondary" }}
                            minH="120px"
                            resize="none"
                        />
                    </Box>

                    {/* Original Price (New Value) */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            Valor quando novo (opcional)
                        </Text>
                        <Flex
                            align="center"
                            bg="bg.panel"
                            borderRadius="12px"
                            border="1.5px solid"
                            borderColor="border.default"
                            px="16px"
                            _focusWithin={{ borderColor: "brand.secondary" }}
                        >
                            <Icon as={LuDollarSign} boxSize="20px" color="fg.muted" mr="8px" />
                            <Input
                                value={originalPrice}
                                onChange={(e) => {
                                    const formatted = formatPriceInput(e.target.value);
                                    setOriginalPrice(formatted);
                                    // Auto-calculate 50% suggested price
                                    const numeric = e.target.value.replace(/\D/g, "");
                                    if (numeric && Number(numeric) > 0) {
                                        const halfValue = Math.floor(Number(numeric) / 2);
                                        setPrice((halfValue / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" }));
                                    }
                                }}
                                placeholder="R$ 0,00"
                                border="none"
                                bg="transparent"
                                py="14px"
                                px="0"
                                _focus={{ outline: "none", boxShadow: "none" }}
                            />
                        </Flex>
                        <Text fontSize="xs" color="fg.muted" mt="4px">
                            💡 O preço sugerido será 50% deste valor
                        </Text>
                    </Box>

                    {/* Price */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            Preço *
                        </Text>
                        <Flex
                            align="center"
                            bg="bg.panel"
                            borderRadius="12px"
                            border="1.5px solid"
                            borderColor="border.default"
                            px="16px"
                            _focusWithin={{ borderColor: "brand.secondary" }}
                        >
                            <Icon as={LuDollarSign} boxSize="20px" color="fg.muted" mr="8px" />
                            <Input
                                value={price}
                                onChange={(e) => setPrice(formatPriceInput(e.target.value))}
                                placeholder="R$ 0,00"
                                border="none"
                                bg="transparent"
                                py="14px"
                                px="0"
                                _focus={{ outline: "none", boxShadow: "none" }}
                            />
                        </Flex>
                    </Box>

                    {/* Category */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            Categoria *
                        </Text>
                        <Flex
                            align="center"
                            bg="bg.panel"
                            borderRadius="12px"
                            border="1.5px solid"
                            borderColor={category ? "brand.secondary" : "border.default"}
                            px="16px"
                        >
                            <Icon as={LuTag} boxSize="20px" color="fg.muted" mr="8px" />
                            <NativeSelectRoot flex="1" size="sm" bg="transparent" border="none">
                            <NativeSelectField
                                value={category}
                                onChange={(e) => setCategory(e.currentTarget.value)}
                                fontSize="sm"
                                bg="transparent"
                                border="none"
                            >
                                <option value="">Selecione uma categoria</option>
                                {DESAPEGA_CATEGORIES.map((cat: string) => (
                                    <option key={cat} value={cat}>{cat}</option>
                                ))}
                            </NativeSelectField>
                            </NativeSelectRoot>
                        </Flex>
                    </Box>

                    {/* Condition */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            Condição *
                        </Text>
                        <Flex gap="10px">
                            {CONDITIONS.map((cond) => (
                                <Box
                                    key={cond.value}
                                    as="button"
                                    onClick={(e: React.MouseEvent) => { e.preventDefault(); setCondition(cond.value as "novo" | "semi-novo" | "usado"); }}
                                    px="16px"
                                    py="10px"
                                    borderRadius="full"
                                    bg={condition === cond.value ? "brand.secondary" : "bg.panel"}
                                    color={condition === cond.value ? "white" : "fg.muted"}
                                    border="1.5px solid"
                                    borderColor={condition === cond.value ? "brand.secondary" : "border.default"}
                                    fontWeight="600"
                                    fontSize="sm"
                                    cursor="pointer"
                                    transition="all 0.2s"
                                    _hover={{ borderColor: "brand.secondary" }}
                                >
                                    {cond.label}
                                </Box>
                            ))}
                        </Flex>
                    </Box>

                    {/* Location Info */}
                    <Box
                        bg="bg.panel"
                        borderRadius="12px"
                        p="16px"
                    >
                        <Flex align="center" gap="8px" mb="8px">
                            <Icon as={LuMapPin} boxSize="18px" color="brand.secondary" />
                            <Text fontSize="sm" fontWeight="600" color="fg.default">
                                Localização
                            </Text>
                        </Flex>
                        <Text fontSize="sm" color="fg.muted">
                            {profile?.city || "Cidade não definida"}, {profile?.stateName || profile?.state || "Estado não definido"}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" mt="4px">
                            Região: {profile?.region}
                        </Text>
                    </Box>

                    {/* Submit */}
                    <Button
                        w="100%"
                        bg="linear-gradient(135deg, #14B8A6 0%, #0D9488 100%)"
                        color="white"
                        py="16px"
                        borderRadius="14px"
                        fontWeight="700"
                        fontSize="md"
                        mt="8px"
                        _hover={{ opacity: 0.9 }}
                        onClick={handleSubmit}
                        loading={loading}
                        disabled={loading}
                    >
                        Publicar Anúncio
                    </Button>
                </Flex>
            </Box>
        </Box>
    );
}
