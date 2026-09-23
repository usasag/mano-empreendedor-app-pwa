"use client";

import { useState, useRef, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Box, Flex, Text, Icon, Input, Button, Textarea } from "@chakra-ui/react";
import { motion } from "framer-motion";
import {
    LuArrowLeft,
    LuImagePlus,
    LuX,
    LuTag,
    LuDollarSign,
    LuHandshake,
} from "react-icons/lu";
import imageCompression from "browser-image-compression";
import { useAuthStore } from "@/features/auth/store";
import { createDesapegaItem, updateDesapegaItem } from "@/features/desapega/services";
import { uploadToR2, deleteFromR2 } from "@/lib/storage/r2";
import { DESAPEGA_CATEGORIES, type DesapegaItem, type DesapegaItemCondition } from "@/types";
import { toaster } from "@/components/ui/toaster";
import { FitImage } from "@/components/ui/fit-image";
import { ImageSizeHint } from "@/components/ui/image-size-hint";
import { validateProhibitedContent } from "@/lib/constants";
import { compressionFor } from "@/lib/images/specs";
import { NativeSelectRoot, NativeSelectField } from "@/components/ui/native-select";
import { useLanguage } from "@/lib/i18n/LanguageProvider";
import { createLogger } from "@/lib/logger";
import { DesapegaLocationField } from "./DesapegaLocationField";

const log = createLogger("desapega-form");

const MotionBox = motion.create(Box);

const MAX_IMAGES = 5;

/** An image already saved (url) or picked in this session (file + object URL). */
type ImageEntry = { src: string; file?: File };

