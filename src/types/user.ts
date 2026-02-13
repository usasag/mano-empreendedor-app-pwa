export type UserRole = "member" | "vendor" | "instructor" | "moderator" | "admin";

export type BrazilRegion = "Norte" | "Nordeste" | "Centro-Oeste" | "Sudeste" | "Sul";

export interface UserProfile {
    uid: string;
    email: string;
    displayName: string;
    photoURL?: string;
    role: UserRole;
    region: BrazilRegion;
    nucleo_local: string;
    badges: string[];
    createdAt: Date;
    updatedAt: Date;
}
