"use client";

import { Box, Flex, Text, Icon, Spinner, Button } from "@chakra-ui/react";
import { useCallback, useEffect, useRef, useState } from "react";
import { useDropzone } from "react-dropzone";
import imageCompression from "browser-image-compression";
import { LuUpload } from "react-icons/lu";
import { uploadToR2 } from "@/lib/storage/r2";
import { createLogger } from "@/lib/logger";
import { IMAGE_SPECS, compressionFor, type ImageKind } from "@/lib/images/specs";
import { cropImageFile, cropRegion, loadImage } from "@/lib/images/crop";
import { FitImage } from "@/components/ui/fit-image";
import { ImageSizeHint } from "@/components/ui/image-size-hint";
import { toaster } from "@/components/ui/toaster";
import { useLanguage } from "@/lib/i18n/LanguageProvider";

const log = createLogger("image-upload");

interface ImageUploadProps {
    onImageUploaded: (url: string) => void;
    path: string; // e.g., "stores/{storeId}/logo"
    /** Decides the recommended size shown, the crop proportion and the preview frame. */
    kind: ImageKind;
    label?: string;
    description?: string;
    currentImage?: string;
}

/**
 * A range input styled by hand.
 *
 * Chakra's <Input> applies text-field styling — border, background, height,
 * padding — to type="range" too, which paints over the native track and leaves
 * only the thumb visible (a lone dot on an empty row). Stripping that back and
 * setting accentColor gives a slider that reads correctly in both themes.
 */
function RangeInput(props: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
        <Box
            as="input"
            type="range"
            w="100%"
            h="20px"
            p={0}
            border="none"
            bg="transparent"
            cursor="pointer"
            css={{ accentColor: "var(--chakra-colors-blue-solid, #3B82F6)" }}
            {...props}
        />
    );
}

function SliderRow({ label, value, children }: { label: string; value: string; children: React.ReactNode }) {
    return (
        <Box>
            <Flex justify="space-between" align="baseline" mb={1}>
                <Text fontSize="xs" color="fg.muted">{label}</Text>
                <Text fontSize="xs" color="fg.muted" fontVariantNumeric="tabular-nums">{value}</Text>
            </Flex>
            {children}
        </Box>
    );
}

