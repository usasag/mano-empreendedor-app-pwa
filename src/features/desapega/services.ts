"use server";

import { mongoDb } from "@/lib/mongodb";
import { deleteR2Object } from "@/lib/storage/r2-server";
import { removeUndefined } from "@/lib/utils";
import { createLogger } from "@/lib/logger";
import { requireUser } from "@/lib/auth/server";
import type {
    DesapegaItem,
    DesapegaChatGroup,
    DesapegaChatMessage,
    DesapegaChatMembership,
    DesapegaItemStatus,
    DesapegaDonationType,
} from "@/types";
import { hasValidPrice } from "./price";
import type { UDVRegion } from "@/types/user";

const log = createLogger("desapega");

const ITEMS_COLLECTION = "desapega_items";
const CHAT_GROUPS_COLLECTION = "desapega_chat_groups";
const CHAT_MESSAGES_COLLECTION = "desapega_chat_messages";
const CHAT_MEMBERSHIPS_COLLECTION = "desapega_chat_memberships";

/** Allow only the target user themselves or an administrator. */
async function requireSelfOrAdmin(uid: string) {
    const me = await requireUser();
    if (me.uid !== uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    return me;
}

/** Require the caller to own the given desapega item, or be an administrator. */
async function requireItemOwnerOrAdmin(itemId: string) {
    const me = await requireUser();
    if (me.role === "administrador") return me;
    const item = await mongoDb.collection<ItemDoc>(ITEMS_COLLECTION).findOne({ _id: itemId });
    if (!item || item.sellerId !== me.uid) {
        throw new Error("FORBIDDEN");
    }
    return me;
}

type ItemDoc = Omit<DesapegaItem, "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

type ChatGroupDoc = Omit<DesapegaChatGroup, "createdAt" | "updatedAt"> & {
    _id: string;
    createdAt: string;
    updatedAt: string;
};

type ChatMessageDoc = Omit<DesapegaChatMessage, "createdAt"> & {
    _id: string;
    createdAt: string;
};

type ChatMembershipDoc = Omit<DesapegaChatMembership, "joinedAt" | "lastReadAt"> & {
    _id: string;
    joinedAt: string;
    lastReadAt?: string;
};

function mapItem(doc: ItemDoc): DesapegaItem {
    const { _id, createdAt, updatedAt, ...rest } = doc;
    return {
        ...rest,
        id: _id,
        createdAt: new Date(createdAt),
        updatedAt: new Date(updatedAt),
    };
}

function mapGroup(doc: ChatGroupDoc): DesapegaChatGroup {
    const { _id, createdAt, updatedAt, ...rest } = doc;
    return {
        ...rest,
        id: _id,
        createdAt: new Date(createdAt),
        updatedAt: new Date(updatedAt),
    };
}

function mapMessage(doc: ChatMessageDoc): DesapegaChatMessage {
    const { _id, createdAt, ...rest } = doc;
    return {
        ...rest,
        id: _id,
        createdAt: new Date(createdAt),
    };
}

function mapMembership(doc: ChatMembershipDoc): DesapegaChatMembership {
    const { _id, joinedAt, lastReadAt, ...rest } = doc;
    return {
        ...rest,
        id: _id,
        joinedAt: new Date(joinedAt),
        lastReadAt: lastReadAt ? new Date(lastReadAt) : undefined,
    };
}

function generateWhatsAppLink(phone: string, itemName: string): string {
    const cleanPhone = phone.replace(/\D/g, "");
    const message = encodeURIComponent(`Olá! Vi seu anúncio "${itemName}" no Bazar do Desapego e tenho interesse.`);
    return `https://wa.me/55${cleanPhone}?text=${message}`;
}

/** Server actions accept any payload, so the price rule is enforced here too. */
function assertValidPrice(data: Pick<DesapegaItem, "price" | "priceNegotiable">) {
    if (!hasValidPrice(data)) {
        throw new Error("INVALID_PRICE");
    }
}

// --- Item Services ---

export async function createDesapegaItem(
    data: Omit<DesapegaItem, "id" | "createdAt" | "updatedAt">,
    imageUrls: string[]
): Promise<DesapegaItem> {
    const me = await requireUser();
    if (data.sellerId !== me.uid && me.role !== "administrador") {
        throw new Error("FORBIDDEN");
    }
    assertValidPrice(data);
    log.info("Creating desapega item:", data.title);

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    const whatsappLink = data.sellerPhone
        ? generateWhatsAppLink(data.sellerPhone, data.title)
        : undefined;

    const itemDoc = removeUndefined({
        ...data,
        _id: id,
        id,
        images: imageUrls,
        whatsappLink,
        createdAt: now,
        updatedAt: now,
    });

    await mongoDb.collection(ITEMS_COLLECTION).insertOne(itemDoc);
    log.info("Desapega item created:", id);

    return {
        ...data,
        id,
        images: imageUrls,
        whatsappLink,
        createdAt: new Date(now),
        updatedAt: new Date(now),
    };
}

/**
 * What a seller may change on their own listing. Anything else in the payload
 * (seller, status, whatsappLink…) is dropped: a server action receives
 * whatever the client sends, and a hand-written whatsappLink would be opened
 * by every buyer who taps "Chamar no WhatsApp".
 */
const EDITABLE_FIELDS = [
    "title",
    "description",
    "price",
    "priceNegotiable",
    "originalPrice",
    "condition",
    "category",
    "state",
    "stateName",
    "city",
    "images",
] as const;

type EditableItemFields = Pick<DesapegaItem, (typeof EDITABLE_FIELDS)[number]>;

export async function updateDesapegaItem(
    itemId: string,
    data: Partial<EditableItemFields>,
    newImageUrls?: string[]
): Promise<void> {
    await requireItemOwnerOrAdmin(itemId);
    const current = await getDesapegaItem(itemId);
    if (!current) {
        throw new Error("Item not found");
    }

    const allowed: Record<string, unknown> = {};
    for (const field of EDITABLE_FIELDS) {
        allowed[field] = data[field];
    }

    if (data.price !== undefined || data.priceNegotiable !== undefined) {
        assertValidPrice({
            price: data.price ?? current.price,
            priceNegotiable: data.priceNegotiable ?? current.priceNegotiable,
        });
    }
    log.info("Updating desapega item:", itemId);

    const updateData: Record<string, unknown> = removeUndefined({
        ...allowed,
        updatedAt: new Date().toISOString(),
    });

    if (current.sellerPhone) {
        updateData.whatsappLink = generateWhatsAppLink(current.sellerPhone, data.title ?? current.title);
    }

    if (newImageUrls && newImageUrls.length > 0) {
        updateData.images = [...(current.images || []), ...newImageUrls];
    }

    await mongoDb.collection(ITEMS_COLLECTION).updateOne({ _id: itemId }, { $set: updateData });
    log.info("Desapega item updated:", itemId);
}

export async function deleteDesapegaItem(itemId: string): Promise<void> {
    await requireItemOwnerOrAdmin(itemId);
    log.info("Deleting desapega item:", itemId);

    const item = await getDesapegaItem(itemId);
    if (!item) {
        throw new Error("Item not found");
    }

    await Promise.all(
        item.images.map(async (imageUrl) => {
            try {
                await deleteR2Object(imageUrl);
            } catch {
                log.warn("Failed to delete image:", imageUrl);
            }
        })
    );

    await mongoDb.collection(ITEMS_COLLECTION).deleteOne({ _id: itemId });
    log.info("Desapega item deleted:", itemId);
}

export async function getDesapegaItem(itemId: string): Promise<DesapegaItem | null> {
    const doc = await mongoDb.collection<ItemDoc>(ITEMS_COLLECTION).findOne({ _id: itemId });
    return doc ? mapItem(doc) : null;
}

export async function listDesapegaItems(filters?: {
    region?: UDVRegion;
    state?: string;
    city?: string;
    category?: string;
    status?: DesapegaItemStatus;
    sellerId?: string;
    limitCount?: number;
}): Promise<DesapegaItem[]> {
    const queryFilter: Record<string, unknown> = {};

    if (filters?.status) queryFilter.status = filters.status;
    if (filters?.region) queryFilter.region = filters.region;
    if (filters?.state) queryFilter.state = filters.state;
    if (filters?.city) queryFilter.city = filters.city;
    if (filters?.category) queryFilter.category = filters.category;
    if (filters?.sellerId) queryFilter.sellerId = filters.sellerId;

    const docs = await mongoDb.collection<ItemDoc>(ITEMS_COLLECTION).find(
        queryFilter,
        { sort: { createdAt: -1 }, limit: filters?.limitCount || 50 }
    );

    return docs.map(mapItem);
}

export async function updateDesapegaItemStatus(
    itemId: string,
    status: DesapegaItemStatus,
    sale?: { donationType: DesapegaDonationType; donationNucleo?: string }
): Promise<void> {
    await requireItemOwnerOrAdmin(itemId);
    await mongoDb.collection(ITEMS_COLLECTION).updateOne(
        { _id: itemId },
        {
            $set: removeUndefined({
                status,
                donationType: sale?.donationType,
                donationNucleo: sale?.donationType === "donate" ? sale.donationNucleo : undefined,
                updatedAt: new Date().toISOString(),
            }),
        }
    );
}

// --- Chat Group Services ---

export async function getOrCreateChatGroup(data: {
    region: UDVRegion;
    nucleo?: string;
    state: string;
    stateName: string;
    city: string;
    type: "region" | "nucleo" | "city";
}): Promise<DesapegaChatGroup> {
    await requireUser();
    const name = data.type === "city"
        ? `Bazar do Desapego - ${data.city}/${data.state}`
        : data.type === "nucleo"
            ? `Bazar do Desapego - ${data.nucleo} (${data.region})`
            : `Bazar do Desapego - ${data.region}`;

    const filter: Record<string, unknown> = { region: data.region, type: data.type };
    if (data.type === "city") {
        filter.city = data.city;
        filter.state = data.state;
    } else if (data.type === "nucleo" && data.nucleo) {
        filter.nucleo = data.nucleo;
    }

    const existing = await mongoDb.collection<ChatGroupDoc>(CHAT_GROUPS_COLLECTION).find(filter, { limit: 1 });
    if (existing[0]) {
        return mapGroup(existing[0]);
    }

    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(CHAT_GROUPS_COLLECTION).insertOne({
        _id: id,
        id,
        name,
        region: data.region,
        nucleo: data.nucleo || "",
        state: data.state,
        stateName: data.stateName,
        city: data.city,
        type: data.type,
        memberCount: 0,
        createdAt: now,
        updatedAt: now,
    });

    return {
        id,
        name,
        region: data.region,
        nucleo: data.nucleo,
        state: data.state,
        stateName: data.stateName,
        city: data.city,
        type: data.type,
        memberCount: 0,
        createdAt: new Date(now),
        updatedAt: new Date(now),
    };
}

export async function getChatGroupsByRegion(region: UDVRegion): Promise<DesapegaChatGroup[]> {
    const docs = await mongoDb.collection<ChatGroupDoc>(CHAT_GROUPS_COLLECTION).find({ region }, { limit: 100 });
    return docs.map(mapGroup).sort((a, b) => b.memberCount - a.memberCount);
}

export async function getChatGroupInfo(chatGroupId: string): Promise<DesapegaChatGroup | null> {
    const doc = await mongoDb.collection<ChatGroupDoc>(CHAT_GROUPS_COLLECTION).findOne({ _id: chatGroupId });
    return doc ? mapGroup(doc) : null;
}

export async function joinChatGroup(
    chatGroupId: string,
    userId: string,
    userName: string,
    userPhotoURL?: string
): Promise<void> {
    await requireSelfOrAdmin(userId);
    const membershipId = `${chatGroupId}_${userId}`;
    const existing = await mongoDb.collection<ChatMembershipDoc>(CHAT_MEMBERSHIPS_COLLECTION).findOne({ _id: membershipId });
    if (existing) return;

    const now = new Date().toISOString();
    await mongoDb.collection(CHAT_MEMBERSHIPS_COLLECTION).insertOne({
        _id: membershipId,
        id: membershipId,
        chatGroupId,
        userId,
        userName,
        userPhotoURL: userPhotoURL || "",
        joinedAt: now,
        lastReadAt: now,
    });

    await mongoDb.collection(CHAT_GROUPS_COLLECTION).updateOne(
        { _id: chatGroupId },
        { $inc: { memberCount: 1 }, $set: { updatedAt: now } }
    );
}

export async function leaveChatGroup(chatGroupId: string, userId: string): Promise<void> {
    await requireSelfOrAdmin(userId);
    const membershipId = `${chatGroupId}_${userId}`;
    await mongoDb.collection(CHAT_MEMBERSHIPS_COLLECTION).deleteOne({ _id: membershipId });

    await mongoDb.collection(CHAT_GROUPS_COLLECTION).updateOne(
        { _id: chatGroupId },
        { $inc: { memberCount: -1 }, $set: { updatedAt: new Date().toISOString() } }
    );
}

export async function getUserChatMemberships(userId: string): Promise<DesapegaChatMembership[]> {
    const docs = await mongoDb.collection<ChatMembershipDoc>(CHAT_MEMBERSHIPS_COLLECTION).find({ userId }, { limit: 100 });
    return docs.map(mapMembership).sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime());
}

