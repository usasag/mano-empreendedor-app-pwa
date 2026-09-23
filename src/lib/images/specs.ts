/**
 * The ideal shape of every kind of image people upload, in one place.
 *
 * The same spec drives both ends: the upload form tells the author which size
 * to send, and every surface that shows the image frames it in that exact
 * proportion. An image sent at the ideal size fills its frame; any other image
 * is still shown whole (see FitImage), never cropped to fit.
 */
export type ImageKind =
    | "storeCover"
    | "storeLogo"
    | "courseCover"
    | "productPhoto"
    | "desapegaPhoto"
    | "profilePhoto";

export interface ImageSpec {
    /** Width ÷ height, as passed to CSS `aspect-ratio`. */
    ratio: number;
    /** Human label of the proportion, e.g. "16:9". */
    ratioLabel: string;
    ideal: { width: number; height: number };
    min: { width: number; height: number };
}

export const IMAGE_SPECS: Record<ImageKind, ImageSpec> = {
    storeCover: {
        ratio: 16 / 9,
        ratioLabel: "16:9",
        ideal: { width: 1600, height: 900 },
        min: { width: 800, height: 450 },
    },
    storeLogo: {
        ratio: 1,
        ratioLabel: "1:1",
        ideal: { width: 512, height: 512 },
        min: { width: 200, height: 200 },
    },
    courseCover: {
        ratio: 16 / 9,
        ratioLabel: "16:9",
        ideal: { width: 1280, height: 720 },
        min: { width: 640, height: 360 },
    },
    productPhoto: {
        ratio: 1,
        ratioLabel: "1:1",
        ideal: { width: 1080, height: 1080 },
        min: { width: 600, height: 600 },
    },
    desapegaPhoto: {
        ratio: 1,
        ratioLabel: "1:1",
        ideal: { width: 1080, height: 1080 },
        min: { width: 600, height: 600 },
    },
    profilePhoto: {
        ratio: 1,
        ratioLabel: "1:1",
        ideal: { width: 400, height: 400 },
        min: { width: 200, height: 200 },
    },
};

/** Compression that never shrinks an image below its ideal size. */
export function compressionFor(kind: ImageKind) {
    const { ideal } = IMAGE_SPECS[kind];
    return {
        maxSizeMB: 1,
        maxWidthOrHeight: Math.max(ideal.width, ideal.height),
        useWebWorker: true,
    };
}
