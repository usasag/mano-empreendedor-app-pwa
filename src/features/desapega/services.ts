"use client";

import {
    collection,
    doc,
    getDoc,
    getDocs,
    addDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    limit,
    serverTimestamp,
    Timestamp,
    onSnapshot,
    increment,
} from "firebase/firestore";
import { ref, uploadBytes, getDownloadURL, deleteObject } from "firebase/storage";
import { db, storage } from "@/lib/firebase";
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

function generateWhatsAppLink(phone: string, itemName: string): string {
    const cleanPhone = phone.replace(/\D/g, "");
    const message = encodeURIComponent(`Olá! Vi seu anúncio "${itemName}" no Desapega UDV e tenho interesse.`);
    return `https://wa.me/55${cleanPhone}?text=${message}`;
}

export async function createDesapegaItem(
    data: Omit<DesapegaItem, "id" | "createdAt" | "updatedAt">,
    images: File[]
): Promise<DesapegaItem> {
    log.info("Creating desapega item:", data.title);
    
    const imageUrls: string[] = [];
    for (let i = 0; i < images.length; i++) {
        const imageRef = ref(storage, `desapega/${Date.now()}_${i}_${images[i].name}`);
        await uploadBytes(imageRef, images[i]);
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
            const imageRef = ref(storage, `desapega/${Date.now()}_${i}_${newImages[i].name}`);
            await uploadBytes(imageRef, newImages[i]);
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
    
    for (const imageUrl of item.images) {
        try {
            const imageRef = ref(storage, imageUrl);
            await deleteObject(imageRef);
        } catch {
            log.warn("Failed to delete image:", imageUrl);
        }
    }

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
    let q = query(collection(db, ITEMS_COLLECTION), orderBy("createdAt", "desc"));

    if (filters?.status) {
        q = query(q, where("status", "==", filters.status));
    }
    if (filters?.region) {
        q = query(q, where("region", "==", filters.region));
    }
    if (filters?.state) {
        q = query(q, where("state", "==", filters.state));
    }
    if (filters?.city) {
        q = query(q, where("city", "==", filters.city));
    }
    if (filters?.category) {
        q = query(q, where("category", "==", filters.category));
    }
    if (filters?.sellerId) {
        q = query(q, where("sellerId", "==", filters.sellerId));
    }
    if (filters?.limitCount) {
        q = query(q, limit(filters.limitCount));
    }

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
        ? `Desapega UDV - ${data.city}/${data.state}`
        : data.type === "nucleo"
            ? `Desapega UDV - ${data.nucleo} (${data.region})`
            : `Desapega UDV - ${data.region}`;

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
        where("region", "==", region),
        orderBy("memberCount", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
        } as DesapegaChatGroup;
    });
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

    await addDoc(collection(db, CHAT_MEMBERSHIPS_COLLECTION), {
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
        where("userId", "==", userId),
        orderBy("joinedAt", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            joinedAt: data.joinedAt?.toDate() || new Date(),
            lastReadAt: data.lastReadAt?.toDate(),
        } as DesapegaChatMembership;
    });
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
        orderBy("createdAt", "asc"),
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
        callback(messages);
    });
}

export async function getChatMessages(chatGroupId: string): Promise<DesapegaChatMessage[]> {
    const q = query(
        collection(db, CHAT_MESSAGES_COLLECTION),
        where("chatGroupId", "==", chatGroupId),
        orderBy("createdAt", "asc"),
        limit(100)
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((doc) => {
        const data = doc.data();
        return {
            id: doc.id,
            ...data,
            createdAt: data.createdAt?.toDate() || new Date(),
        } as DesapegaChatMessage;
    });
}

export async function markMessagesAsRead(chatGroupId: string, userId: string): Promise<void> {
    const membershipId = `${chatGroupId}_${userId}`;
    const membershipRef = doc(db, CHAT_MEMBERSHIPS_COLLECTION, membershipId);
    await updateDoc(membershipRef, {
        lastReadAt: serverTimestamp(),
    });
}
