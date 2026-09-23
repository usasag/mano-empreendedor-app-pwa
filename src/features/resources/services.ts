"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireAdmin } from "@/lib/auth/server";
import { Resource } from "@/types/resource";
import { removeUndefined, toJsDate } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { getAllUserIds, notifyUsersInApp } from "@/features/notifications/notify";

const log = createLogger("resources");
const RESOURCES_COLLECTION = "resources";

type ResourceDoc = Omit<Resource, "id" | "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

function mapResource(doc: ResourceDoc): Resource {
    const { _id, ...rest } = doc;
    return { ...rest, id: _id };
}

export const listResources = async (): Promise<Resource[]> => {
    const docs = await mongoDb.collection<ResourceDoc>(RESOURCES_COLLECTION).find(
        {},
        { sort: { createdAt: -1 }, limit: 200 }
    );
    return docs.map(mapResource);
};

export const getResource = async (resourceId: string): Promise<Resource | null> => {
    const doc = await mongoDb.collection<ResourceDoc>(RESOURCES_COLLECTION).findOne({ _id: resourceId });
    return doc ? mapResource(doc) : null;
};

export const createResource = async (
    data: Omit<Resource, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    await requireAdmin();
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(RESOURCES_COLLECTION).insertOne(
        removeUndefined({ _id: id, ...data, createdAt: now, updatedAt: now })
    );

    // Write-path notification (replaces the Firestore onResourceCreated trigger).
    // Best-effort: never fail resource creation because of a notification error.
    try {
        const userIds = await getAllUserIds();
        await notifyUsersInApp(userIds, {
            type: "resource_created",
            title: "Novo recurso disponível",
            message: `"${data.title}"${data.category ? ` (${data.category})` : ""} foi adicionado à biblioteca de recursos.`,
            titleEn: "New resource available",
            messageEn: `"${data.title}"${data.category ? ` (${data.category})` : ""} was added to the resources library.`,
            link: "/resources",
            metadata: { resourceId: id, resourceTitle: data.title },
            dedupeKey: `resource:${id}:created`,
        });
    } catch (err) {
        log.error("Failed to dispatch resource-created notification:", err);
    }

    return id;
};

export const updateResource = async (
    resourceId: string,
    data: Partial<Resource>
): Promise<void> => {
    await requireAdmin();
    const updateData: Record<string, unknown> = removeUndefined({
        ...data,
        updatedAt: new Date().toISOString(),
    });
    delete updateData.id;
    delete updateData._id;
    delete updateData.createdAt;
    await mongoDb.collection(RESOURCES_COLLECTION).updateOne({ _id: resourceId }, { $set: updateData });
};

export const deleteResource = async (resourceId: string): Promise<void> => {
    await requireAdmin();
    await mongoDb.collection(RESOURCES_COLLECTION).deleteOne({ _id: resourceId });
};

export interface ResourceDownloadInfo {
    url: string;
    fallbackFileName: string;
}

function extensionFromType(type: string | undefined): string {
    const normalized = (type || "").trim().toLowerCase();
    if (!normalized) return "bin";
    if (normalized === "xls") return "xlsx";
    if (normalized === "doc") return "docx";
    if (normalized === "ppt") return "pptx";
    return normalized;
}

function sanitizeFileName(name: string): string {
    return (name || "recurso")
        .replace(/[^a-zA-Z0-9._-]+/g, "-")
        .replace(/-+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 120) || "recurso";
}

function ensureExt(fileName: string, ext: string): string {
    const safeExt = ext.replace(/^\.+/, "");
    if (!safeExt) return fileName;
    const suffix = `.${safeExt.toLowerCase()}`;
    if (fileName.toLowerCase().endsWith(suffix)) return fileName;
    return `${fileName}.${safeExt}`;
}

export const downloadResource = async (resourceId: string): Promise<ResourceDownloadInfo> => {
    const resource = await getResource(resourceId);
    if (!resource) {
        throw new Error("Resource not found");
    }

    const ext = extensionFromType(resource.type);
    const fallbackFileName = ensureExt(sanitizeFileName(resource.title), ext);
    const updatedAt = toJsDate(resource.updatedAt)?.getTime() ?? Date.now();
    const encodedName = encodeURIComponent(fallbackFileName);

    return {
        url: `/api/resources/${resourceId}/download?v=${updatedAt}&name=${encodedName}`,
        fallbackFileName,
    };
};
