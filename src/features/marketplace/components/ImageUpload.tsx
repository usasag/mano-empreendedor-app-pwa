"use client";

import { Box, Flex, Text, Icon, Image, Spinner, Button, Input } from "@chakra-ui/react";
import { useCallback, useState, useEffect } from "react";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import { LuUpload } from "react-icons/lu";
import { uploadImage } from "../services";
import { createLogger } from "@/lib/logger";

const log = createLogger("image-upload");

interface ImageUploadProps {
    onImageUploaded: (url: string) => void;
    path: string; // e.g., "stores/{storeId}/logo"
    label?: string;
    description?: string;
    currentImage?: string;
    enableEditor?: boolean;
}

async function processImageFile(
    file: File,
    options: { zoom: number; panX: number; panY: number; resizePercent: number }
): Promise<File> {
    const objectUrl = URL.createObjectURL(file);

    try {
        const img = await new Promise<HTMLImageElement>((resolve, reject) => {
            const image = new window.Image();
            image.onload = () => resolve(image);
            image.onerror = reject;
            image.src = objectUrl;
        });

        const targetAspect = 16 / 9;
        const iw = img.naturalWidth;
        const ih = img.naturalHeight;

        const baseCropW = iw / ih > targetAspect ? ih * targetAspect : iw;
        const baseCropH = iw / ih > targetAspect ? ih : iw / targetAspect;

        const cropW = baseCropW / options.zoom;
        const cropH = baseCropH / options.zoom;

        const centerX = iw / 2;
        const centerY = ih / 2;

        const maxDx = (baseCropW - cropW) / 2;
        const maxDy = (baseCropH - cropH) / 2;

        const dx = maxDx * (options.panX / 100);
        const dy = maxDy * (options.panY / 100);

        const sx = centerX - cropW / 2 + dx;
        const sy = centerY - cropH / 2 + dy;

        const scale = Math.max(0.1, Math.min(1, options.resizePercent / 100));
        const outputW = Math.max(160, Math.round(cropW * scale));
        const outputH = Math.max(90, Math.round(cropH * scale));

        const canvas = document.createElement("canvas");
        canvas.width = outputW;
        canvas.height = outputH;

        const ctx = canvas.getContext("2d");
        if (!ctx) throw new Error("Não foi possível processar a imagem.");

        ctx.drawImage(
            img,
            sx,
            sy,
            cropW,
            cropH,
            0,
            0,
            outputW,
            outputH
        );

        const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob((b) => {
                if (!b) {
                    reject(new Error("Falha ao gerar imagem."));
                    return;
                }
                resolve(b);
            }, "image/jpeg", 0.92);
        });

        return new File([blob], file.name.replace(/\.[^.]+$/, ".jpg"), {
            type: "image/jpeg",
        });
    } finally {
        URL.revokeObjectURL(objectUrl);
    }
}

