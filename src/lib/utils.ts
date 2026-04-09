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
