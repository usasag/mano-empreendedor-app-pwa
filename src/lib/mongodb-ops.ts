import { MongoClient, Db, Filter, UpdateFilter, Document } from "mongodb";

export const DEFAULT_DATABASE = "mano-empreendedor";

export interface FindOptions {
    limit?: number;
    skip?: number;
    sort?: object;
    projection?: object;
}

/**
 * One database call, as plain data. On Workers it crosses an RPC boundary into
 * the MongoConnection Durable Object, so it must stay structured-cloneable.
 */
export type MongoOp =
    | { op: "findOne"; filter: object }
    | { op: "find"; filter: object; options?: FindOptions }
    | { op: "insertOne"; document: object }
    | { op: "bulkUpsert"; documents: { _id: string;[key: string]: unknown }[] }
    | { op: "updateOne"; filter: object; update: object; upsert: boolean }
    | { op: "updateMany"; filter: object; update: object }
    | { op: "deleteOne"; filter: object }
    | { op: "count"; filter: object };

export function createMongoClient(uri: string): MongoClient {
    return new MongoClient(uri, {
        maxPoolSize: 5,
        minPoolSize: 0,
        // Fail fast instead of hanging on the driver's ~30s default.
        serverSelectionTimeoutMS: 8000,
        connectTimeoutMS: 8000,
    });
}

export async function runMongoOp(db: Db, collection: string, req: MongoOp): Promise<unknown> {
    const coll = db.collection(collection);
    switch (req.op) {
        case "findOne":
            return coll.findOne(req.filter as Filter<Document>);
        case "find": {
            const { options } = req;
            let cursor = coll.find(req.filter as Filter<Document>);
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
            return cursor.toArray();
        }
        case "insertOne": {
            const res = await coll.insertOne(req.document as Document);
            return res.insertedId ? res.insertedId.toString() : "";
        }
        case "bulkUpsert":
            if (req.documents.length === 0) return;
            await coll.bulkWrite(
                req.documents.map(({ _id, ...fields }) => ({
                    updateOne: {
                        filter: { _id } as unknown as Filter<Document>,
                        update: { $set: fields } as UpdateFilter<Document>,
                        upsert: true,
                    },
                })),
                { ordered: false }
            );
            return;
        case "updateOne": {
            const res = await coll.updateOne(
                req.filter as Filter<Document>,
                req.update as UpdateFilter<Document>,
                { upsert: req.upsert }
            );
            return { matchedCount: res.matchedCount, modifiedCount: res.modifiedCount };
        }
        case "updateMany": {
            const res = await coll.updateMany(
                req.filter as Filter<Document>,
                req.update as UpdateFilter<Document>
            );
            return { matchedCount: res.matchedCount, modifiedCount: res.modifiedCount };
        }
        case "deleteOne":
            return (await coll.deleteOne(req.filter as Filter<Document>)).deletedCount;
        case "count":
            return coll.countDocuments(req.filter as Filter<Document>);
    }
}
