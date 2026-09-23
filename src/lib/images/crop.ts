import { IMAGE_SPECS, type ImageKind } from "./specs";

export interface CropOptions {
    zoom: number;
    /** -100 (left/top edge) … 100 (right/bottom edge). */
    panX: number;
    panY: number;
}

/**
 * The region of the source image that the crop keeps. Shared by the live
 * preview and the uploaded file so what the author sees is what gets saved.
 */
export function cropRegion(iw: number, ih: number, ratio: number, { zoom, panX, panY }: CropOptions) {
    const baseW = iw / ih > ratio ? ih * ratio : iw;
    const baseH = iw / ih > ratio ? ih : iw / ratio;
    const w = baseW / zoom;
    const h = baseH / zoom;
    const x = (iw - w) * ((panX + 100) / 200);
    const y = (ih - h) * ((panY + 100) / 200);
    return { x, y, w, h };
}

export function loadImage(src: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
        const image = new window.Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = src;
    });
}

export async function cropImageFile(file: File, img: HTMLImageElement, kind: ImageKind, options: CropOptions): Promise<File> {
    const spec = IMAGE_SPECS[kind];
    const { x, y, w, h } = cropRegion(img.naturalWidth, img.naturalHeight, spec.ratio, options);
    const scale = Math.min(1, spec.ideal.width / w);

    const canvas = document.createElement("canvas");
    canvas.width = Math.round(w * scale);
    canvas.height = Math.round(h * scale);
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    ctx.drawImage(img, x, y, w, h, 0, 0, canvas.width, canvas.height);

    // JPEG has no alpha: a transparent logo would come out on black.
    const keepsAlpha = file.type === "image/png" || file.type === "image/webp";
    const type = keepsAlpha ? file.type : "image/jpeg";
    const blob = await new Promise<Blob>((resolve, reject) => {
        canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("Canvas export failed"))), type, 0.92);
    });
    const ext = type === "image/jpeg" ? "jpg" : type.split("/")[1];
    return new File([blob], file.name.replace(/\.[^.]+$/, `.${ext}`), { type });
}
