export type TutorialCategory =
    | "loja"
    | "cursos"
    | "compras"
    | "mentoria"
    | "suporte"
    | "admin"
    | "perfil"
    | "desapega"
    | "recursos"
    | "eventos"
    | "notificacoes";

export interface Tutorial {
    id: string;
    title: string;
    description: string;
    videoUrl: string;
    thumbnailUrl?: string;
    category: TutorialCategory;
    adminOnly: boolean;
    order: number;
    createdAt?: unknown; // Firestore Timestamp
    updatedAt?: unknown; // Firestore Timestamp
}
