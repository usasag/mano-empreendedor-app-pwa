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
    LuPencil,
} from "react-icons/lu";
import { useAuthStore } from "@/features/auth/store";
import { createDesapegaItem } from "@/features/desapega/services";
import imageCompression from "browser-image-compression";
import { DESAPEGA_CATEGORIES } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { validateProhibitedContent } from "@/lib/constants";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { fetchStates, fetchCitiesByState, type IBGEState, type IBGECity } from "@/lib/ibge";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const MotionBox = motion.create(Box);

export default function NewDesapegaItemPage() {
    const router = useRouter();
    const { t } = useLanguage();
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

    const CONDITIONS = [
        { value: "novo", label: t("desapega.conditionLabelNovo") || "Novo" },
        { value: "semi-novo", label: t("desapega.conditionLabelSemiNovo") || "Semi-novo" },
        { value: "usado", label: t("desapega.conditionLabelUsado") || "Usado" },
    ];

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
    const [editingLocation, setEditingLocation] = useState(false);
    const [states, setStates] = useState<IBGEState[]>([]);
    const [cities, setCities] = useState<IBGECity[]>([]);
    const [loadingStates, setLoadingStates] = useState(false);
    const [loadingCities, setLoadingCities] = useState(false);
    const [selectedStateId, setSelectedStateId] = useState<number | null>(null);
    const [selectedState, setSelectedState] = useState<string>("");
    const [selectedStateName, setSelectedStateName] = useState<string>("");
    const [selectedCity, setSelectedCity] = useState<string>("");

    useEffect(() => {
        if (!profile) return;
        setSelectedState(profile.state || "");
        setSelectedStateName(profile.stateName || profile.state || "");
        setSelectedCity(profile.city || "");
    }, [profile]);

    useEffect(() => {
        if (!editingLocation) return;

        const loadStates = async () => {
            setLoadingStates(true);
            try {
                const res = await fetchStates();
                setStates(res);

                if (selectedState) {
                    const match = res.find((s) => s.sigla === selectedState);
                    if (match) {
                        setSelectedStateId(match.id);
                    }
                }
            } catch {
                toaster.error({ title: t("desapega.stateLoadError") });
            } finally {
                setLoadingStates(false);
            }
        };

        void loadStates();
    }, [editingLocation, selectedState, t]);

    useEffect(() => {
        if (!editingLocation || !selectedStateId) {
            setCities([]);
            return;
        }

        const loadCities = async () => {
            setLoadingCities(true);
            try {
                const res = await fetchCitiesByState(selectedStateId);
                setCities(res);
            } catch {
                toaster.error({ title: t("desapega.cityLoadError") });
            } finally {
                setLoadingCities(false);
            }
        };

        void loadCities();
    }, [editingLocation, selectedStateId, t]);

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        if (images.length + files.length > 5) {
            toaster.error({ title: t("desapega.maxImagesError") });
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
            toaster.error({ title: t("desapega.fillRequiredError") });
            return;
        }

        if (images.length === 0) {
            toaster.error({ title: t("desapega.addOneImageError") });
            return;
        }

        if (!(selectedState || profile.state) || !(selectedCity || profile.city)) {
            toaster.error({ title: t("desapega.completeProfileError") });
            return;
        }

        setLoading(true);
        try {
            // Validate prohibited content
            const titleViolations = validateProhibitedContent(title);
            if (titleViolations.length > 0) {
                toaster.error({ title: t("desapega.titleProhibitedError", { terms: titleViolations.join(", ") }) });
                setLoading(false);
                return;
            }
            const descViolations = validateProhibitedContent(description);
            if (descViolations.length > 0) {
                toaster.error({ title: t("desapega.descProhibitedError", { terms: descViolations.join(", ") }) });
                setLoading(false);
                return;
            }

            const priceNumber = parseFloat(price.replace(/[R$\s.,]/g, "").replace(",", ".")) / 100;
            const originalPriceNumber = originalPrice
                ? parseFloat(originalPrice.replace(/[R$\s.,]/g, "").replace(",", ".")) / 100
                : undefined;

            // Compress images before upload
            const compressionOptions = {
                maxSizeMB: 1,
                maxWidthOrHeight: 1280,
                useWebWorker: true,
            };
            const compressedImages = await Promise.all(
                images.map((img) => imageCompression(img, compressionOptions))
            );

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
                    state: selectedState || profile.state || "",
                    stateName: selectedStateName || profile.stateName || profile.state || "",
                    city: selectedCity || profile.city || "",
                },
                compressedImages
            );

            toaster.success({ title: t("desapega.publishSuccess") });
            router.push("/desapega");
        } catch {
            toaster.error({ title: t("desapega.publishError") });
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
                            {t("desapega.backBtn")}
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="xl" fontWeight="800" color="fg.default">
                    {t("desapega.newAdTitle")}
                </Text>
            </MotionBox>

            {/* Form */}
            <Box p="24px">
                <Flex direction="column" gap="20px">
                    {/* Images */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="12px">
                            {t("desapega.imagesLabel")}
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
                            {t("desapega.titleLabel")}
                        </Text>
                        <Input
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder={t("desapega.titlePlaceholder")}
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
                            {t("desapega.descLabel")}
                        </Text>
                        <Textarea
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            placeholder={t("desapega.descPlaceholder")}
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
                            {t("desapega.originalPriceLabel")}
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
                            {t("desapega.priceTip")}
                        </Text>
                    </Box>

                    {/* Price */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            {t("desapega.priceLabel")}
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
                            {t("desapega.categoryLabel")}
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
                                <option value="">{t("desapega.selectCategoryPlaceholder")}</option>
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
                            {t("desapega.conditionLabel")}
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
                        <Flex align="center" justify="space-between" gap="8px" mb="8px">
                            <Flex align="center" gap="8px">
                            <Icon as={LuMapPin} boxSize="18px" color="brand.secondary" />
                            <Text fontSize="sm" fontWeight="600" color="fg.default">
                                {t("desapega.locationLabel")}
                            </Text>
                            </Flex>
                            <Button
                                size="xs"
                                variant="ghost"
                                onClick={() => setEditingLocation((prev) => !prev)}
                                px={2}
                            >
                                <Icon as={LuPencil} mr={1} />
                                {editingLocation ? t("desapega.closeLocationBtn") : t("desapega.editLocationBtn")}
                            </Button>
                        </Flex>
                        <Text fontSize="sm" color="fg.muted">
                            {(selectedCity || profile?.city || "Cidade não definida")}, {(selectedStateName || profile?.stateName || profile?.state || "Estado não definido")}
                        </Text>
                        <Text fontSize="xs" color="fg.muted" mt="4px">
                            {t("desapega.regionText", { region: profile?.region || "" })}
                        </Text>

                        {editingLocation && (
                            <Flex direction="column" gap={3} mt={3}>
                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>{t("desapega.stateLabel")}</Text>
                                    <NativeSelectRoot size="sm" disabled={loadingStates}>
                                        <NativeSelectField
                                            value={selectedStateId?.toString() || ""}
                                            onChange={(e) => {
                                                const nextId = Number(e.currentTarget.value);
                                                const state = states.find((s) => s.id === nextId);
                                                if (!state) return;
                                                setSelectedStateId(state.id);
                                                setSelectedState(state.sigla);
                                                setSelectedStateName(state.nome);
                                                setSelectedCity("");
                                            }}
                                        >
                                            <option value="">{loadingStates ? t("desapega.loadingStatesOption") : t("desapega.selectStateFirstOption")}</option>
                                            {states.map((s) => (
                                                <option key={s.id} value={s.id}>{s.nome}</option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>

                                <Box>
                                    <Text fontSize="xs" fontWeight="600" color="fg.muted" mb={1}>{t("desapega.cityLabel")}</Text>
                                    <NativeSelectRoot size="sm" disabled={!selectedStateId || loadingCities}>
                                        <NativeSelectField
                                            value={selectedCity}
                                            onChange={(e) => setSelectedCity(e.currentTarget.value)}
                                        >
                                            <option value="">
                                                {!selectedStateId
                                                    ? t("desapega.selectStateFirstOption")
                                                    : loadingCities
                                                        ? t("desapega.loadingCitiesOption")
                                                        : t("desapega.allCitiesOption")}
                                            </option>
                                            {cities.map((c) => (
                                                <option key={c.id} value={c.nome}>{c.nome}</option>
                                            ))}
                                        </NativeSelectField>
                                    </NativeSelectRoot>
                                </Box>
                            </Flex>
                        )}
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
                        disabled={loading || (editingLocation && (!selectedState || !selectedCity))}
                    >
                        {t("desapega.publishBtn")}
                    </Button>
                </Flex>
            </Box>
        </Box>
    );
}
