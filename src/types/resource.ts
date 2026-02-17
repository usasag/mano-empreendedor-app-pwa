export interface Resource {
    id: string;
    title: string;
    description: string;
    category: string;
    type: string; // PDF, XLS, DOC, etc.
    url?: string; // Download URL (when integrated with backend)
    createdAt?: any; // Firestore Timestamp
    updatedAt?: any; // Firestore Timestamp
}

export type ResourceCategory = "Gestão" | "Marketing" | "Finanças" | "Jurídico" | "Vendas";
export type ResourceType = "PDF" | "XLS" | "DOC" | "PPT";
