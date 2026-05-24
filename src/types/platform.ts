export type PlatformCategory =
    | "formalizacao"
    | "educacao"
    | "vendas"
    | "financas"
    | "marketing"
    | "gestao";

export interface Platform {
    id: string;
    name: string;
    description: string;
    url: string;
    logoUrl?: string;
    category: PlatformCategory;
    order: number;
    createdAt?: unknown; // Firestore Timestamp
    updatedAt?: unknown; // Firestore Timestamp
}
