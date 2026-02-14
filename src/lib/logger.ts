/**
 * Centralized logger utility.
 *
 * - In development: logs to the console with contextual labels.
 * - In production: silences debug/info and only keeps warn/error.
 *   A future integration (e.g. Sentry, LogRocket) can be wired here
 *   without touching any call-site.
 */

const isDev = process.env.NODE_ENV === "development";

function formatArgs(context: string, args: unknown[]): unknown[] {
    return [`[${context}]`, ...args];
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
                // eslint-disable-next-line no-console
                console.debug(...formatArgs(context, args));
            }
        },
        info(...args: unknown[]) {
            if (isDev) {
                // eslint-disable-next-line no-console
                console.info(...formatArgs(context, args));
            }
        },
        warn(...args: unknown[]) {
            // eslint-disable-next-line no-console
            console.warn(...formatArgs(context, args));
        },
        error(...args: unknown[]) {
            // eslint-disable-next-line no-console
            console.error(...formatArgs(context, args));

            // Future: send to remote error tracking service
            // e.g. Sentry.captureException(args[0]);
        },
    };
}

/** Default app-level logger. Prefer `createLogger("feature")` for specificity. */
const logger = createLogger("app");
export default logger;
