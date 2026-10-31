import { DurableObject } from "cloudflare:workers";
import type { Db } from "mongodb";
import { createMongoClient, runMongoOp, DEFAULT_DATABASE, type MongoOp } from "./mongodb-ops";

/**
 * Holds the MongoDB connection across requests (Cloudflare's recommended
 * pattern — Hyperdrive does not support MongoDB). A plain Worker may not reuse
 * sockets between requests, so it had to open a fresh connection on every
 * call: 0.5–3s of TCP + TLS + SCRAM against Atlas, versus ~50ms for a query on
 * an open one. A Durable Object's I/O belongs to the object, not the request.
 *
 * The object is evicted after a short idle period; the next call reconnects.
 */
export class MongoConnection extends DurableObject<CloudflareEnv> {
    private db: Db | null = null;

    run(collection: string, req: MongoOp): Promise<unknown> {
        this.db ??= createMongoClient(this.env.MONGODB_URI).db(
            this.env.MONGODB_DATABASE || DEFAULT_DATABASE
        );
        return runMongoOp(this.db, collection, req);
    }
}
