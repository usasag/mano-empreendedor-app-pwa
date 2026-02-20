import type { UDVRegion } from "./user";

export type DesapegaItemStatus = "available" | "sold" | "reserved";

export type DesapegaItemCondition = "novo" | "semi-novo" | "usado";

export interface DesapegaItem {
    id: string;
    title: string;
    description: string;
    price: number;
    condition: DesapegaItemCondition;
    images: string[];
    status: DesapegaItemStatus;
    category: string;
    sellerId: string;
    sellerName: string;
    sellerPhotoURL?: string;
    sellerPhone?: string;
    region: UDVRegion;
    nucleo?: string;
    state: string;
    stateName: string;
    city: string;
    whatsappLink?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface DesapegaChatGroup {
    id: string;
    name: string;
    description?: string;
    region: UDVRegion;
    nucleo?: string;
    state: string;
    stateName: string;
    city: string;
    type: "region" | "nucleo" | "city";
    memberCount: number;
    createdAt: Date;
    updatedAt: Date;
}

export interface DesapegaChatMessage {
    id: string;
    chatGroupId: string;
    senderId: string;
    senderName: string;
    senderPhotoURL?: string;
    content: string;
    type: "text" | "image" | "item_share";
    itemId?: string;
    readBy?: string[];
    createdAt: Date;
}

export interface DesapegaChatMembership {
    id: string;
    chatGroupId: string;
    userId: string;
    userName: string;
    userPhotoURL?: string;
    joinedAt: Date;
    lastReadAt?: Date;
}

export const DESAPEGA_CATEGORIES = [
    "Eletrônicos",
    "Móveis",
    "Roupas e Acessórios",
    "Eletrodomésticos",
    "Veículos",
    "Brinquedos",
    "Livros",
    "Esportes",
    "Instrumentos Musicais",
    "Casa e Jardim",
    "Outros",
];