function formatPriceInput(value: string) {
    const numeric = value.replace(/\D/g, "");
    return (Number(numeric) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function parsePriceInput(value: string) {
    return Number(value.replace(/\D/g, "")) / 100;
}

function priceToInput(value?: number) {
    return value ? value.toLocaleString("pt-BR", { style: "currency", currency: "BRL" }) : "";
}

interface DesapegaItemFormProps {
    /** When given, the form edits this listing instead of creating one. */
    item?: DesapegaItem;
}

export function DesapegaItemForm({ item }: DesapegaItemFormProps) {
    const router = useRouter();
    const { t } = useLanguage();
    const { profile } = useAuthStore();
    const isEdit = Boolean(item);
    const fileInputRef = useRef<HTMLInputElement>(null);
    const [loading, setLoading] = useState(false);
    const [title, setTitle] = useState(item?.title ?? "");
    const [description, setDescription] = useState(item?.description ?? "");
    const [price, setPrice] = useState(item?.priceNegotiable ? "" : priceToInput(item?.price));
    const [priceNegotiable, setPriceNegotiable] = useState(item?.priceNegotiable ?? false);
    const [originalPrice, setOriginalPrice] = useState(priceToInput(item?.originalPrice));
    const [category, setCategory] = useState(item?.category ?? "");
    const [condition, setCondition] = useState<DesapegaItemCondition>(item?.condition ?? "novo");
    const [images, setImages] = useState<ImageEntry[]>(() => (item?.images ?? []).map((src) => ({ src })));
    const imagesRef = useRef<ImageEntry[]>([]);

    const CONDITIONS: { value: DesapegaItemCondition; label: string }[] = [
        { value: "novo", label: t("desapega.conditionLabelNovo") },
        { value: "semi-novo", label: t("desapega.conditionLabelSemiNovo") },
        { value: "usado", label: t("desapega.conditionLabelUsado") },
    ];

    useEffect(() => {
        imagesRef.current = images;
    }, [images]);

    // Object URLs of picked files outlive the component unless released.
    useEffect(() => {
        return () => {
            imagesRef.current.forEach((entry) => entry.file && URL.revokeObjectURL(entry.src));
        };
    }, []);

    const [editingLocation, setEditingLocation] = useState(false);
    const [selectedState, setSelectedState] = useState<string>(item?.state ?? "");
    const [selectedStateName, setSelectedStateName] = useState<string>(item?.stateName ?? "");
    const [selectedCity, setSelectedCity] = useState<string>(item?.city ?? "");

    useEffect(() => {
        if (!profile || item) return;
        setSelectedState(profile.state || "");
        setSelectedStateName(profile.stateName || profile.state || "");
        setSelectedCity(profile.city || "");
    }, [profile, item]);

    const handleImageSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
        const files = Array.from(e.target.files || []);
        e.target.value = "";
        if (images.length + files.length > MAX_IMAGES) {
            toaster.error({ title: t("desapega.maxImagesError") });
            return;
        }
        setImages((prev) => [...prev, ...files.map((file) => ({ src: URL.createObjectURL(file), file }))]);
    };

    const removeImage = (index: number) => {
        const entry = images[index];
        if (entry?.file) URL.revokeObjectURL(entry.src);
        setImages((prev) => prev.filter((_, i) => i !== index));
    };

    const handleSubmit = async () => {
        if (!title || !description || !category || !profile) {
            toaster.error({ title: t("desapega.fillRequiredError") });
            return;
        }

        const priceNumber = priceNegotiable ? 0 : parsePriceInput(price);
        if (!priceNegotiable && priceNumber <= 0) {
            toaster.error({ title: t("desapega.priceRequiredError") });
            return;
        }

        if (images.length === 0) {
            toaster.error({ title: t("desapega.addOneImageError") });
            return;
        }

        const state = selectedState;
        const city = selectedCity;
        if (!state || !city) {
            toaster.error({ title: t(state ? "desapega.selectCityError" : "desapega.completeProfileError") });
            return;
        }

        const titleViolations = validateProhibitedContent(title);
        if (titleViolations.length > 0) {
            toaster.error({ title: t("desapega.titleProhibitedError", { terms: titleViolations.join(", ") }) });
            return;
        }
        const descViolations = validateProhibitedContent(description);
        if (descViolations.length > 0) {
            toaster.error({ title: t("desapega.descProhibitedError", { terms: descViolations.join(", ") }) });
            return;
        }

        setLoading(true);
        try {
            const originalPriceNumber = originalPrice ? parsePriceInput(originalPrice) : undefined;

            // Upload new picks in their on-screen order; saved images keep their URL.
            const imageUrls = await Promise.all(
                images.map(async (entry) => {
                    if (!entry.file) return entry.src;
                    const compressed = await imageCompression(entry.file, compressionFor("desapegaPhoto"));
                    const { url } = await uploadToR2(compressed, "desapega");
                    return url;
                })
            );

            const fields = {
                title,
                description,
                price: priceNumber,
                priceNegotiable,
                condition,
                category,
                state,
                stateName: selectedStateName || state,
                city,
            };

            if (item) {
                await updateDesapegaItem(item.id, {
                    ...fields,
                    // 0 rather than undefined: an omitted field would keep the old value.
                    originalPrice: originalPriceNumber ?? 0,
                    images: imageUrls,
                });
                const removed = item.images.filter((url) => !imageUrls.includes(url));
                removed.forEach((url) =>
                    deleteFromR2(url).catch((error) => log.warn("Failed to delete R2 object:", url, error))
                );
                toaster.success({ title: t("desapega.saveSuccess") });
                router.push(`/desapega/item/${item.id}`);
            } else {
                await createDesapegaItem(
                    {
                        ...fields,
                        originalPrice: originalPriceNumber,
                        images: [],
                        status: "available",
                        sellerId: profile.uid,
                        sellerName: profile.displayName,
                        sellerPhotoURL: profile.photoURL,
                        sellerPhone: profile.phone,
                        region: profile.region,
                        nucleo: profile.nucleo_local,
                    },
                    imageUrls
                );
                toaster.success({ title: t("desapega.publishSuccess") });
                router.push("/desapega");
            }
        } catch (error) {
            log.error("Failed to save listing:", error);
            toaster.error({ title: t(isEdit ? "desapega.saveError" : "desapega.publishError") });
        } finally {
            setLoading(false);
        }
    };

    const fieldBoxStyles = {
        align: "center",
        bg: "bg.panel",
        borderRadius: "12px",
        border: "1.5px solid",
        borderColor: "border.default",
        px: "16px",
        _focusWithin: { borderColor: "brand.secondary" },
    } as const;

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
                <Link href={item ? `/desapega/item/${item.id}` : "/desapega"}>
                    <Flex align="center" gap="6px" mb="16px" minH="44px" opacity={0.7} w="fit-content">
                        <Icon as={LuArrowLeft} boxSize="20px" />
                        <Text fontSize="sm" fontWeight="500">
                            {t("desapega.backBtn")}
                        </Text>
                    </Flex>
                </Link>
                <Text fontSize="xl" fontWeight="800" color="fg.default">
                    {t(isEdit ? "desapega.editAdTitle" : "desapega.newAdTitle")}
                </Text>
            </MotionBox>

            {/* Form */}
            <Box p="24px" maxW="720px" mx="auto">
                <Flex direction="column" gap="20px">
                    {/* Images */}
                    <Box>
                        <Text fontSize="sm" fontWeight="600" color="fg.default" mb="2px">
                            {t("desapega.imagesLabel")}
                        </Text>
                        <ImageSizeHint kind="desapegaPhoto" mb="12px" />
                        <input
                            ref={fileInputRef}
                            type="file"
                            accept="image/*"
                            multiple
                            onChange={handleImageSelect}
                            style={{ display: "none" }}
                        />
                        <Flex gap="12px" wrap="wrap">
                            {images.map((entry, index) => (
                                <FitImage
                                    key={`${index}-${entry.src}`}
                                    src={entry.src}
                                    alt={t("images.imageAlt", { index: index + 1 })}
                                    kind="desapegaPhoto"
                                    w="80px"
                                    borderRadius="12px"
                                >
                                    <Box
                                        as="button"
                                        aria-label={t("images.removeImage", { index: index + 1 })}
                                        position="absolute"
                                        top="4px"
                                        right="4px"
                                        w="28px"
                                        h="28px"
                                        display="flex"
                                        alignItems="center"
                                        justifyContent="center"
                                        bg="bg.surface"
                                        borderRadius="full"
                                        boxShadow="sm"
                                        cursor="pointer"
                                        onClick={() => removeImage(index)}
                                    >
                                        <Icon as={LuX} boxSize="14px" color="fg.default" />
                                    </Box>
                                </FitImage>
                            ))}
                            {images.length < MAX_IMAGES && (
                                <Box
                                    as="button"
                                    aria-label={t("images.add")}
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
                        <Text asChild display="block" fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            <label htmlFor="desapega-title">{t("desapega.titleLabel")}</label>
                        </Text>
                        <Input
                            id="desapega-title"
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
                        <Text asChild display="block" fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                            <label htmlFor="desapega-description">{t("desapega.descLabel")}</label>
                        </Text>
                        <Textarea
                            id="desapega-description"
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
                            resize="vertical"
                        />
                    </Box>

                    {/* Negotiable price */}
                    <Box
                        as="button"
                        role="switch"
                        aria-checked={priceNegotiable}
                        onClick={() => setPriceNegotiable((v) => !v)}
                        display="flex"
                        alignItems="center"
                        gap="12px"
                        textAlign="left"
                        bg={priceNegotiable ? "brand.secondary/10" : "bg.panel"}
                        border="1.5px solid"
                        borderColor={priceNegotiable ? "brand.secondary" : "border.default"}
                        borderRadius="12px"
                        px="16px"
                        py="12px"
                        cursor="pointer"
                        transition="all 0.2s"
                        _hover={{ borderColor: "brand.secondary" }}
                    >
                        <Icon as={LuHandshake} boxSize="22px" color={priceNegotiable ? "brand.secondary" : "fg.muted"} flexShrink={0} />
                        <Box flex="1">
                            <Text fontSize="sm" fontWeight="600" color="fg.default">
                                {t("desapega.priceNegotiableToggle")}
                            </Text>
                            <Text fontSize="xs" color="fg.muted">
                                {t("desapega.priceNegotiableHint")}
                            </Text>
                        </Box>
                        <Box
                            aria-hidden="true"
                            w="40px"
                            h="24px"
                            borderRadius="full"
                            bg={priceNegotiable ? "brand.secondary" : "bg.muted"}
                            position="relative"
                            flexShrink={0}
                            transition="background 0.2s"
                        >
                            <Box
                                position="absolute"
                                top="3px"
                                left={priceNegotiable ? "19px" : "3px"}
                                w="18px"
                                h="18px"
                                borderRadius="full"
                                bg="white"
                                boxShadow="sm"
                                transition="left 0.2s"
                            />
                        </Box>
                    </Box>

                    {!priceNegotiable && (
                        <>
                            {/* Original Price (New Value) */}
                            <Box>
                                <Text asChild display="block" fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                    <label htmlFor="desapega-original-price">{t("desapega.originalPriceLabel")}</label>
                                </Text>
                                <Flex {...fieldBoxStyles}>
                                    <Icon as={LuDollarSign} boxSize="20px" color="fg.muted" mr="8px" />
                                    <Input
                                        id="desapega-original-price"
                                        inputMode="numeric"
                                        value={originalPrice}
                                        onChange={(e) => {
                                            setOriginalPrice(formatPriceInput(e.target.value));
                                            // Suggest half of the value when new
                                            const numeric = e.target.value.replace(/\D/g, "");
                                            if (numeric && Number(numeric) > 0) {
                                                setPrice(formatPriceInput(String(Math.floor(Number(numeric) / 2))));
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
                                <Text asChild display="block" fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                                    <label htmlFor="desapega-price">{t("desapega.priceLabel")}</label>
                                </Text>
                                <Flex {...fieldBoxStyles}>
                                    <Icon as={LuDollarSign} boxSize="20px" color="fg.muted" mr="8px" />
                                    <Input
                                        id="desapega-price"
                                        inputMode="numeric"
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
                        </>
                    )}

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
                                    aria-label={t("desapega.categoryLabel")}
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
                        <Flex gap="10px" wrap="wrap">
                            {CONDITIONS.map((cond) => (
                                <Box
                                    key={cond.value}
                                    as="button"
                                    aria-pressed={condition === cond.value}
                                    onClick={() => setCondition(cond.value)}
                                    px="16px"
                                    minH="44px"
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

                    <DesapegaLocationField
                        state={selectedState}
                        stateName={selectedStateName}
                        city={selectedCity}
                        region={item?.region || profile?.region || ""}
                        editing={editingLocation}
                        onEditingChange={setEditingLocation}
                        onChange={(next) => {
                            setSelectedState(next.state);
                            setSelectedStateName(next.stateName);
                            setSelectedCity(next.city);
                        }}
                    />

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
                        {t(isEdit ? "desapega.saveBtn" : "desapega.publishBtn")}
                    </Button>
                </Flex>
            </Box>
        </Box>
    );
}
