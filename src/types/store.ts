import type { OwnerRef, UDVRegion } from "./user";

export type StoreStatus =
    | "pending_registration"
    | "draft"
    | "pending_review"
    | "approved"
    | "revision"
    | "rejected";

export interface Store {
    id: string;
    ownerId: string;
    owner: OwnerRef;
    name: string;
    description: string;
    region: UDVRegion | "";
    city?: string;
    state?: string;
    whatsappPhone: string;
    status: StoreStatus;
    rating_avg: number;
    rating_count: number;
    categories: string[];
    coverImage?: string;
    logoImage?: string;
    // Ofertas / Monetização
    subscriptionPlan?: "free" | "premium";
    // 2-stage approval fields
    goal?: string;
    adminComment?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Product {
    id: string;
    storeId: string;
    storeName: string;
    region: UDVRegion | "";
    title: string;
    description: string;
    price: number;
    /**
     * The value is agreed with the buyer instead of being listed — for
     * services quoted per job (arquitetura, reformas, consultoria). When true,
     * `price` is 0 and must never be shown as a currency; see
     * `src/features/marketplace/price.ts`.
     */
    priceOnRequest?: boolean;
    images: string[];
    tags: string[];
    is_featured: boolean;
    // Ofertas
    featuredUntil?: Date;
    viewCount?: number;
    //
    status: "pending" | "approved" | "rejected";
    rating_avg: number;
    rating_count: number;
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
