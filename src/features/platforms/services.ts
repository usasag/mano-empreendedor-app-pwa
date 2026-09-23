"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth/server";
import { Platform } from "@/types/platform";
import { removeUndefined } from "@/lib/utils";

const PLATFORMS_COLLECTION = "platforms";

type PlatformDoc = Omit<Platform, "id" | "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

function mapPlatform(doc: PlatformDoc): Platform {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id };
}

// Reference data shown across the app — public read.
export const listPlatforms = async (): Promise<Platform[]> => {
    const docs = await mongoDb.collection<PlatformDoc>(PLATFORMS_COLLECTION).find(
        {},
        { sort: { order: 1 }, limit: 100 }
    );
    return docs.map(mapPlatform);
};

export const getPlatform = async (platformId: string): Promise<Platform | null> => {
    const doc = await mongoDb.collection<PlatformDoc>(PLATFORMS_COLLECTION).findOne({ _id: platformId });
    return doc ? mapPlatform(doc) : null;
};

export const createPlatform = async (
    data: Omit<Platform, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    await requireAdmin();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(PLATFORMS_COLLECTION).insertOne(
        removeUndefined({ _id: id, ...data, createdAt: now, updatedAt: now })
    );
    return id;
};

export const updatePlatform = async (
    platformId: string,
    data: Partial<Platform>
): Promise<void> => {
    await requireAdmin();
    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        updatedAt: new Date().toISOString(),
    });
    delete updateData.id;
    delete updateData._id;
    delete updateData.createdAt;
    await mongoDb.collection(PLATFORMS_COLLECTION).updateOne(
        { _id: platformId },
        { $set: updateData }
    );
};

export const deletePlatform = async (platformId: string): Promise<void> => {
    await requireAdmin();
    await mongoDb.collection(PLATFORMS_COLLECTION).deleteOne({ _id: platformId });
};
