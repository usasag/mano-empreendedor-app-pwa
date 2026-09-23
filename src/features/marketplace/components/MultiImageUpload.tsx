"use client";

import { Box, Flex, Text, Icon, Spinner, chakra } from "@chakra-ui/react";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import { LuUpload, LuX, LuPlus } from "react-icons/lu";
import { uploadToR2, deleteFromR2 } from "@/lib/storage/r2";
import { createLogger } from "@/lib/logger";
import { compressionFor, type ImageKind } from "@/lib/images/specs";
import { FitImage } from "@/components/ui/fit-image";
import { ImageSizeHint } from "@/components/ui/image-size-hint";
import { toaster } from "@/components/ui/toaster";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const log = createLogger("multi-image-upload");

interface MultiImageUploadProps {
    onImagesChanged: (urls: string[]) => void;
    basePath: string; // e.g., "products/{storeId}"
    kind?: ImageKind;
    label?: string;
    description?: string;
    currentImages?: string[];
    maxImages?: number;
}

export function MultiImageUpload({
    onImagesChanged,
    basePath,
    kind = "productPhoto",
    label,
    description,
    currentImages = [],
    maxImages = 5,
}: MultiImageUploadProps) {
    const { t } = useLanguage();
    const [images, setImages] = useState<string[]>(currentImages);
    // Photos already saved on the product stay in storage until the form is saved.
    const [savedImages] = useState(() => new Set(currentImages));
    const [uploading, setUploading] = useState(false);

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            const remaining = maxImages - images.length;
            if (remaining <= 0) return;

            const filesToUpload = acceptedFiles.slice(0, remaining);
            setUploading(true);

            try {
                const options = compressionFor(kind);

                const uploadPromises = filesToUpload.map(async (file) => {
                    const compressedFile = await imageCompression(file, options);
                    const { url } = await uploadToR2(compressedFile, basePath);
                    return url;
                });

                const newUrls = await Promise.all(uploadPromises);
                const updated = [...images, ...newUrls];
                setImages(updated);
                onImagesChanged(updated);
            } catch (error) {
                log.error("Upload failed:", error);
                toaster.error({ title: t("images.uploadError") });
            } finally {
                setUploading(false);
            }
        },
        [images, maxImages, basePath, kind, onImagesChanged, t]
    );

    const removeImage = (index: number) => {
        const removedUrl = images[index];
        const updated = images.filter((_, i) => i !== index);
        setImages(updated);
        onImagesChanged(updated);

        if (removedUrl && !savedImages.has(removedUrl)) {
            deleteFromR2(removedUrl).catch((error) => {
                log.warn("Failed to delete R2 object:", removedUrl, error);
            });
        }
    };

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "image/*": [".jpeg", ".png", ".jpg", ".webp"],
        },
        maxFiles: maxImages - images.length,
        multiple: true,
        disabled: uploading || images.length >= maxImages,
    });

    return (
        <Box w="100%">
            {label && (
                <Text fontSize="sm" fontWeight="600" color="fg.default" mb="2px">
                    {label}
                </Text>
            )}
            <ImageSizeHint kind={kind} mb="8px" />

            {/* Image thumbnails */}
            {images.length > 0 && (
                <Flex gap={3} mb={3} flexWrap="wrap">
                    {images.map((url, idx) => (
                        <FitImage
                            key={`${url}-${idx}`}
                            src={url}
                            alt={t("images.imageAlt", { index: idx + 1 })}
                            kind={kind}
                            w="100px"
                            borderRadius="12px"
                            border="2px solid"
                            borderColor="border.default"
                        >
                            {idx === 0 && (
                                <Box
                                    position="absolute"
                                    bottom={0}
                                    left={0}
                                    right={0}
                                    bg="brand.primary"
                                    color="white"
                                    fontSize="2xs"
                                    textAlign="center"
                                    py="1px"
                                    fontWeight="600"
                                >
                                    {t("images.mainBadge")}
                                </Box>
                            )}
                            <chakra.button
                                type="button"
                                position="absolute"
                                top={1}
                                right={1}
                                w="28px"
                                h="28px"
                                borderRadius="full"
                                bg="red.500"
                                color="white"
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                                cursor="pointer"
                                _hover={{ bg: "red.600" }}
                                onClick={() => removeImage(idx)}
                                aria-label={t("images.removeImage", { index: idx + 1 })}
                            >
                                <LuX size={14} />
                            </chakra.button>
                        </FitImage>
                    ))}

                    {/* Inline add button when there are already images but room for more */}
                    {images.length < maxImages && !uploading && (
                        <Box
                            {...getRootProps()}
                            w="100px"
                            h="100px"
                            borderRadius="12px"
                            border="2px dashed"
                            borderColor={isDragActive ? "brand.primary" : "border.default"}
                            display="flex"
                            alignItems="center"
                            justifyContent="center"
                            cursor="pointer"
                            _hover={{ borderColor: "brand.primary", bg: "brand.primary/5" }}
                            transition="all 0.2s"
                        >
                            <input {...getInputProps()} />
                            <Flex direction="column" align="center" color="fg.muted">
                                <LuPlus size={20} />
                                <Text fontSize="2xs" mt={1}>{t("images.add")}</Text>
                            </Flex>
                        </Box>
                    )}

                    {uploading && (
                        <Flex
                            w="100px"
                            h="100px"
                            borderRadius="12px"
                            border="2px solid"
                            borderColor="brand.primary"
                            align="center"
                            justify="center"
                        >
                            <Spinner size="sm" color="brand.primary" />
                        </Flex>
                    )}
                </Flex>
            )}

            {/* Dropzone — shown only when no images yet */}
            {images.length === 0 && (
                <Box
                    {...getRootProps()}
                    border="2px dashed"
                    borderColor={isDragActive ? "brand.primary" : "border.default"}
                    borderRadius="16px"
                    bg={isDragActive ? "brand.primary/10" : "bg.panel"}
                    cursor={uploading ? "not-allowed" : "pointer"}
                    transition="all 0.2s"
                    _hover={{ borderColor: "brand.primary", bg: "brand.primary/5" }}
                    h="160px"
                    overflow="hidden"
                    position="relative"
                >
                    <input {...getInputProps()} disabled={uploading} />

                    {uploading ? (
                        <Flex h="100%" align="center" justify="center" direction="column" gap="8px">
                            <Spinner color="brand.primary" size="lg" />
                            <Text fontSize="sm" color="fg.muted">{t("images.uploading")}</Text>
                        </Flex>
                    ) : (
                        <Flex
                            h="100%"
                            align="center"
                            justify="center"
                            direction="column"
                            gap="8px"
                            color="fg.muted"
                        >
                            <Icon as={LuUpload} boxSize="32px" />
                            <Text fontSize="sm" textAlign="center" px="16px">
                                {isDragActive ? t("images.dropHere") : description || t("images.multiDescription", { max: maxImages })}
                            </Text>
                        </Flex>
                    )}
                </Box>
            )}

            <Text fontSize="xs" color="fg.muted" mt={2}>
                {t("images.multiCounter", { count: images.length, max: maxImages })}
            </Text>
        </Box>
    );
}
