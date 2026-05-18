import { writeAuditLog } from "@/lib/audit";
import type { AuditContext, AuditLogInput } from "@/lib/audit/types";

const isDev = process.env.NODE_ENV === "development";

type LogLevel = "debug" | "info" | "warn" | "error";

interface StructuredLogEntry {
    timestamp: string;
    level: LogLevel;
    context: string;
    message: string;
    data?: unknown;
}

function normalizeEntry(level: LogLevel, context: string, args: unknown[]): StructuredLogEntry {
    const [first, ...rest] = args;
    const message = typeof first === "string" ? first : "log";
    const payload = typeof first === "string" ? rest : args;

    return {
        timestamp: new Date().toISOString(),
        level,
        context,
        message,
        data: payload.length <= 1 ? payload[0] : payload,
    };
}

function writeConsole(level: LogLevel, entry: StructuredLogEntry) {
    const label = `[${entry.context}]`;

    if (level === "debug") {
        console.debug(label, entry.message, entry.data ?? "");
        return;
    }

    if (level === "info") {
        console.info(label, entry.message, entry.data ?? "");
        return;
    }

    if (level === "warn") {
        console.warn(label, entry.message, entry.data ?? "");
        return;
    }

    console.error(label, entry.message, entry.data ?? "");
}

/**
 * Create a scoped logger bound to a specific module / feature name.
 *
 * @example
 * const log = createLogger("marketplace.store");
 * log.error("Failed to fetch store:", err);
 */
export function createLogger(context: string) {
    return {
        debug(...args: unknown[]) {
            if (isDev) {
                const entry = normalizeEntry("debug", context, args);
                writeConsole("debug", entry);
            }
        },
        info(...args: unknown[]) {
            if (isDev) {
                const entry = normalizeEntry("info", context, args);
                writeConsole("info", entry);
            }
        },
        warn(...args: unknown[]) {
            const entry = normalizeEntry("warn", context, args);
            writeConsole("warn", entry);
        },
        error(...args: unknown[]) {
            const entry = normalizeEntry("error", context, args);
            writeConsole("error", entry);

            // Future: send to remote error tracking service
            // e.g. Sentry.captureException(args[0]);
        },
        async audit(input: Omit<AuditLogInput, "context"> & { context?: AuditContext }) {
            const entry = normalizeEntry("info", context, ["audit", input]);
            if (isDev) {
                writeConsole("info", entry);
            }
            await writeAuditLog({
                ...input,
                context: {
                    source: context,
                    ...input.context,
                },
            });
        },
    };
}

/** Default app-level logger. Prefer `createLogger("feature")` for specificity. */
const logger = createLogger("app");
export default logger;
