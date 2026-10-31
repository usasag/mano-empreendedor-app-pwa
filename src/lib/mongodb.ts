import { getCloudflareContext } from "@opennextjs/cloudflare";
import type { Db } from "mongodb";
import { createLogger } from "./logger";
import {
    createMongoClient,
    runMongoOp,
    DEFAULT_DATABASE,
    type FindOptions,
    type MongoOp,
} from "./mongodb-ops";

const log = createLogger("mongodb");

const MONGODB_URI = process.env.MONGODB_URI || "";
const DATABASE = process.env.MONGODB_DATABASE || DEFAULT_DATABASE;

// Node (next dev, tests) has no Cloudflare context and no per-request I/O
// restriction, so a single shared client is correct there.
let nodeDb: Db | null = null;

/**
 * On Workers every call is forwarded to the MongoConnection Durable Object,
 * which keeps one warm connection for all requests (see mongodb-connection.ts).
 * Pinned near the Atlas cluster (sa-east-1).
 */
async function execute(collection: string, req: MongoOp): Promise<unknown> {
    if (!MONGODB_URI) {
        log.error("Missing MONGODB_URI in environment variables.");
        throw new Error("MongoDB connection string (MONGODB_URI) is missing.");
    }

    let env: CloudflareEnv | null = null;
    try {
        ({ env } = await getCloudflareContext({ async: true }));
    } catch {
        env = null;
    }

    if (env) {
        return env.MONGO_CONNECTION.getByName("primary", { locationHint: "sam" }).run(collection, req);
    }

    nodeDb ??= createMongoClient(MONGODB_URI).db(DATABASE);
    return runMongoOp(nodeDb, collection, req);
}

export const mongoDb = {
    collection: <T = unknown>(name: string) => ({
        findOne: async (filter: object): Promise<T | null> =>
            (await execute(name, { op: "findOne", filter })) as T | null,
        find: async (filter: object, options?: FindOptions): Promise<T[]> =>
            (await execute(name, { op: "find", filter, options })) as T[],
        insertOne: async (document: object): Promise<string> =>
            (await execute(name, { op: "insertOne", document })) as string,
        /**
         * Upsert many documents by _id in a single round trip. Used for
         * fan-out writes (e.g. broadcast notifications) where issuing one
         * request per user would blow the Worker's CPU budget.
         */
        bulkUpsert: async (documents: { _id: string;[key: string]: unknown }[]): Promise<void> => {
            await execute(name, { op: "bulkUpsert", documents });
        },
        updateOne: async (filter: object, update: object, upsert = false): Promise<{ matchedCount: number; modifiedCount: number }> =>
            (await execute(name, { op: "updateOne", filter, update, upsert })) as { matchedCount: number; modifiedCount: number },
        updateMany: async (filter: object, update: object): Promise<{ matchedCount: number; modifiedCount: number }> =>
            (await execute(name, { op: "updateMany", filter, update })) as { matchedCount: number; modifiedCount: number },
        deleteOne: async (filter: object): Promise<number> =>
            (await execute(name, { op: "deleteOne", filter })) as number,
        count: async (filter: object): Promise<number> =>
            (await execute(name, { op: "count", filter })) as number,
    }),
};
