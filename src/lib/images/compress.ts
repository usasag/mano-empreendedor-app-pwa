import imageCompression from "browser-image-compression";

export const DEFAULT_IMAGE_COMPRESSION = {
    maxSizeMB: 1,
    maxWidthOrHeight: 1280,
    useWebWorker: true,
} as const;

export const PROFILE_IMAGE_COMPRESSION = {
    maxSizeMB: 0.5,
    maxWidthOrHeight: 512,
    useWebWorker: true,
} as const;

type CompressionOptions = {
    maxSizeMB: number;
    maxWidthOrHeight: number;
    useWebWorker: boolean;
};

export async function compressImageFile(
    file: File,
    options: CompressionOptions = DEFAULT_IMAGE_COMPRESSION,
): Promise<File> {
    return imageCompression(file, options);
}
