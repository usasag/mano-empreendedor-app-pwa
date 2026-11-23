"use server";

import { Store, StoreStatus, Product } from "@/types/store";
import type { OwnerRef, UDVRegion, UserRole } from "@/types/user";
import { removeUndefined } from "@/lib/utils";
import { analyticsTracker } from "@/lib/analytics/tracker";
import { mongoDb } from "@/lib/mongodb";
import { requireUser, requireAdmin } from "@/lib/auth/server";
import { dispatchNotification } from "@/features/notifications/dispatch";
import { notifyUsersInApp, getAdminUserIds } from "@/features/notifications/notify";
import { createLogger } from "@/lib/logger";

const log = createLogger("marketplace");
const STORES_COLLECTION = "stores";
const PRODUCTS_COLLECTION = "products";

/** Require the caller to own the given store, or be an administrator. */
async function requireStoreOwnerOrAdmin(storeId: string) {
    const me = await requireUser();
    if (me.role === "administrador") return me;
    const store = await mongoDb.collection<Store>(STORES_COLLECTION).findOne({ _id: storeId });
    if (!store || store.ownerId !== me.uid) {
        throw new Error("FORBIDDEN");
    }
    return me;
}

// --- Store Services ---

/**
 * Stage 1: Register a store application (3 fields + owner snapshot).
 * Status starts as "pending_registration".
 */
