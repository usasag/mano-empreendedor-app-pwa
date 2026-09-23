export type UserRole = "membro" | "vendedor" | "instrutor" | "organizador" | "moderador" | "administrador";

import type { NotificationPreferences } from "./notification";

export type UDVRegion =
    | "Global"
    | "1ª Região"
    | "2ª Região"
    | "3ª Região"
    | "4ª Região"
    | "5ª Região"
    | "6ª Região"
    | "7ª Região"
    | "8ª Região"
    | "9ª Região"
    | "10ª Região"
    | "11ª Região"
    | "12ª Região"
    | "13ª Região"
    | "14ª Região"
    | "15ª Região"
    | "16ª Região"
    | "17ª Região"
    | "18ª Região"
    | "19ª Região"
    // Formação administrativa, não uma região geográfica: quem pertence à Sede
    // Geral não tem núcleo local, e o cadastro não pede um.
    | "Sede Geral"
    | "Outros";

export type UserInterest = "vendedor" | "comprador" | "instrutor";

/**
 * Embedded snapshot of the user who owns/created a resource (Store, Course, etc.).
 * Kept denormalized on the document for quick display without extra reads.
 */
export interface OwnerRef {
    uid: string;
    displayName: string;
    email: string;
    phone?: string;
    photoURL?: string;
}

export interface UserProfile {
    uid: string;
    email: string;
    displayName: string;
    photoURL?: string;
    phone?: string;
    role: UserRole;
    region: UDVRegion;
    nucleo_local?: string;
    state?: string;
    stateName?: string;
    city?: string;
    outsideBrazil?: boolean;
    outsideBrazilLocation?: string;
    languagePreference?: "pt-BR" | "en-US";
    interests: UserInterest[];
    badges: string[];
    storesCount?: number;
    profileComplete: boolean;
    authProvider?: "email" | "google" | string;
    fcmTokens?: string[];
    notificationPreferences?: NotificationPreferences;
    createdAt: Date;
    updatedAt: Date;
}
