/**
 * Parse a Firebase Storage download URL into its object path (e.g. `desapega/foo.jpg`).
 * Returns null when the URL is not a recognized Firebase Storage URL.
 */
export function parseFirebaseStorageUrl(url: string): string | null {
    if (!url || typeof url !== "string") return null;

    try {
        const parsed = new URL(url);
        if (!parsed.hostname.includes("firebasestorage.googleapis.com")) {
            return null;
        }

        const pathMatch = parsed.pathname.match(/\/o\/(.+)$/);
        if (!pathMatch?.[1]) return null;

        return decodeURIComponent(pathMatch[1]);
    } catch {
        return null;
    }
}

/**
 * Resolve a Storage reference path from either a download URL or a raw storage path.
 */
export function resolveStorageObjectPath(urlOrPath: string): string | null {
    if (!urlOrPath) return null;
    if (!urlOrPath.startsWith("http://") && !urlOrPath.startsWith("https://")) {
        return urlOrPath;
    }
    return parseFirebaseStorageUrl(urlOrPath);
}
