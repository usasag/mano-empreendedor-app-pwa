import { UDVRegion } from "./user";

export interface Event {
    id: string;
    title: string;
    description: string;
    date: string; // ISO date string
    time: string; // HH:MM format
    region: UDVRegion;
    location: string; // City, State
    category: string;
    createdAt?: unknown; // ISO timestamp string (Mongo)
    updatedAt?: unknown; // ISO timestamp string (Mongo)
}

export type EventCategory = "Workshop" | "Networking" | "Palestra" | "Feira" | "Curso Presencial";
