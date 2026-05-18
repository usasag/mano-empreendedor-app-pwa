import type { OwnerRef } from "./user";

export type CourseStatus =
    | "pending_registration"
    | "draft"
    | "pending_review"
    | "approved"
    | "revision"
    | "rejected";

export type CourseLevel = "Iniciante" | "Intermediário" | "Avançado";

export interface Lesson {
    id: string;
    title: string;
    description: string;
    videoUrl?: string;
    duration: number;
    order: number;
    materials?: (CourseMaterial | string)[];
    rating_avg: number;
    rating_count: number;
}

export type CourseSalesMode = "free_auto" | "whatsapp_manual";

export type EnrollmentStatus = "approved" | "pending_payment" | "rejected";

export interface CourseModule {
    id: string;
    title: string;
    description: string;
    order: number;
    lessons: Lesson[];
}

export interface Course {
    id: string;
    instructorId: string;
    owner: OwnerRef;
    title: string;
    description: string;
    coverImage?: string;
    modules: CourseModule[];
    status: CourseStatus;
    level: CourseLevel;
    isFree?: boolean;
    price?: number;
    modality?: "online" | "presencial";
    meetingUrl?: string;
    address?: string;
    salesMode?: CourseSalesMode;
    providerWhatsApp?: string;
    tags: string[];
    categories?: string[];
    enrollmentCount: number;
    /** Denormalized total lessons (modules) for security rules and progress. */
    lessonCount?: number;
    rating_avg: number;
    rating_count: number;
    // 2-stage approval fields
    goal?: string;
    adminComment?: string;
    createdAt: Date;
    updatedAt: Date;
}

export interface Enrollment {
    id: string;
    userId: string;
    courseId: string;
    progress: number; // 0-100
    status: EnrollmentStatus;
    /** Snapshot of course lesson count at enrollment time. */
    lessonCount?: number;
    completed_lessons: string[];
    requestedAt?: Date;
    approvedAt?: Date;
    rejectedAt?: Date;
    paymentContactPhone?: string;
    enrolledAt: Date;
    lastAccessedAt: Date;
}

export interface CourseMaterial {
    id: string;
    title: string;
    type: "markdown" | "external_link";
    markdown?: string;
    url?: string;
    description?: string;
}

export interface QuizQuestion {
    id: string;
    question: string;
    options: string[];
    correctIndex: number;
}

export interface Quiz {
    id: string;
    moduleId: string;
    title: string;
    questions: QuizQuestion[];
    passingScore: number;
}
