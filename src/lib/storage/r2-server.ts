import { getCloudflareContext } from "@opennextjs/cloudflare";
import { extractR2Key } from "./r2";

// Objects are served back through /api/storage/<key> (see that route). Set
// NEXT_PUBLIC_R2_PUBLIC_URL to an R2 custom domain to serve straight from the
// CDN instead, bypassing the Worker entirely.
const R2_PUBLIC_URL = process.env.NEXT_PUBLIC_R2_PUBLIC_URL || "";

async function getBucket(): Promise<R2Bucket> {
    const { env } = await getCloudflareContext({ async: true });
    if (!env.R2_BUCKET) {
        throw new Error("R2_BUCKET binding is not configured.");
    }
    return env.R2_BUCKET;
}

/** Public URL for a stored object. */
export function publicUrlForKey(key: string): string {
    return R2_PUBLIC_URL
        ? `${R2_PUBLIC_URL.replace(/\/$/, "")}/${key}`
        : `/api/storage/${key}`;
}

/** Prefix owning every object uploaded by a given user. */
export function userKeyPrefix(uid: string): string {
    return `u/${uid}/`;
}

/**
 * Build a collision-proof object key from a user-supplied file name.
 *
 * The key is namespaced under the uploader's uid so the delete route can prove
 * ownership from the key alone — previously any signed-in member could delete
 * any object in the bucket by passing its key.
 */
export function buildObjectKey(fileName: string, folder = "uploads", uid?: string): string {
    const sanitizedName = fileName.replace(/[^a-zA-Z0-9.-]+/g, "-").slice(-120);
    // Folder comes from the client: keep it to plain path segments so it can
    // neither escape the prefix nor inject control characters.
    const sanitizedFolder =
        folder
            .split("/")
            .map((part) => part.replace(/[^a-zA-Z0-9_-]+/g, ""))
            .filter(Boolean)
            .slice(0, 3)
            .join("/") || "uploads";
    const prefix = uid ? userKeyPrefix(uid) : "";
    return `${prefix}${sanitizedFolder}/${crypto.randomUUID()}-${sanitizedName}`;
}

export interface UploadResult {
    url: string;
    key: string;
}

/** Store an object in R2 and return its key plus the URL to read it back. */
export async function putR2Object(
    key: string,
    body: ArrayBuffer,
    contentType: string
): Promise<UploadResult> {
    const bucket = await getBucket();
    await bucket.put(key, body, {
        httpMetadata: { contentType },
    });
    return { url: publicUrlForKey(key), key };
}

/** Read an object back out of R2. Returns null when it does not exist. */
export async function getR2Object(key: string): Promise<R2ObjectBody | null> {
    const bucket = await getBucket();
    return bucket.get(key);
}

/**
 * Delete an object from R2 by public URL or raw key. For server-side callers
 * (server actions, API routes).
 */
export async function deleteR2Object(urlOrKey: string): Promise<void> {
    const key = extractR2Key(urlOrKey);
    if (!key) return;
    const bucket = await getBucket();
    await bucket.delete(key);
}
