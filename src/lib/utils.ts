export function removeUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) {
            if (value && typeof value === "object" && !Array.isArray(value)) {
                const cleaned = removeUndefined(value as Record<string, unknown>);
                if (Object.keys(cleaned).length > 0) {
                    result[key] = cleaned;
                }
            } else {
                result[key] = value;
            }
        }
    }
    return result as Partial<T>;
}

/**
 * Safely converts a value (usually from Firestore) to a JS Date.
 */
export function toJSDate(value: any): Date | undefined {
    if (!value) return undefined;
    if (value instanceof Date) return value;
    if (typeof value.toDate === "function") return value.toDate();
    if (typeof value === "string") return new Date(value);
    if (typeof value === "number") return new Date(value);
    return undefined;
}
