"use server";

import { mongoDb } from "@/lib/mongodb";
import { requireUser } from "@/lib/auth/server";
import { removeUndefined, toJsDate } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import type { Purchase, PurchaseItem, PurchaseStatus, PaymentMethod } from "@/types/purchase";
export type { Purchase, PurchaseItem, PurchaseStatus, PaymentMethod };

const log = createLogger("purchases");
const PURCHASES_COLLECTION = "purchases";

type PurchaseDoc = Omit<
    Purchase,
    "id" | "purchaseDate" | "expectedDeliveryDate" | "actualDeliveryDate" | "createdAt" | "updatedAt"
> & {
    _id: string;
    purchaseDate: string;
    expectedDeliveryDate?: string | null;
    actualDeliveryDate?: string | null;
    createdAt: string;
    updatedAt: string;
};

/** Allow the action only for the target user themselves or an administrator. */
async function requireSelfOrAdmin(uid: string) {
    const me = await requireUser();
    if (me.uid !== uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    return me;
}

function mapPurchase(doc: PurchaseDoc): Purchase {
    const { _id, purchaseDate, expectedDeliveryDate, actualDeliveryDate, createdAt, updatedAt, ...rest } = doc;
    return {
        ...rest,
        id: _id,
        purchaseDate: toJsDate(purchaseDate) ?? new Date(),
        expectedDeliveryDate: toJsDate(expectedDeliveryDate) ?? undefined,
        actualDeliveryDate: toJsDate(actualDeliveryDate) ?? undefined,
        createdAt: toJsDate(createdAt) ?? new Date(),
        updatedAt: toJsDate(updatedAt) ?? new Date(),
    };
}

export async function createPurchase(data: {
    buyerId: string;
    sellerId: string;
    sellerName: string;
    storeId?: string;
    storeName?: string;
    items: PurchaseItem[];
    totalValue: number;
    paymentMethod: PaymentMethod;
    expectedDeliveryDate?: Date;
}): Promise<string> {
    const me = await requireUser();
    if (data.buyerId !== me.uid) {
        log.warn(`Rejected createPurchase: caller ${me.uid} does not match buyer ${data.buyerId}`);
        throw new Error("FORBIDDEN");
    }
    if (data.buyerId === data.sellerId) {
        throw new Error("Você não pode comprar da sua própria loja.");
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const purchaseDoc = {
        _id: id,
        buyerId: data.buyerId,
        sellerId: data.sellerId,
        sellerName: data.sellerName,
        storeId: data.storeId || null,
        storeName: data.storeName || null,
        items: data.items,
        totalValue: data.totalValue,
        status: "completed" as PurchaseStatus,
        paymentMethod: data.paymentMethod,
        purchaseDate: now,
        expectedDeliveryDate: data.expectedDeliveryDate
            ? data.expectedDeliveryDate.toISOString()
            : null,
        actualDeliveryDate: null,
        createdAt: now,
        updatedAt: now,
    };

    await mongoDb.collection(PURCHASES_COLLECTION).insertOne(removeUndefined(purchaseDoc));
    return id;
}

/**
 * Load a purchase and assert the caller takes part in it.
 *
 * Every export of this "use server" module is a publicly callable endpoint, so
 * a purchase id is the only thing an outsider would otherwise need to read or
 * rewrite someone else's order.
 */
async function requirePurchaseParticipant(
    purchaseId: string,
    side: "any" | "seller"
): Promise<Purchase> {
    const me = await requireUser();
    const doc = await mongoDb
        .collection<PurchaseDoc>(PURCHASES_COLLECTION)
        .findOne({ _id: purchaseId });
    if (!doc) throw new Error("Purchase not found");
    const purchase = mapPurchase(doc);
    if (me.role === "administrador") return purchase;
    const allowed =
        side === "seller"
            ? purchase.sellerId === me.uid
            : purchase.sellerId === me.uid || purchase.buyerId === me.uid;
    if (!allowed) throw new Error("FORBIDDEN");
    return purchase;
}

export async function getPurchase(purchaseId: string): Promise<Purchase | null> {
    return requirePurchaseParticipant(purchaseId, "any");
}

export async function getUserPurchases(userId: string): Promise<Purchase[]> {
    await requireSelfOrAdmin(userId);
    const docs = await mongoDb.collection<PurchaseDoc>(PURCHASES_COLLECTION).find(
        { buyerId: userId },
        { sort: { purchaseDate: -1 } }
    );
    return docs.map(mapPurchase);
}

export async function getUserSales(userId: string): Promise<Purchase[]> {
    await requireSelfOrAdmin(userId);
    const docs = await mongoDb.collection<PurchaseDoc>(PURCHASES_COLLECTION).find(
        { sellerId: userId },
        { sort: { purchaseDate: -1 } }
    );
    return docs.map(mapPurchase);
}

export async function updatePurchaseStatus(
    purchaseId: string,
    status: PurchaseStatus,
    actualDeliveryDate?: Date
): Promise<void> {
    await requirePurchaseParticipant(purchaseId, "any");
    await mongoDb.collection(PURCHASES_COLLECTION).updateOne(
        { _id: purchaseId },
        {
            $set: {
                status,
                actualDeliveryDate: actualDeliveryDate ? actualDeliveryDate.toISOString() : null,
                updatedAt: new Date().toISOString(),
            },
        }
    );
}

export async function addItemsToPurchase(
    purchaseId: string,
    items: PurchaseItem[]
): Promise<void> {
    // Items change the order total, so this is the seller's call (or an admin's).
    const purchase = await requirePurchaseParticipant(purchaseId, "seller");

    const updatedItems = [...purchase.items, ...items];
    const totalValue = updatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    await mongoDb.collection(PURCHASES_COLLECTION).updateOne(
        { _id: purchaseId },
        {
            $set: {
                items: updatedItems,
                totalValue,
                updatedAt: new Date().toISOString(),
            },
        }
    );
}
