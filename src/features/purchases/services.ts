import {
    collection,
    doc,
    addDoc,
    getDoc,
    getDocs,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    serverTimestamp,
    Timestamp,
} from "firebase/firestore";
import { db } from "@/lib/firebase";
import type { Purchase, PurchaseItem, PurchaseStatus, PaymentMethod } from "@/types/purchase";
export type { Purchase, PurchaseItem, PurchaseStatus, PaymentMethod };

const PURCHASES_COLLECTION = "purchases";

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
    if (data.buyerId === data.sellerId) {
        throw new Error("Você não pode comprar da sua própria loja.");
    }

    const purchaseData = {
        buyerId: data.buyerId,
        sellerId: data.sellerId,
        sellerName: data.sellerName,
        storeId: data.storeId || null,
        storeName: data.storeName || null,
        items: data.items,
        totalValue: data.totalValue,
        status: "completed" as PurchaseStatus,
        paymentMethod: data.paymentMethod,
        purchaseDate: serverTimestamp(),
        expectedDeliveryDate: data.expectedDeliveryDate ? Timestamp.fromDate(data.expectedDeliveryDate) : null,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
    };

    const docRef = await addDoc(collection(db, PURCHASES_COLLECTION), purchaseData);
    return docRef.id;
}

export async function getPurchase(purchaseId: string): Promise<Purchase | null> {
    const docRef = doc(db, PURCHASES_COLLECTION, purchaseId);
    const docSnap = await getDoc(docRef);
    if (docSnap.exists()) {
        const data = docSnap.data();
        return {
            id: docSnap.id,
            ...data,
            purchaseDate: data.purchaseDate?.toDate() || new Date(),
            expectedDeliveryDate: data.expectedDeliveryDate?.toDate(),
            actualDeliveryDate: data.actualDeliveryDate?.toDate(),
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
        } as Purchase;
    }
    return null;
}

export async function getUserPurchases(userId: string): Promise<Purchase[]> {
    const q = query(
        collection(db, PURCHASES_COLLECTION),
        where("buyerId", "==", userId),
        orderBy("purchaseDate", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
        const data = d.data();
        return {
            id: d.id,
            ...data,
            purchaseDate: data.purchaseDate?.toDate() || new Date(),
            expectedDeliveryDate: data.expectedDeliveryDate?.toDate(),
            actualDeliveryDate: data.actualDeliveryDate?.toDate(),
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
        } as Purchase;
    });
}

export async function getUserSales(userId: string): Promise<Purchase[]> {
    const q = query(
        collection(db, PURCHASES_COLLECTION),
        where("sellerId", "==", userId),
        orderBy("purchaseDate", "desc")
    );
    const snapshot = await getDocs(q);
    return snapshot.docs.map((d) => {
        const data = d.data();
        return {
            id: d.id,
            ...data,
            purchaseDate: data.purchaseDate?.toDate() || new Date(),
            expectedDeliveryDate: data.expectedDeliveryDate?.toDate(),
            actualDeliveryDate: data.actualDeliveryDate?.toDate(),
            createdAt: data.createdAt?.toDate() || new Date(),
            updatedAt: data.updatedAt?.toDate() || new Date(),
        } as Purchase;
    });
}

export async function updatePurchaseStatus(
    purchaseId: string,
    status: PurchaseStatus,
    actualDeliveryDate?: Date
): Promise<void> {
    const docRef = doc(db, PURCHASES_COLLECTION, purchaseId);
    await updateDoc(docRef, {
        status,
        actualDeliveryDate: actualDeliveryDate ? Timestamp.fromDate(actualDeliveryDate) : null,
        updatedAt: serverTimestamp(),
    });
}

export async function addItemsToPurchase(
    purchaseId: string,
    items: PurchaseItem[]
): Promise<void> {
    const docRef = doc(db, PURCHASES_COLLECTION, purchaseId);
    const purchase = await getPurchase(purchaseId);
    if (!purchase) throw new Error("Purchase not found");

    const updatedItems = [...purchase.items, ...items];
    const totalValue = updatedItems.reduce((sum, item) => sum + item.price * item.quantity, 0);

    await updateDoc(docRef, {
        items: updatedItems,
        totalValue,
        updatedAt: serverTimestamp(),
    });
}

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
    pix: "PIX",
    dinheiro: "Dinheiro",
    debito: "Débito",
    credito: "Crédito",
    transferencia: "Transferência",
    outro: "Outro",
    nao_informado: "Não informado",
};

export const PAYMENT_METHOD_OPTIONS = [
    { value: "pix", label: "PIX" },
    { value: "dinheiro", label: "Dinheiro" },
    { value: "debito", label: "Débito" },
    { value: "credito", label: "Crédito" },
    { value: "transferencia", label: "Transferência" },
    { value: "outro", label: "Outro" },
    { value: "nao_informado", label: "Não informado" },
];
