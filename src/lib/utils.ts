/**
 * Normalize any timestamp-ish value into a JS Date. Handles Date, ISO string,
 * epoch number, and Firestore Timestamp (`{ toDate() }` or `{ seconds }`).
 * Returns null for missing/invalid input so callers can guard instead of
 * rendering "Invalid Date".
 */
export function toJsDate(value: unknown): Date | null {
    if (!value) return null;
    if (value instanceof Date) return isNaN(value.getTime()) ? null : value;
    if (typeof value === "object") {
        const v = value as { toDate?: () => Date; seconds?: number };
        if (typeof v.toDate === "function") return v.toDate();
        if (typeof v.seconds === "number") return new Date(v.seconds * 1000);
    }
    const d = new Date(value as string | number);
    return isNaN(d.getTime()) ? null : d;
}

export function removeUndefined<T extends Record<string, unknown>>(obj: T): Partial<T> {
    const isPlainObject = (value: unknown): value is Record<string, unknown> => {
        if (!value || typeof value !== "object" || Array.isArray(value)) return false;
        const proto = Object.getPrototypeOf(value);
        return proto === Object.prototype || proto === null;
    };

    const result: Record<string, unknown> = {};
    for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) {
            if (isPlainObject(value)) {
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