export const registerStore = async (
    userId: string,
    data: {
        name: string;
        goal: string;
        categories: string[];
        owner: OwnerRef;
    }
): Promise<string> => {
    const me = await requireUser();
    if (userId !== me.uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    const id = crypto.randomUUID();
    const storeData = {
        _id: id,
        id,
        ownerId: userId,
        owner: data.owner,
        name: data.name,
        goal: data.goal,
        categories: data.categories,
        description: "",
        region: "",
        whatsappPhone: "",
        status: "pending_registration" as StoreStatus,
        rating_avg: 0,
        rating_count: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    await mongoDb.collection(STORES_COLLECTION).insertOne(storeData);
    void analyticsTracker.storeCreated(id, data.name, data.categories, {
        userId,
        userEmail: data.owner.email,
    });

    // Tell the people who can act. Without this the request sits in the queue
    // and the admins only find it by opening the panel on a hunch.
    try {
        await notifyUsersInApp(await getAdminUserIds(), {
            type: "store_registration_requested",
            title: "Nova solicitação de loja",
            message: `${data.owner.displayName || "Um membro"} solicitou o cadastro da loja "${data.name}".`,
            titleEn: "New store request",
            messageEn: `${data.owner.displayName || "A member"} requested to register the store "${data.name}".`,
            link: "/admin",
            metadata: { storeId: id, storeName: data.name },
            dedupeKey: `store:${id}:registration_requested`,
        });
    } catch (err) {
        log.error("Failed to notify admins of a store request:", err);
    }
    return id;
};

export const updateStore = async (
    storeId: string,
    data: Partial<Store>
): Promise<void> => {
    const me = await requireStoreOwnerOrAdmin(storeId);
    // Only admins may change moderation status/comment (owners use
    // submitStoreForReview / updateStoreStatus paths); prevent self-approval.
    const safe: Partial<Store> = { ...data };
    if (me.role !== "administrador") {
        delete safe.status;
        delete safe.adminComment;
    }
    const updateData: Record<string, unknown> = removeUndefined({
        ...safe,
        updatedAt: new Date().toISOString(),
    });
    delete updateData.id;
    delete updateData._id;

    await mongoDb.collection(STORES_COLLECTION).updateOne(
        { _id: storeId },
        { $set: updateData }
    );
};

/** Store documents carry only `_id`; the app's Store type expects `id`. */
function mapStore(doc: (Store & { _id?: string }) | null): Store | null {
    if (!doc) return null;
    const { _id, ...rest } = doc as Store & { _id?: string };
    return { ...rest, id: String(_id ?? rest.id) };
}

export const getStore = async (storeId: string): Promise<Store | null> => {
    const doc = await mongoDb.collection<Store>(STORES_COLLECTION).findOne({ _id: storeId });
    return mapStore(doc as (Store & { _id?: string }) | null);
};

/**
 * Return ALL stores owned by a given user, ordered newest-first.
 *
 * Restricted to the owner: a store carries its owner's e-mail and phone in
 * `owner`, and stores awaiting approval are not public. Every export of this
 * module is a callable endpoint, so the check has to live here.
 */
export const getStoresByOwner = async (ownerId: string): Promise<Store[]> => {
    const me = await requireUser();
    if (ownerId !== me.uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    const docs = await mongoDb.collection<Store>(STORES_COLLECTION).find(
        { ownerId },
        { sort: { createdAt: -1 }, limit: 100 }
    );
    return docs.map((d) => mapStore(d as Store & { _id?: string })!) ;
};

/** Where a shop is, as the marketplace filters on it. */
export interface StoreLocationFilter {
    /** Two-letter UF, e.g. "AM". */
    state?: string;
    city?: string;
}

/**
 * Mongo clauses for a location filter.
 *
 * A shop that never filled its city in simply does not match a city filter —
 * which is right for a filter, and why the store form now asks for it.
 */
function locationQuery(filters?: StoreLocationFilter): Record<string, unknown> {
    const query: Record<string, unknown> = {};
    if (filters?.state) query.state = filters.state;
    if (filters?.city) query.city = filters.city;
    return query;
}

type StoreListFilter = StoreLocationFilter & { region?: string; category?: string };

function storeListQuery(filters?: StoreListFilter): Record<string, unknown> {
    const queryFilter: Record<string, unknown> = { status: "approved", ...locationQuery(filters) };

    if (filters?.region) {
        if (filters.region === "Global") {
            queryFilter.region = { $in: ["Global", ""] };
        } else {
            queryFilter.region = { $in: [filters.region, "Global"] };
        }
    }

    if (filters?.category) {
        queryFilter.categories = filters.category;
    }
    return queryFilter;
}

export const listStores = async (
    filters?: StoreListFilter,
    limitCount: number = 20,
    skip: number = 0
): Promise<Store[]> => {
    // `_id` breaks createdAt ties, so consecutive pages never overlap or skip.
    const docs = await mongoDb.collection<Store>(STORES_COLLECTION).find(
        storeListQuery(filters),
        { sort: { createdAt: -1, _id: -1 }, limit: limitCount, skip }
    );
    return docs.map((d) => mapStore(d as Store & { _id?: string })!) ;
};

/** How many shops match, so the Mercado can tell the buyer there are more. */
export const countStores = async (filters?: StoreListFilter): Promise<number> => {
    return mongoDb.collection(STORES_COLLECTION).count(storeListQuery(filters));
};

export const listAllStores = async (limitCount: number = 50): Promise<Store[]> => {
    const docs = await mongoDb.collection<Store>(STORES_COLLECTION).find(
        {},
        { sort: { createdAt: -1 }, limit: limitCount }
    );
    return docs.map((d) => mapStore(d as Store & { _id?: string })!) ;
};

/**
 * Submit a populated draft store for final admin review.
 * Transitions status from "draft" (or "revision") to "pending_review".
 */
export const submitStoreForReview = async (storeId: string): Promise<void> => {
    await requireStoreOwnerOrAdmin(storeId);
    await mongoDb.collection(STORES_COLLECTION).updateOne(
        { _id: storeId },
        {
            $set: {
                status: "pending_review" as StoreStatus,
                adminComment: "",
                updatedAt: new Date().toISOString(),
            }
        }
    );
    void analyticsTracker.storeSubmitted(storeId);

    try {
        const store = await mongoDb.collection<Store>(STORES_COLLECTION).findOne({ _id: storeId });
        await notifyUsersInApp(await getAdminUserIds(), {
            type: "store_review_requested",
            title: "Loja enviada para revisão",
            message: `A loja "${store?.name || "sem nome"}" foi finalizada e aguarda revisão final.`,
            titleEn: "Store submitted for review",
            messageEn: `The store "${store?.name || "unnamed"}" is finished and awaits final review.`,
            link: "/admin",
            metadata: { storeId, storeName: store?.name },
            dedupeKey: `store:${storeId}:review_requested`,
        });
    } catch (err) {
        log.error("Failed to notify admins of a store review request:", err);
    }
};

// --- Product Services ---

export const createProduct = async (
    storeId: string,
    data: Omit<Product, "id" | "createdAt" | "updatedAt" | "status" | "rating_avg" | "rating_count">
): Promise<string> => {
    await requireStoreOwnerOrAdmin(storeId);
    const id = crypto.randomUUID();
    const productData = {
        _id: id,
        id,
        ...data,
        storeId,
        titleLower: data.title.toLowerCase(),
        status: "approved" as Product["status"],
        viewCount: 0,
        rating_avg: 0,
        rating_count: 0,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
    };
    await mongoDb.collection(PRODUCTS_COLLECTION).insertOne(productData);
    void analyticsTracker.productCreated(id, storeId, data.title);
    return id;
};

export const updateProduct = async (
    storeId: string,
    productId: string,
    data: Partial<Product>
): Promise<void> => {
    const me = await requireStoreOwnerOrAdmin(storeId);
    const safe: Partial<Product> = { ...data };
    if (me.role !== "administrador") {
        delete safe.status;
    }
    const updateData: Record<string, unknown> = removeUndefined({
        ...safe,
        updatedAt: new Date().toISOString(),
    });
    if (data.title) {
        updateData.titleLower = data.title.toLowerCase();
    }
    delete updateData.id;
    delete updateData._id;

    await mongoDb.collection(PRODUCTS_COLLECTION).updateOne(
        { _id: productId, storeId },
        { $set: updateData }
    );
};

export const deleteProduct = async (storeId: string, productId: string): Promise<void> => {
    await requireStoreOwnerOrAdmin(storeId);
    await mongoDb.collection(PRODUCTS_COLLECTION).deleteOne({ _id: productId, storeId });
};

/**
 * Get a single product by store ID and product ID.
 */
export const getProduct = async (storeId: string, productId: string): Promise<Product | null> => {
    return mongoDb.collection<Product>(PRODUCTS_COLLECTION).findOne({ _id: productId, storeId });
};

export const incrementProductView = async (
    storeId: string,
    productId: string,
    actor?: { userId?: string; userEmail?: string; userRole?: UserRole; region?: UDVRegion }
): Promise<void> => {
    try {
        await mongoDb.collection(PRODUCTS_COLLECTION).updateOne(
            { _id: productId, storeId },
            { $inc: { viewCount: 1 } }
        );
    } catch {
        return;
    }
    void analyticsTracker.productViewed(productId, storeId, actor);
};

/** List products for a specific store. */
export const listStoreProducts = async (storeId: string): Promise<Product[]> => {
    return mongoDb.collection<Product>(PRODUCTS_COLLECTION).find(
        { storeId },
        { sort: { createdAt: -1 }, limit: 200 }
    );
};

/** List products across all stores. */
/**
 * Ids of stores that cleared the FINAL review.
 *
 * A store approved at stage one sits in "draft" while its owner fills it in —
 * it has not been reviewed yet. Product listings must gate on this, because a
 * product's own status says nothing about whether its store was ever approved.
 */
async function getApprovedStoreIds(location?: StoreLocationFilter): Promise<string[]> {
    const docs = await mongoDb
        .collection<{ _id: string }>(STORES_COLLECTION)
        .find({ status: "approved", ...locationQuery(location) }, { limit: 100000, projection: { _id: 1 } });
    return docs.map((d) => String(d._id));
}

/**
 * The cities and states that actually have an approved shop.
 *
 * The filter is built from this rather than from the full IBGE list, so a
 * buyer is never offered a city with nothing to buy in it.
 */
export const listStoreLocations = async (): Promise<Array<{ state: string; city: string }>> => {
    const docs = await mongoDb
        .collection<{ state?: string; city?: string }>(STORES_COLLECTION)
        .find({ status: "approved" }, { limit: 100000, projection: { state: 1, city: 1 } });

    const seen = new Map<string, { state: string; city: string }>();
    for (const doc of docs) {
        const state = (doc.state || "").trim();
        const city = (doc.city || "").trim();
        if (!state && !city) continue;
        seen.set(`${state}|${city}`, { state, city });
    }
    return [...seen.values()].sort(
        (a, b) => a.state.localeCompare(b.state, "pt-BR") || a.city.localeCompare(b.city, "pt-BR")
    );
};

type ProductListFilter = StoreLocationFilter & { region?: string; search?: string };

/** The product query, or null when no approved shop can match it. */
async function productListQuery(filters?: ProductListFilter): Promise<Record<string, unknown> | null> {
    // Both gates: the product is approved AND its store cleared final review.
    // Location comes from the shop rather than being copied onto every product,
    // so a seller who moves does not leave a trail of stale addresses.
    const approvedStoreIds = await getApprovedStoreIds(filters);
    if (approvedStoreIds.length === 0) return null;
    const queryFilter: Record<string, unknown> = {
        status: "approved",
        storeId: { $in: approvedStoreIds },
    };

    if (filters?.region) {
        if (filters.region === "Global") {
            queryFilter.region = { $in: ["Global", ""] };
        } else {
            queryFilter.region = { $in: [filters.region, "Global"] };
        }
    }

    if (filters?.search) {
        // Escaped: the raw string was compiled as a regex, so a buyer typing
        // "(" made Mongo throw and the whole Mercado — shops tab included —
        // showed "erro ao carregar".
        const searchLower = filters.search.toLowerCase().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        queryFilter.titleLower = { $regex: "^" + searchLower };
    }

    return queryFilter;
}

export const listAllProducts = async (
    filters?: ProductListFilter,
    limitCount: number = 40,
    skip: number = 0
): Promise<Product[]> => {
    const queryFilter = await productListQuery(filters);
    if (!queryFilter) return [];
    // `_id` breaks ties, so consecutive pages never overlap or skip.
    const sortOrder = filters?.search ? { titleLower: 1, _id: 1 } : { createdAt: -1, _id: -1 };

    return mongoDb.collection<Product>(PRODUCTS_COLLECTION).find(
        queryFilter,
        { sort: sortOrder, limit: limitCount, skip }
    );
};

/** How many products match, so the Mercado can tell the buyer there are more. */
export const countProducts = async (filters?: ProductListFilter): Promise<number> => {
    const queryFilter = await productListQuery(filters);
    if (!queryFilter) return 0;
    return mongoDb.collection(PRODUCTS_COLLECTION).count(queryFilter);
};

/** List ALL products across all stores for admin (no status filter). */
export const listAllProductsAdmin = async (
    limitCount: number = 100
): Promise<Product[]> => {
    return mongoDb.collection<Product>(PRODUCTS_COLLECTION).find(
        {},
        { sort: { createdAt: -1 }, limit: limitCount }
    );
};

// --- Admin Services ---

export const updateStoreStatus = async (
    storeId: string,
    status: StoreStatus,
    adminComment?: string
): Promise<void> => {
    await requireAdmin();

    const existing = await mongoDb.collection<Store>(STORES_COLLECTION).findOne({ _id: storeId });
    const statusBefore = existing?.status;

    const updateData: Record<string, unknown> = {
        status,
        updatedAt: new Date().toISOString(),
    };
    if (adminComment !== undefined) {
        updateData.adminComment = adminComment;
    }
    await mongoDb.collection(STORES_COLLECTION).updateOne(
        { _id: storeId },
        { $set: updateData }
    );
    void analyticsTracker.storeStatusUpdated(storeId, status);

    // Stores used to notify nobody at all — a seller could be approved, asked
    // for changes, or rejected and never hear about it. Mirrors the course flow:
    // both admin gates notify, and so does a request for changes.
    if (!existing || statusBefore === status) return;
    const ownerId = existing.ownerId;
    if (!ownerId) return;

    const storeName = existing.name || "Sua loja";
    const isRegistrationApproval = status === "draft" && statusBefore === "pending_registration";
    const comment = adminComment ? `

Motivo: ${adminComment}` : "";
    const commentEn = adminComment ? `

Reason: ${adminComment}` : "";

    try {
        if (isRegistrationApproval) {
            await dispatchNotification({
                userId: ownerId,
                type: "store_registration_approved",
                title: "Cadastro de loja aprovado!",
                message: `O cadastro da loja "${storeName}" foi aprovado. Você já pode cadastrar produtos e, ao terminar, enviá-la para revisão.`,
                titleEn: "Store registration approved!",
                messageEn: `The registration for "${storeName}" was approved. You can now add products and submit it for review when ready.`,
                link: `/my-store?store=${storeId}`,
                metadata: { storeId, storeName },
                dedupeKey: `store:${storeId}:registration_approved`,
            });
        } else if (status === "approved") {
            await dispatchNotification({
                userId: ownerId,
                type: "store_approved",
                title: "Loja aprovada!",
                message: `Sua loja "${storeName}" foi aprovada e já está visível no mercado.`,
                titleEn: "Store approved!",
                messageEn: `Your store "${storeName}" was approved and is now visible in the marketplace.`,
                link: `/marketplace/${storeId}`,
                metadata: { storeId, storeName },
                dedupeKey: `store:${storeId}:approved`,
            });
        } else if (status === "rejected") {
            await dispatchNotification({
                userId: ownerId,
                type: "store_rejected",
                title: "Loja rejeitada",
                message: `Sua loja "${storeName}" foi rejeitada após análise da administração.${comment}`,
                titleEn: "Store rejected",
                messageEn: `Your store "${storeName}" was rejected after administration review.${commentEn}`,
                link: `/my-store?store=${storeId}`,
                metadata: { storeId, storeName },
                dedupeKey: `store:${storeId}:rejected:${statusBefore || "unknown"}`,
            });
        } else if (status === "revision") {
            await dispatchNotification({
                userId: ownerId,
                type: "store_revision_requested",
                title: "Ajustes solicitados na sua loja",
                message: `A administração pediu ajustes na loja "${storeName}" antes de aprová-la.${comment}`,
                titleEn: "Changes requested on your store",
                messageEn: `The administration requested changes to "${storeName}" before approving it.${commentEn}`,
                link: `/my-store?store=${storeId}`,
                metadata: { storeId, storeName },
                dedupeKey: `store:${storeId}:revision:${statusBefore || "unknown"}`,
            });
        }
    } catch (err) {
        log.error(`Failed to dispatch store-status notification for store ${storeId}:`, err);
    }
};

export const updateProductStatus = async (
    storeId: string,
    productId: string,
    status: Product["status"]
): Promise<void> => {
    await requireAdmin();
    await mongoDb.collection(PRODUCTS_COLLECTION).updateOne(
        { _id: productId },
        { $set: { status, updatedAt: new Date().toISOString() } }
    );
};

// --- Count Services ---

export const getApprovedStoreCount = async (): Promise<number> => {
    return mongoDb.collection(STORES_COLLECTION).count({ status: "approved" });
};

export const getStoreCountByOwner = async (ownerId: string): Promise<number> => {
    const me = await requireUser();
    if (ownerId !== me.uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    return mongoDb.collection(STORES_COLLECTION).count({ ownerId });
};

export const getApprovedProductCount = async (): Promise<number> => {
    // Count what is actually visible, so the number matches the marketplace.
    const approvedStoreIds = await getApprovedStoreIds();
    if (approvedStoreIds.length === 0) return 0;
    return mongoDb
        .collection(PRODUCTS_COLLECTION)
        .count({ status: "approved", storeId: { $in: approvedStoreIds } });
};
