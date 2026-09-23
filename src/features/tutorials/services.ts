"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireAdmin, getCurrentUser } from "@/lib/auth/server";
import { Tutorial } from "@/types/tutorial";
import { removeUndefined } from "@/lib/utils";

const TUTORIALS_COLLECTION = "tutorials";

type TutorialDoc = Omit<Tutorial, "id" | "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

function mapTutorial(doc: TutorialDoc): Tutorial {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id };
}

/**
 * Reference data shown in the resources page — public read, except that
 * `adminOnly` tutorials are withheld here rather than only being hidden by the
 * page. The resources page filters them client-side, but this is a "use server"
 * export, so anyone could call it directly and read them all.
 */
export const listTutorials = async (): Promise<Tutorial[]> => {
    const me = await getCurrentUser();
    const filter = me?.role === "administrador" ? {} : { adminOnly: { $ne: true } };
    const docs = await mongoDb.collection<TutorialDoc>(TUTORIALS_COLLECTION).find(
        filter,
        { sort: { order: 1 }, limit: 100 }
    );
    return docs.map(mapTutorial);
};

export const getTutorial = async (tutorialId: string): Promise<Tutorial | null> => {
    const doc = await mongoDb.collection<TutorialDoc>(TUTORIALS_COLLECTION).findOne({ _id: tutorialId });
    if (!doc) return null;
    if (doc.adminOnly) {
        const me = await getCurrentUser();
        if (me?.role !== "administrador") return null;
    }
    return mapTutorial(doc);
};

export const createTutorial = async (
    data: Omit<Tutorial, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    await requireAdmin();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(TUTORIALS_COLLECTION).insertOne(
        removeUndefined({ _id: id, ...data, createdAt: now, updatedAt: now })
    );
    return id;
};

export const updateTutorial = async (
    tutorialId: string,
    data: Partial<Tutorial>
): Promise<void> => {
    await requireAdmin();
    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        updatedAt: new Date().toISOString(),
    });
    delete updateData.id;
    delete updateData._id;
    delete updateData.createdAt;
    await mongoDb.collection(TUTORIALS_COLLECTION).updateOne(
        { _id: tutorialId },
        { $set: updateData }
    );
};

export const deleteTutorial = async (tutorialId: string): Promise<void> => {
    await requireAdmin();
    await mongoDb.collection(TUTORIALS_COLLECTION).deleteOne({ _id: tutorialId });
};
