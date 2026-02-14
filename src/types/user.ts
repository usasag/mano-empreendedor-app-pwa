export type UserRole = "member" | "vendor" | "instructor" | "moderator" | "admin";

export type BrazilRegion = "Norte" | "Nordeste" | "Centro-Oeste" | "Sudeste" | "Sul";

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
    region: BrazilRegion;
    nucleo_local: string;
    badges: string[];
    profileComplete: boolean;
    authProvider?: "email" | "google" | string;
    createdAt: Date;
    updatedAt: Date;
}
