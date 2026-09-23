import imageCompression from "browser-image-compression";

type CompressionOptions = {
    maxSizeMB: number;
    maxWidthOrHeight: number;
    useWebWorker: boolean;
};

export async function compressImageFile(file: File, options: CompressionOptions): Promise<File> {
    return imageCompression(file, options);
}
