"use client";

import { Box, Flex, Text, Icon, Image, Spinner } from "@chakra-ui/react";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import { LuUpload, LuX, LuPlus } from "react-icons/lu";
import { deleteObject, ref } from "firebase/storage";
import { storage } from "@/lib/firebase";
import { resolveStorageObjectPath } from "@/lib/firebase/storagePaths";
import { uploadImage } from "../services";
import { createLogger } from "@/lib/logger";

const log = createLogger("multi-image-upload");

interface MultiImageUploadProps {
    onImagesChanged: (urls: string[]) => void;
    basePath: string; // e.g., "products/{storeId}"
    label?: string;
    description?: string;
    currentImages?: string[];
    maxImages?: number;
}

export function MultiImageUpload({
    onImagesChanged,
    basePath,
    label = "Fotos do Produto",
    description = "Arraste ou clique para enviar (max 5 imagens)",
    currentImages = [],
    maxImages = 5,
}: MultiImageUploadProps) {
    const [images, setImages] = useState<string[]>(currentImages);
    const [uploading, setUploading] = useState(false);

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            const remaining = maxImages - images.length;
            if (remaining <= 0) return;

            const filesToUpload = acceptedFiles.slice(0, remaining);
            setUploading(true);

            try {
                const options = {
                    maxSizeMB: 1,
                    maxWidthOrHeight: 1280,
                    useWebWorker: true,
                };

                const uploadPromises = filesToUpload.map(async (file) => {
                    const path = `${basePath}/${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
                    const compressedFile = await imageCompression(file, options);
                    return uploadImage(compressedFile, path);
                });

                const newUrls = await Promise.all(uploadPromises);
                const updated = [...images, ...newUrls];
                setImages(updated);
                onImagesChanged(updated);
            } catch (error) {
                log.error("Upload failed:", error);
            } finally {
                setUploading(false);
            }
        },
        [images, maxImages, basePath, onImagesChanged]
    );

    const removeImage = (index: number) => {
        const removedUrl = images[index];
        const updated = images.filter((_, i) => i !== index);
        setImages(updated);
        onImagesChanged(updated);

        const objectPath = removedUrl ? resolveStorageObjectPath(removedUrl) : null;
        if (objectPath) {
            deleteObject(ref(storage, objectPath)).catch((error) => {
                log.warn("Failed to delete storage object:", objectPath, error);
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
            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                {label}
            </Text>

            {/* Image thumbnails */}
            {images.length > 0 && (
                <Flex gap={3} mb={3} flexWrap="wrap">
                    {images.map((url, idx) => (
                        <Box
                            key={`${url}-${idx}`}
                            position="relative"
                            w="100px"
                            h="100px"
                            borderRadius="12px"
                            overflow="hidden"
                            border="2px solid"
                            borderColor="border.default"
                        >
                            <Image
                                src={url}
                                alt={`Imagem ${idx + 1}`}
                                w="100%"
                                h="100%"
                                objectFit="cover"
                            />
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
                                    Principal
                                </Box>
                            )}
                            <Box
                                as="button"
                                position="absolute"
                                top={1}
                                right={1}
                                w="20px"
                                h="20px"
                                borderRadius="full"
                                bg="red.500"
                                color="white"
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                                cursor="pointer"
                                _hover={{ bg: "red.600" }}
                                onClick={() => removeImage(idx)}
                                aria-label={`Remover imagem ${idx + 1}`}
                            >
                                <LuX size={12} />
                            </Box>
                        </Box>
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
                                <Text fontSize="2xs" mt={1}>Adicionar</Text>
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
                            <Text fontSize="sm" color="fg.muted">Enviando...</Text>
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
                                {isDragActive ? "Solte aqui..." : description}
                            </Text>
                        </Flex>
                    )}
                </Box>
            )}

            <Text fontSize="xs" color="fg.muted" mt={2}>
                {images.length}/{maxImages} imagens · A primeira imagem sera a principal
            </Text>
        </Box>
    );
}