export function ImageUpload({
    onImageUploaded,
    path,
    label = "Enviar Imagem",
    description = "Arraste ou clique para enviar",
    currentImage,
    enableEditor = false,
}: ImageUploadProps) {
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState<string | null>(currentImage || null);
    const [editing, setEditing] = useState(false);
    const [pendingFile, setPendingFile] = useState<File | null>(null);
    const [editorSrc, setEditorSrc] = useState<string | null>(null);
    const [zoom, setZoom] = useState(1);
    const [panX, setPanX] = useState(0);
    const [panY, setPanY] = useState(0);
    const [resizePercent, setResizePercent] = useState(100);

    // Revoke object URL when component unmounts or preview changes
    useEffect(() => {
        return () => {
            if (preview && preview.startsWith("blob:")) {
                URL.revokeObjectURL(preview);
            }
        };
    }, [preview]);

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            const file = acceptedFiles[0];
            if (!file) return;

            const objectUrl = URL.createObjectURL(file);

            if (enableEditor) {
                setPendingFile(file);
                setEditorSrc(objectUrl);
                setEditing(true);
                setZoom(1);
                setPanX(0);
                setPanY(0);
                setResizePercent(100);
                return;
            }

            setUploading(true);
            try {
                setPreview(objectUrl);

                // Upload to Firebase Storage
                const options = {
                    maxSizeMB: 1,
                    maxWidthOrHeight: 1280,
                    useWebWorker: true,
                };
                const compressedFile = await imageCompression(file, options);
                const downloadUrl = await uploadImage(compressedFile, path);
                onImageUploaded(downloadUrl);
            } catch (error) {
                log.error("Upload failed:", error);
                setPreview(null); // Revert preview on error
            } finally {
                setUploading(false);
            }
        },
        [enableEditor, onImageUploaded, path]
    );

    const handleConfirmEdit = useCallback(async () => {
        if (!pendingFile) return;
        setUploading(true);

        try {
            const processed = await processImageFile(pendingFile, {
                zoom,
                panX,
                panY,
                resizePercent,
            });

            const localPreview = URL.createObjectURL(processed);
            setPreview(localPreview);

            const options = {
                maxSizeMB: 1,
                maxWidthOrHeight: 1280,
                useWebWorker: true,
            };
            const compressedFile = await imageCompression(processed, options);

            const downloadUrl = await uploadImage(compressedFile, path);
            onImageUploaded(downloadUrl);

            setEditing(false);
            setPendingFile(null);
            if (editorSrc) {
                URL.revokeObjectURL(editorSrc);
            }
            setEditorSrc(null);
        } catch (error) {
            log.error("Image edit/upload failed:", error);
        } finally {
            setUploading(false);
        }
    }, [editorSrc, onImageUploaded, panX, panY, path, pendingFile, resizePercent, zoom]);

    const handleCancelEdit = useCallback(() => {
        setEditing(false);
        setPendingFile(null);
        if (editorSrc) {
            URL.revokeObjectURL(editorSrc);
        }
        setEditorSrc(null);
    }, [editorSrc]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "image/*": [".jpeg", ".png", ".jpg", ".webp"],
        },
        maxFiles: 1,
        multiple: false,
    });

    return (
        <Box w="100%">
            <Text fontSize="sm" fontWeight="600" color="fg.default" mb="8px">
                {label}
            </Text>

            {editing && editorSrc ? (
                <Box border="1px solid" borderColor="border.default" borderRadius="16px" p={4} bg="bg.panel">
                    <Text fontSize="xs" color="fg.muted" mb={3}>
                        Ajuste a imagem antes de confirmar o envio.
                    </Text>

                    <Box h="200px" borderRadius="12px" overflow="hidden" bg="blackAlpha.400" mb={3}>
                        <Image
                            src={editorSrc}
                            alt="Pré-visualização"
                            w="100%"
                            h="100%"
                            objectFit="cover"
                            transform={`translate(${panX}%, ${panY}%) scale(${zoom})`}
                            transformOrigin="center"
                        />
                    </Box>

                    <Flex direction="column" gap={2} mb={3}>
                        <Text fontSize="xs">Zoom ({Math.round(zoom * 100)}%)</Text>
                        <Input type="range" min="1" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />

                        <Text fontSize="xs">Mover horizontal ({panX}%)</Text>
                        <Input type="range" min="-100" max="100" step="1" value={panX} onChange={(e) => setPanX(Number(e.target.value))} />

                        <Text fontSize="xs">Mover vertical ({panY}%)</Text>
                        <Input type="range" min="-100" max="100" step="1" value={panY} onChange={(e) => setPanY(Number(e.target.value))} />

                        <Text fontSize="xs">Redimensionar saída ({resizePercent}%)</Text>
                        <Input type="range" min="10" max="100" step="1" value={resizePercent} onChange={(e) => setResizePercent(Number(e.target.value))} />
                    </Flex>

                    <Flex gap={2} justify="flex-end">
                        <Button variant="outline" size="sm" onClick={handleCancelEdit} disabled={uploading}>
                            Cancelar
                        </Button>
                        <Button colorPalette="blue" size="sm" onClick={handleConfirmEdit} loading={uploading}>
                            Confirmar imagem
                        </Button>
                    </Flex>
                </Box>
            ) : (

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
                    ) : preview ? (
                        <Box w="100%" h="100%" position="relative">
                            <Image
                                src={preview}
                                alt="Preview"
                                w="100%"
                                h="100%"
                                objectFit="cover"
                            />
                            <Box
                                position="absolute"
                                top="0"
                                left="0"
                                right="0"
                                bottom="0"
                                bg="rgba(0,0,0,0.4)"
                                opacity={0}
                                _hover={{ opacity: 1 }}
                                transition="opacity 0.2s"
                                display="flex"
                                alignItems="center"
                                justifyContent="center"
                            >
                                <Text color="white" fontWeight="600">Clique para trocar</Text>
                            </Box>
                        </Box>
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
        </Box>
    );
}