export function ImageUpload({
    onImageUploaded,
    path,
    kind,
    label,
    description,
    currentImage,
}: ImageUploadProps) {
    const { t } = useLanguage();
    const spec = IMAGE_SPECS[kind];
    // A square frame at full column width is taller than the whole form beside it.
    const frameMaxW = spec.ratio < 1.2 ? "220px" : undefined;

    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState<string | null>(currentImage || null);
    const [syncedImage, setSyncedImage] = useState(currentImage);
    if (currentImage !== syncedImage) {
        setSyncedImage(currentImage);
        setPreview(currentImage || null);
    }
    const [pendingFile, setPendingFile] = useState<File | null>(null);
    const [editorImg, setEditorImg] = useState<HTMLImageElement | null>(null);
    const [zoom, setZoom] = useState(1);
    const [panX, setPanX] = useState(0);
    const [panY, setPanY] = useState(0);
    const canvasRef = useRef<HTMLCanvasElement>(null);

    useEffect(() => {
        const canvas = canvasRef.current;
        if (!canvas || !editorImg) return;
        const { x, y, w, h } = cropRegion(editorImg.naturalWidth, editorImg.naturalHeight, spec.ratio, { zoom, panX, panY });
        canvas.width = 640;
        canvas.height = Math.round(640 / spec.ratio);
        canvas.getContext("2d")?.drawImage(editorImg, x, y, w, h, 0, 0, canvas.width, canvas.height);
    }, [editorImg, spec.ratio, zoom, panX, panY]);

    const closeEditor = useCallback(() => {
        if (editorImg) URL.revokeObjectURL(editorImg.src);
        setEditorImg(null);
        setPendingFile(null);
    }, [editorImg]);

    // Closing the surrounding modal with the editor open must not leak the object URL.
    const editorSrcRef = useRef<string | null>(null);
    useEffect(() => {
        editorSrcRef.current = editorImg?.src ?? null;
    }, [editorImg]);
    useEffect(() => () => {
        if (editorSrcRef.current) URL.revokeObjectURL(editorSrcRef.current);
    }, []);

    const upload = useCallback(
        async (file: File) => {
            setUploading(true);
            try {
                const compressed = await imageCompression(file, compressionFor(kind));
                const { url } = await uploadToR2(compressed, path);
                setPreview(url);
                onImageUploaded(url);
                closeEditor();
            } catch (error) {
                log.error("Upload failed:", error);
                toaster.error({ title: t("images.uploadError") });
            } finally {
                setUploading(false);
            }
        },
        [closeEditor, kind, onImageUploaded, path, t]
    );

    const onDrop = useCallback(async (acceptedFiles: File[]) => {
        const file = acceptedFiles[0];
        if (!file) return;
        const objectUrl = URL.createObjectURL(file);
        try {
            const img = await loadImage(objectUrl);
            setPendingFile(file);
            setEditorImg(img);
            setZoom(1);
            setPanX(0);
            setPanY(0);
        } catch (error) {
            URL.revokeObjectURL(objectUrl);
            log.error("Could not read image:", error);
            toaster.error({ title: t("images.uploadError") });
        }
    }, [t]);

    const handleUseCrop = useCallback(async () => {
        if (!pendingFile || !editorImg) return;
        try {
            await upload(await cropImageFile(pendingFile, editorImg, kind, { zoom, panX, panY }));
        } catch (error) {
            log.error("Crop failed:", error);
            toaster.error({ title: t("images.uploadError") });
        }
    }, [editorImg, kind, panX, panY, pendingFile, t, upload, zoom]);

    const { getRootProps, getInputProps, isDragActive } = useDropzone({
        onDrop,
        accept: {
            "image/*": [".jpeg", ".png", ".jpg", ".webp"],
        },
        maxFiles: 1,
        multiple: false,
        disabled: uploading,
    });

    return (
        <Box w="100%">
            {label && (
                <Text fontSize="sm" fontWeight="600" color="fg.default" mb="2px">
                    {label}
                </Text>
            )}
            <ImageSizeHint kind={kind} mb="8px" />

            {editorImg ? (
                <Box border="1px solid" borderColor="border.default" borderRadius="16px" p={4} bg="bg.panel">
                    <Text fontSize="xs" color="fg.muted" mb={3}>
                        {t("images.editorIntro")}
                    </Text>

                    <Box
                        asChild
                        display="block"
                        w="100%"
                        maxW={frameMaxW}
                        mx="auto"
                        aspectRatio={spec.ratio}
                        borderRadius="12px"
                        bg="blackAlpha.400"
                        mb={3}
                    >
                        <canvas ref={canvasRef} aria-label={t("images.previewAlt")} role="img" />
                    </Box>

                    <Flex direction="column" gap={1} mb={4}>
                        <SliderRow label={t("images.zoom")} value={`${Math.round(zoom * 100)}%`}>
                            <RangeInput aria-label={t("images.zoom")} min="1" max="3" step="0.01" value={zoom} onChange={(e) => setZoom(Number(e.target.value))} />
                        </SliderRow>
                        <SliderRow label={t("images.moveHorizontal")} value={`${panX}%`}>
                            <RangeInput aria-label={t("images.moveHorizontal")} min="-100" max="100" step="1" value={panX} onChange={(e) => setPanX(Number(e.target.value))} />
                        </SliderRow>
                        <SliderRow label={t("images.moveVertical")} value={`${panY}%`}>
                            <RangeInput aria-label={t("images.moveVertical")} min="-100" max="100" step="1" value={panY} onChange={(e) => setPanY(Number(e.target.value))} />
                        </SliderRow>
                    </Flex>

                    <Flex gap={3} justify="flex-end" wrap="wrap" pt={1}>
                        <Button variant="outline" size="sm" px={4} onClick={closeEditor} disabled={uploading}>
                            {t("images.cancel")}
                        </Button>
                        <Button
                            variant="outline"
                            size="sm"
                            px={4}
                            onClick={() => pendingFile && upload(pendingFile)}
                            disabled={uploading}
                        >
                            {t("images.useWhole")}
                        </Button>
                        <Button colorPalette="blue" size="sm" px={5} onClick={handleUseCrop} loading={uploading}>
                            {t("images.confirmCrop")}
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
                    w="100%"
                    maxW={frameMaxW}
                    aspectRatio={spec.ratio}
                    overflow="hidden"
                    position="relative"
                >
                    <input {...getInputProps()} />

                    {uploading ? (
                        <Flex h="100%" align="center" justify="center" direction="column" gap="8px">
                            <Spinner color="brand.primary" size="lg" />
                            <Text fontSize="sm" color="fg.muted">{t("images.uploading")}</Text>
                        </Flex>
                    ) : preview ? (
                        <FitImage src={preview} alt={t("images.previewAlt")} ratio={spec.ratio} w="100%" h="100%">
                            <Flex
                                position="absolute"
                                insetX="0"
                                bottom="0"
                                bg="blackAlpha.600"
                                py="6px"
                                align="center"
                                justify="center"
                                gap="6px"
                                color="white"
                            >
                                <Icon as={LuUpload} boxSize="14px" />
                                <Text fontSize="xs" fontWeight="600">{t("images.clickToReplace")}</Text>
                            </Flex>
                        </FitImage>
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
                                {isDragActive ? t("images.dropHere") : description || t("images.dropDescription")}
                            </Text>
                        </Flex>
                    )}
                </Box>
            )}
        </Box>
    );
}
