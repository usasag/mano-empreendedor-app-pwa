"use client";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    setDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    limit,
    orderBy,
    serverTimestamp,
    onSnapshot,
    increment,
    arrayUnion,
    writeBatch,
} from "firebase/firestore";
import type { QueryConstraint } from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
import { resolveStorageObjectPath } from "@/lib/firebase/storagePaths";
import { compressImageFile } from "@/lib/images/compress";
import type {
    DesapegaItem,
    DesapegaChatGroup,
    DesapegaChatMessage,
    DesapegaChatMembership,
    DesapegaItemStatus,
} from "@/types";
import type { UDVRegion } from "@/types/user";
import { createLogger } from "@/lib/logger";

const log = createLogger("desapega");

const ITEMS_COLLECTION = "desapega_items";
const CHAT_GROUPS_COLLECTION = "desapega_chat_groups";
const CHAT_MESSAGES_COLLECTION = "desapega_chat_messages";
const CHAT_MEMBERSHIPS_COLLECTION = "desapega_chat_memberships";

async function deleteStorageImage(urlOrPath: string): Promise<void> {
    const objectPath = resolveStorageObjectPath(urlOrPath);
    if (!objectPath) {
        log.warn("Skipping storage delete; unrecognized path:", urlOrPath);
        return;
    }
    await deleteObject(ref(storage, objectPath));
}

function generateWhatsAppLink(phone: string, itemName: string): string {
    const cleanPhone = phone.replace(/\D/g, "");
    const message = encodeURIComponent(`Olá! Vi seu anúncio "${itemName}" no Bazar do Desapego e tenho interesse.`);
    return `https://wa.me/55${cleanPhone}?text=${message}`;
}

export async function createDesapegaItem(
    data: Omit<DesapegaItem, "id" | "createdAt" | "updatedAt">,
    images: File[]
): Promise<DesapegaItem> {
    log.info("Creating desapega item:", data.title);
    
    const imageUrls: string[] = [];
    for (let i = 0; i < images.length; i++) {
        const compressed = await compressImageFile(images[i]);
        const imageRef = ref(storage, `desapega/${Date.now()}_${i}_${compressed.name}`);
        await uploadBytes(imageRef, compressed);
        const url = await getDownloadURL(imageRef);
        imageUrls.push(url);
    }

    const whatsappLink = data.sellerPhone 
        ? generateWhatsAppLink(data.sellerPhone, data.title) 
        : undefined;

    const docRef = await addDoc(collection(db, ITEMS_COLLECTION), {
        ...data,
        images: imageUrls,
        whatsappLink,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });

    log.info("Desapega item created:", docRef.id);
    
    return {
        id: docRef.id,
        ...data,
        images: imageUrls,
        whatsappLink,
        createdAt: new Date(),
        updatedAt: new Date(),
    };
}

export async function updateDesapegaItem(
    itemId: string,
    data: Partial<Omit<DesapegaItem, "id" | "createdAt" | "updatedAt">>,
    newImages?: File[]
): Promise<void> {
    log.info("Updating desapega item:", itemId);
    
    const updateData: Record<string, unknown> = {
        ...data,
        updatedAt: serverTimestamp(),
    };

    if (data.sellerPhone && data.title) {
        updateData.whatsappLink = generateWhatsAppLink(data.sellerPhone, data.title);
    }

    if (newImages && newImages.length > 0) {
        const currentItem = await getDesapegaItem(itemId);
        const imageUrls = [...(currentItem?.images || [])];
        
        for (let i = 0; i < newImages.length; i++) {
            const compressed = await compressImageFile(newImages[i]);
            const imageRef = ref(storage, `desapega/${Date.now()}_${i}_${compressed.name}`);
            await uploadBytes(imageRef, compressed);
            const url = await getDownloadURL(imageRef);
            imageUrls.push(url);
        }
        updateData.images = imageUrls;
    }

    const docRef = doc(db, ITEMS_COLLECTION, itemId);
    await updateDoc(docRef, updateData);
    log.info("Desapega item updated:", itemId);
}

export async function deleteDesapegaItem(itemId: string): Promise<void> {
    log.info("Deleting desapega item:", itemId);
    
    const item = await getDesapegaItem(itemId);
    if (!item) {
        throw new Error("Item not found");
    }
    
    await Promise.all(
        item.images.map(async (imageUrl) => {
            try {
                await deleteStorageImage(imageUrl);
            } catch {
                log.warn("Failed to delete image:", imageUrl);
            }
        })
    );

    const docRef = doc(db, ITEMS_COLLECTION, itemId);
    await deleteDoc(docRef);
    log.info("Desapega item deleted:", itemId);
}

