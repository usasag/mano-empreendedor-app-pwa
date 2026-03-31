export type PurchaseStatus = 
    | "pending" 
    | "completed" 
    | "cancelled";

export type PaymentMethod = 
    | "pix"
    | "dinheiro"
    | "debito"
    | "credito"
    | "transferencia"
    | "outro"
    | "nao_informado";

export interface PurchaseItem {
    productId: string;
    productName: string;
    quantity: number;
    price: number;
    imageUrl?: string;
}

export interface Purchase {
    id: string;
    buyerId: string;
    sellerId: string;
    sellerName: string;
    storeId?: string;
    storeName?: string;
    items: PurchaseItem[];
    totalValue: number;
    status: PurchaseStatus;
    paymentMethod: PaymentMethod;
    purchaseDate: Date;
    expectedDeliveryDate?: Date;
    actualDeliveryDate?: Date;
    notes?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface PurchaseTrackingState {
    pendingProductId?: string;
    pendingStoreId?: string;
    pendingStoreName?: string;
    pendingSellerId?: string;
    lastWhatsAppRedirect?: number;
}
