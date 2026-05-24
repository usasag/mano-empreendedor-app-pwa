import {
    collection,
    doc,
    getDoc,
    getDocs,
    query,
    orderBy,
    limit,
    serverTimestamp,
    addDoc,
    updateDoc,
    deleteDoc,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import { Resource } from "@/types/resource";
import { removeUndefined } from "@/lib/utils";

const RESOURCES_COLLECTION = "resources";

export const listResources = async (): Promise<Resource[]> => {
    const q = query(
        collection(db, RESOURCES_COLLECTION),
        orderBy("createdAt", "desc"),
        limit(200)
    );
    const querySnapshot = await getDocs(q);
    return querySnapshot.docs.map((doc) => ({
        id: doc.id,
        ...doc.data(),
    })) as Resource[];
};

export const getResource = async (resourceId: string): Promise<Resource | null> => {
    const docRef = doc(db, RESOURCES_COLLECTION, resourceId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        return { id: docSnap.id, ...docSnap.data() } as Resource;
    }
    return null;
};

export const createResource = async (
    data: Omit<Resource, "id" | "createdAt" | "updatedAt">
): Promise<string> => {
    const docRef = await addDoc(collection(db, RESOURCES_COLLECTION), removeUndefined({
        ...data,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    }));
    return docRef.id;
};

export const updateResource = async (
    resourceId: string,
    data: Partial<Resource>
): Promise<void> => {
    const docRef = doc(db, RESOURCES_COLLECTION, resourceId);
    await updateDoc(docRef, removeUndefined({
        ...data,
        updatedAt: serverTimestamp(),
    }));
};

export const deleteResource = async (resourceId: string): Promise<void> => {
    const docRef = doc(db, RESOURCES_COLLECTION, resourceId);
    await deleteDoc(docRef);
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
    const updatedAt =
        typeof resource.updatedAt === "object" && resource.updatedAt !== null && "toDate" in (resource.updatedAt as object)
            ? (resource.updatedAt as { toDate: () => Date }).toDate().getTime()
            : Date.now();

    const encodedName = encodeURIComponent(fallbackFileName);

    return {
        url: `/api/resources/${resourceId}/download?v=${updatedAt}&name=${encodedName}`,
        fallbackFileName,
    };
};