export async function getDesapegaItem(itemId: string): Promise<DesapegaItem | null> {
    const docRef = doc(db, ITEMS_COLLECTION, itemId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) return null;
    
    const data = docSnap.data();
    return {
        id: docSnap.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
    } as DesapegaItem;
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
    const constraints: QueryConstraint[] = [];
    
    if (filters?.status) {
        constraints.push(where("status", "==", filters.status));
    }
    if (filters?.region) {
        constraints.push(where("region", "==", filters.region));
    }
    if (filters?.state) {
        constraints.push(where("state", "==", filters.state));
    }
    if (filters?.city) {
        constraints.push(where("city", "==", filters.city));
    }
    if (filters?.category) {
        constraints.push(where("category", "==", filters.category));
    }
    if (filters?.sellerId) {
        constraints.push(where("sellerId", "==", filters.sellerId));
    }

    // Server-side ordering — avoids client-side sort and ensures limit() returns the most recent items
    constraints.push(orderBy("createdAt", "desc"));
    constraints.push(limit(filters?.limitCount || 50));

    const q = query(collection(db, ITEMS_COLLECTION), ...constraints);
    const snapshot = await getDocs(q);
    
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
        } as DesapegaItem;
    });
}

export async function updateDesapegaItemStatus(
    itemId: string,
    status: DesapegaItemStatus
): Promise<void> {
    const docRef = doc(db, ITEMS_COLLECTION, itemId);
    await updateDoc(docRef, { status, updatedAt: serverTimestamp() });
}

export async function getOrCreateChatGroup(data: {
    region: UDVRegion;
    nucleo?: string;
    state: string;
    stateName: string;
    city: string;
    type: "region" | "nucleo" | "city";
}): Promise<DesapegaChatGroup> {
    const name = data.type === "city"
        ? `Bazar do Desapego - ${data.city}/${data.state}`
        : data.type === "nucleo"
            ? `Bazar do Desapego - ${data.nucleo} (${data.region})`
            : `Bazar do Desapego - ${data.region}`;

    let q = query(
        collection(db, CHAT_GROUPS_COLLECTION),
        where("region", "==", data.region),
        where("type", "==", data.type)
    );

    if (data.type === "city") {
        q = query(q, where("city", "==", data.city), where("state", "==", data.state));
    } else if (data.type === "nucleo" && data.nucleo) {
        q = query(q, where("nucleo", "==", data.nucleo));
    }

    const existing = await getDocs(q);
    if (!existing.empty) {
        const doc = existing.docs[0];
        const docData = doc.data();
        return {
            id: doc.id,
            ...docData,
            createdAt: docData.createdAt?.toDate() || new Date(),
            updatedAt: docData.updatedAt?.toDate() || new Date(),
        } as DesapegaChatGroup;
    }

    const docRef = await addDoc(collection(db, CHAT_GROUPS_COLLECTION), {
        name,
        region: data.region,
        nucleo: data.nucleo || "",
        state: data.state,
        stateName: data.stateName,
        city: data.city,
        type: data.type,
        memberCount: 0,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    });

    return {
        id: docRef.id,
        name,
        region: data.region,
        nucleo: data.nucleo,
        state: data.state,
        stateName: data.stateName,
        city: data.city,
        type: data.type,
        memberCount: 0,
        createdAt: new Date(),
        updatedAt: new Date(),
    };
}

export async function getChatGroupsByRegion(region: UDVRegion): Promise<DesapegaChatGroup[]> {
    const q = query(
        collection(db, CHAT_GROUPS_COLLECTION),
        where("region", "==", region)
    );
    const snapshot = await getDocs(q);
    const groups = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
        } as DesapegaChatGroup;
    });
    
    return groups.sort((a, b) => b.memberCount - a.memberCount);
}

export async function getChatGroupInfo(chatGroupId: string): Promise<DesapegaChatGroup | null> {
    const docRef = doc(db, CHAT_GROUPS_COLLECTION, chatGroupId);
    const docSnap = await getDoc(docRef);
    
    if (!docSnap.exists()) return null;
    
    const data = docSnap.data();
    return {
        id: docSnap.id,
        ...data,
        createdAt: data.createdAt?.toDate() || new Date(),
        updatedAt: data.updatedAt?.toDate() || new Date(),
    } as DesapegaChatGroup;
}

