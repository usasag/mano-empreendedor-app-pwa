import { BrazilRegion } from "./user";

export interface Event {
    id: string;
    title: string;
    description: string;
    date: string; // ISO date string
    time: string; // HH:MM format
    region: BrazilRegion;
    location: string; // City, State
    category: string;
    createdAt?: any; // Firestore Timestamp
    updatedAt?: any; // Firestore Timestamp
}

export type EventCategory = "Workshop" | "Networking" | "Palestra" | "Feira" | "Curso Presencial";
