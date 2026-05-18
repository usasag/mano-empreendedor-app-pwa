import { UDVRegion } from "./user";
import type { Timestamp } from "firebase/firestore";

export interface Event {
    id: string;
    title: string;
    description: string;
    date: string; // ISO date string
    time: string; // HH:MM format
    region: UDVRegion;
    location: string; // City, State
    category: string;
    createdAt?: Timestamp; // Firestore Timestamp
    updatedAt?: Timestamp; // Firestore Timestamp
}

export type EventCategory = "Workshop" | "Networking" | "Palestra" | "Feira" | "Curso Presencial";
