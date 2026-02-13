import { BrazilRegion } from "./user";

export type MentorshipStatus = "pending" | "accepted" | "rejected" | "completed" | "cancelled";

export interface MentorProfile {
    id: string;
    userId: string;
    displayName: string;
    photoURL?: string;
    bio: string;
    expertise: string[];
    yearsOfExperience: number;
    availability: string;
    region: BrazilRegion;
    linkedin?: string;
    isActive: boolean;
    createdAt: unknown;
    updatedAt: unknown;
}

export interface MentorshipRequest {
    id: string;
    mentorId: string;
    menteeId: string;
    mentorName?: string;
    menteeName?: string;
    contactInfo?: string;
    message: string;
    status: MentorshipStatus;
    createdAt: unknown;
    updatedAt: unknown;
}
