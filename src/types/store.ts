export type StoreStatus = "pending" | "approved" | "rejected";

export interface Store {
    id: string;
    ownerId: string;
    name: string;
    description: string;
    region: string;
    whatsappPhone: string;
    status: StoreStatus;
    rating_avg: number;
    rating_count: number;
    categories: string[];
    coverImage?: string;
    logoImage?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Product {
    id: string;
    storeId: string;
    storeName: string;
    region: string;
    title: string;
    description: string;
    price: number;
    images: string[];
    tags: string[];
    is_featured: boolean;
    status: StoreStatus;
    createdAt: Date;
    updatedAt: Date;
}

export interface CartItem {
    product: Product;
    quantity: number;
}

export interface CartByStore {
    storeId: string;
    storeName: string;
    whatsappPhone: string;
    items: CartItem[];
}

export interface OrderMessage {
    storeId: string;
    storeName: string;
    whatsappPhone: string;
    items: CartItem[];
    buyerName: string;
    buyerPhone: string;
    totalPrice: number;
    generatedAt: Date;
}
