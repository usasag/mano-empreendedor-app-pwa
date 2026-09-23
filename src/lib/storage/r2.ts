import { createLogger } from "@/lib/logger";

const log = createLogger("r2");

export interface R2UploadResult {
    url: string;
    key: string;
}

const SERVE_PREFIX = "/api/storage/";

/**
 * Resolve the R2 object key from any form we may have stored: an absolute
 * custom-domain URL, a Worker-served path (`/api/storage/<key>`), or a raw key.
 * Pure function — safe on client and server.
 */
export function extractR2Key(urlOrKey: string): string | null {
    let path = urlOrKey;

    if (/^https?:\/\//.test(urlOrKey)) {
        try {
            path = new URL(urlOrKey).pathname;
        } catch {
            return null;
        }
    }

    const prefixAt = path.indexOf(SERVE_PREFIX);
    if (prefixAt !== -1) {
        path = path.slice(prefixAt + SERVE_PREFIX.length);
    }

    return path.replace(/^\//, "") || null;
}

/**
 * Upload a file to Cloudflare R2 from the browser.
 *
 * Posts through our own API route, which writes to R2 via the Worker's native
 * bucket binding. This replaced a presigned-PUT flow that required S3
 * credentials and an account id, and was never correctly configured.
 */
export async function uploadToR2(file: File, folder = "uploads"): Promise<R2UploadResult> {
    const form = new FormData();
    form.append("file", file);
    form.append("folder", folder);

    const res = await fetch("/api/storage/upload", {
        method: "POST",
        body: form,
    });

    if (!res.ok) {
        throw new Error("Failed to upload file to Cloudflare R2");
    }

    const { url, key } = (await res.json()) as R2UploadResult;
    return { url, key };
}

/**
 * Delete an R2 object by public URL or raw key, from the browser via the delete API route.
 */
export async function deleteFromR2(urlOrKey: string): Promise<void> {
    const key = extractR2Key(urlOrKey);
    if (!key) {
        log.warn("Skipping R2 delete; could not resolve key from:", urlOrKey);
        return;
    }
    const res = await fetch("/api/storage/delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
    });
    if (!res.ok) {
        throw new Error("Failed to delete R2 object");
    }
}
