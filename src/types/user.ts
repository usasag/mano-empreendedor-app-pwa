export type UserRole = "membro" | "vendedor" | "instrutor" | "moderador" | "administrador";

/** @deprecated Use UDVRegion instead */
export type BrazilRegion = UDVRegion;

export type UDVRegion =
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
    | "18ª Região";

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
    nucleo_local: string;
    interests: UserInterest[];
    badges: string[];
    profileComplete: boolean;
    authProvider?: "email" | "google" | string;
    createdAt: Date;
    updatedAt: Date;
}