export async function joinChatGroup(
    chatGroupId: string,
    userId: string,
    userName: string,
    userPhotoURL?: string
): Promise<void> {
    const membershipId = `${chatGroupId}_${userId}`;
    const membershipRef = doc(db, CHAT_MEMBERSHIPS_COLLECTION, membershipId);
    const existing = await getDoc(membershipRef);
    
    if (existing.exists()) return;

    await setDoc(membershipRef, {
        id: membershipId,
        chatGroupId,
        userId,
        userName,
        userPhotoURL: userPhotoURL || "",
        joinedAt: serverTimestamp(),
        lastReadAt: serverTimestamp(),
    });

    const groupRef = doc(db, CHAT_GROUPS_COLLECTION, chatGroupId);
    await updateDoc(groupRef, {
        memberCount: increment(1),
        updatedAt: serverTimestamp(),
    });
}

export async function leaveChatGroup(chatGroupId: string, userId: string): Promise<void> {
    const membershipId = `${chatGroupId}_${userId}`;
    const membershipRef = doc(db, CHAT_MEMBERSHIPS_COLLECTION, membershipId);
    await deleteDoc(membershipRef);

    const groupRef = doc(db, CHAT_GROUPS_COLLECTION, chatGroupId);
    await updateDoc(groupRef, {
        memberCount: increment(-1),
        updatedAt: serverTimestamp(),
    });
}

export async function getUserChatMemberships(userId: string): Promise<DesapegaChatMembership[]> {
    const q = query(
        collection(db, CHAT_MEMBERSHIPS_COLLECTION),
        where("userId", "==", userId)
    );
    const snapshot = await getDocs(q);
    const memberships = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            joinedAt: data.joinedAt?.toDate() || new Date(),
            lastReadAt: data.lastReadAt?.toDate(),
        } as DesapegaChatMembership;
    });
    return memberships.sort((a, b) => b.joinedAt.getTime() - a.joinedAt.getTime());
}

export async function sendChatMessage(
    chatGroupId: string,
    senderId: string,
    senderName: string,
    senderPhotoURL: string | undefined,
    content: string,
    type: "text" | "image" | "item_share" = "text",
    itemId?: string
): Promise<DesapegaChatMessage> {
    const docRef = await addDoc(collection(db, CHAT_MESSAGES_COLLECTION), {
        chatGroupId,
        senderId,
        senderName,
        senderPhotoURL: senderPhotoURL || "",
        content,
        type,
        itemId: itemId || "",
        createdAt: serverTimestamp(),
    });

    return {
        id: docRef.id,
        chatGroupId,
        senderId,
        senderName,
        senderPhotoURL,
        content,
        type,
        itemId,
        createdAt: new Date(),
    };
}

export function subscribeToChatMessages(
    chatGroupId: string,
    callback: (messages: DesapegaChatMessage[]) => void
): () => void {
    const q = query(
        collection(db, CHAT_MESSAGES_COLLECTION),
        where("chatGroupId", "==", chatGroupId),
        limit(100)
    );

    return onSnapshot(q, (snapshot) => {
        const messages = snapshot.docs.map((doc) => {
            const data = doc.data();
            return {
                id: doc.id,
                ...data,
                createdAt: data.createdAt?.toDate() || new Date(),
            } as DesapegaChatMessage;
        });
        callback(messages.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime()));
    });
}

export async function getChatMessages(chatGroupId: string): Promise<DesapegaChatMessage[]> {
    const q = query(
        collection(db, CHAT_MESSAGES_COLLECTION),
        where("chatGroupId", "==", chatGroupId),
        limit(100)
    );
    const snapshot = await getDocs(q);
    const messages = snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
        } as DesapegaChatMessage;
    });
    return messages.sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime());
}

export async function markMessagesAsRead(chatGroupId: string, userId: string): Promise<void> {
    const membershipId = `${chatGroupId}_${userId}`;
    const membershipRef = doc(db, CHAT_MEMBERSHIPS_COLLECTION, membershipId);
    await updateDoc(membershipRef, {
        lastReadAt: serverTimestamp(),
    });

    // Only fetch recent messages (limit 100) to avoid reading the entire chat history
    const q = query(
        collection(db, CHAT_MESSAGES_COLLECTION),
        where("chatGroupId", "==", chatGroupId),
        orderBy("createdAt", "desc"),
        limit(100)
    );
    const snapshot = await getDocs(q);
    
    const batch = writeBatch(db);
    let updateCount = 0;
    snapshot.docs.forEach((docSnap) => {
        const data = docSnap.data();
        if (!data.readBy?.includes(userId)) {
            batch.update(docSnap.ref, {
                readBy: arrayUnion(userId),
            });
            updateCount++;
        }
    });
    
    if (updateCount > 0) {
        await batch.commit();
    }
}
