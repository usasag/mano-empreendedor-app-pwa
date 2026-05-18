export const formatDateTime = (value: unknown): string => {
    if (!value) return "-";
    if (
        typeof value === "object" &&
        value !== null &&
        "toDate" in value &&
        typeof (value as { toDate: () => Date }).toDate === "function"
    ) {
        return (value as { toDate: () => Date }).toDate().toLocaleString("pt-BR");
    }
    if (value instanceof Date) {
        return value.toLocaleString("pt-BR");
    }
    const date = new Date(value as string | number);
    if (Number.isNaN(date.getTime())) {
        return "-";
    }
    return date.toLocaleString("pt-BR");
};
