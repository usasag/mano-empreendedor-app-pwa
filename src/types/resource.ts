export interface Resource {
    id: string;
    title: string;
    description: string;
    category: string;
    type: string; // PDF, XLS, DOC, etc.
    url: string; // Public Google Drive URL used for download proxy
    createdAt?: unknown; // Firestore Timestamp
    updatedAt?: unknown; // Firestore Timestamp
}

export type ResourceCategory = "Gestão" | "Marketing" | "Finanças" | "Jurídico" | "Vendas";
export type ResourceType = "PDF" | "XLS" | "DOC" | "PPT";
