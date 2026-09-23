import { MongoClient, Db, Filter, UpdateFilter, Document } from "mongodb";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { createLogger } from "./logger";

const log = createLogger("mongodb");

const MONGODB_URI = process.env.MONGODB_URI || "";
const DATABASE = process.env.MONGODB_DATABASE || "mano-empreendedor";

function createClient(): MongoClient {
    return new MongoClient(MONGODB_URI, {
        // One client per request, so the pool only needs to cover the queries a
        // single request runs concurrently (e.g. Promise.all in fetchMarketData).
        // Keeping it small also limits how many Atlas connections a traffic
        // spike can open at once.
        maxPoolSize: 3,
        minPoolSize: 0,
        // Fail fast instead of hanging on the driver's ~30s default.
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 8000,
    });
}

/**
 * Cloudflare Workers forbid using an I/O object (here: the driver's sockets)
 * created during one request from a different request. A module-level client —
 * the normal Node pattern — therefore works for the request that opened it and
 * then fails or hangs for later ones, which showed up as intermittent 500s.
 *
 * So the client is cached per request instead, keyed on the per-request
 * execution context. The sockets are torn down with that context.
 */
const clientsByRequest = new WeakMap<object, Promise<Db>>();

// Node (next dev, tests) has no Cloudflare context and no per-request I/O
// restriction, so a single shared client is correct there.
let nodeDb: Promise<Db> | null = null;

async function getDb(): Promise<Db> {
    if (!MONGODB_URI) {
        log.error("Missing MONGODB_URI in environment variables.");
        throw new Error("MongoDB connection string (MONGODB_URI) is missing.");
    }

    let requestKey: object | null = null;
    try {
        const { ctx } = await getCloudflareContext({ async: true });
        requestKey = ctx as unknown as object;
    } catch {
        requestKey = null;
    }

    if (!requestKey) {
        if (!nodeDb) {
            nodeDb = Promise.resolve(createClient().db(DATABASE));
        }
        return nodeDb;
    }

    let cached = clientsByRequest.get(requestKey);
    if (!cached) {
        cached = (async () => createClient().db(DATABASE))();
        clientsByRequest.set(requestKey, cached);
    }
    return cached;
}

export const mongoDb = {
    collection: <T = unknown>(name: string) => {
        const getColl = async () => (await getDb()).collection(name);
        return {
            findOne: async (filter: object): Promise<T | null> => {
                const doc = await (await getColl()).findOne(filter as Filter<Document>);
                return doc as unknown as T | null;
            },
            find: async (
                filter: object,
                options?: { limit?: number; skip?: number; sort?: object; projection?: object }
            ): Promise<T[]> => {
                let cursor = (await getColl()).find(filter as Filter<Document>);
                // Whole documents are expensive here: a Worker has ~10ms of CPU
                // and store docs carry descriptions, image URLs and an owner
                // blob. Ask for the fields you need.
                if (options?.projection) {
                    cursor = cursor.project(options.projection as Document) as typeof cursor;
                }
                if (options?.sort) {
                    cursor = cursor.sort(options.sort as Document);
                }
                if (options?.skip !== undefined) {
                    cursor = cursor.skip(options.skip);
                }
                if (options?.limit !== undefined) {
                    cursor = cursor.limit(options.limit);
                }
                const docs = await cursor.toArray();
                return docs as unknown as T[];
            },
            insertOne: async (document: object): Promise<string> => {
                const res = await (await getColl()).insertOne(document as Document);
                return res.insertedId ? res.insertedId.toString() : "";
            },
            /**
             * Upsert many documents by _id in a single round trip. Used for
             * fan-out writes (e.g. broadcast notifications) where issuing one
             * request per user would blow the Worker's CPU budget.
             */
            bulkUpsert: async (documents: { _id: string;[key: string]: unknown }[]): Promise<void> => {
                if (documents.length === 0) return;
                await (await getColl()).bulkWrite(
                    documents.map(({ _id, ...fields }) => ({
                        updateOne: {
                            filter: { _id } as unknown as Filter<Document>,
                            update: { $set: fields } as UpdateFilter<Document>,
                            upsert: true,
                        },
                    })),
                    { ordered: false }
                );
            },
            updateOne: async (filter: object, update: object, upsert = false): Promise<{ matchedCount: number; modifiedCount: number }> => {
                const res = await (await getColl()).updateOne(
                    filter as Filter<Document>,
                    update as UpdateFilter<Document>,
                    { upsert }
                );
                return {
                    matchedCount: res.matchedCount,
                    modifiedCount: res.modifiedCount,
                };
            },
            updateMany: async (filter: object, update: object): Promise<{ matchedCount: number; modifiedCount: number }> => {
                const res = await (await getColl()).updateMany(
                    filter as Filter<Document>,
                    update as UpdateFilter<Document>
                );
                return {
                    matchedCount: res.matchedCount,
                    modifiedCount: res.modifiedCount,
                };
            },
            deleteOne: async (filter: object): Promise<number> => {
                const res = await (await getColl()).deleteOne(filter as Filter<Document>);
                return res.deletedCount;
            },
            count: async (filter: object): Promise<number> => {
                return (await getColl()).countDocuments(filter as Filter<Document>);
            },
        };
    },
};