// --- Chat Message Services ---

export async function sendChatMessage(
    chatGroupId: string,
    senderId: string,
    senderName: string,
    senderPhotoURL: string | undefined,
    content: string,
    type: "text" | "image" | "item_share" = "text",
    itemId?: string
): Promise<DesapegaChatMessage> {
    await requireSelfOrAdmin(senderId);
    const id = crypto.randomUUID();
    const now = new Date().toISOString();
    await mongoDb.collection(CHAT_MESSAGES_COLLECTION).insertOne({
        _id: id,
        id,
        chatGroupId,
        senderId,
        senderName,
        senderPhotoURL: senderPhotoURL || "",
        content,
        type,
        itemId: itemId || "",
        readBy: [senderId],
        createdAt: now,
    });

    return {
        id,
        chatGroupId,
        senderId,
        senderName,
        senderPhotoURL,
        content,
        type,
        itemId,
        readBy: [senderId],
        createdAt: new Date(now),
    };
}

export async function getChatMessages(chatGroupId: string): Promise<DesapegaChatMessage[]> {
    const docs = await mongoDb.collection<ChatMessageDoc>(CHAT_MESSAGES_COLLECTION).find(
        { chatGroupId },
        { limit: 100 }
    );
    return docs.map(mapMessage).sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

export async function markMessagesAsRead(chatGroupId: string, userId: string): Promise<void> {
    await requireSelfOrAdmin(userId);
    const membershipId = `${chatGroupId}_${userId}`;
    await mongoDb.collection(CHAT_MEMBERSHIPS_COLLECTION).updateOne(
        { _id: membershipId },
        { $set: { lastReadAt: new Date().toISOString() } }
    );

    await mongoDb.collection(CHAT_MESSAGES_COLLECTION).updateMany(
        { chatGroupId, readBy: { $ne: userId } },
        { $addToSet: { readBy: userId } }
    );
}
