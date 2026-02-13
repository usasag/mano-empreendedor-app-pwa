"use client";

import { Box, Flex, Text, Icon, Image, Spinner } from "@chakra-ui/react";
import { useCallback, useState } from "react";
import { useDropzone } from "react-dropzone";
import { MdCloudUpload, MdDelete } from "react-icons/md";
import { uploadImage } from "../services";

interface ImageUploadProps {
    onImageUploaded: (url: string) => void;
    path: string; // e.g., "stores/{storeId}/logo"
    label?: string;
    description?: string;
    currentImage?: string;
}

export function ImageUpload({
    onImageUploaded,
    path,
    label = "Upload Image",
    description = "Drag & drop or click to upload",
    currentImage,
}: ImageUploadProps) {
    const [uploading, setUploading] = useState(false);
    const [preview, setPreview] = useState<string | null>(currentImage || null);

    const onDrop = useCallback(
        async (acceptedFiles: File[]) => {
            const file = acceptedFiles[0];
            if (!file) return;

            setUploading(true);
            try {
                // Create object URL for immediate preview
                const objectUrl = URL.createObjectURL(file);
                setPreview(objectUrl);

                // Upload to Firebase Storage
                const downloadUrl = await uploadImage(file, path);
                onImageUploaded(downloadUrl);
            } catch (error) {
                console.error("Upload failed", error);
                setPreview(null); // Revert preview on error
            } finally {
                setUploading(false);
            }
        },
        [onImageUploaded, path]
    );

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
            <Text fontSize="sm" fontWeight="600" color="gray.700" mb="8px">
                {label}
            </Text>

            <Box
                {...getRootProps()}
                border="2px dashed"
                borderColor={isDragActive ? "brand.primary" : "gray.200"}
                borderRadius="16px"
                bg={isDragActive ? "blue.50" : "gray.50"}
                cursor={uploading ? "not-allowed" : "pointer"}
                transition="all 0.2s"
                _hover={{ borderColor: "brand.primary", bg: "blue.50" }}
                h="160px"
                overflow="hidden"
                position="relative"
            >
                <input {...getInputProps()} disabled={uploading} />

                {uploading ? (
                    <Flex h="100%" align="center" justify="center" direction="column" gap="8px">
                        <Spinner color="brand.primary" size="lg" />
                        <Text fontSize="sm" color="gray.500">Uploading...</Text>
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
                            <Text color="white" fontWeight="600">Click to replace</Text>
                        </Box>
                    </Box>
                ) : (
                    <Flex
                        h="100%"
                        align="center"
                        justify="center"
                        direction="column"
                        gap="8px"
                        color="gray.400"
                    >
                        <Icon as={MdCloudUpload} boxSize="32px" />
                        <Text fontSize="sm" textAlign="center" px="16px">
                            {isDragActive ? "Drop here..." : description}
                        </Text>
                    </Flex>
                )}
            </Box>
        </Box>
    );
}
