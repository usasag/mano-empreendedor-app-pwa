import { Event } from "@/types/event";

// Mock data - in production, this would fetch from Firestore
const MOCK_EVENTS: Event[] = [
    {
        id: "1",
        title: "Workshop de Gestão Financeira",
        description: "Aprenda a organizar as finanças do seu negócio e planejar o crescimento.",
        date: "2024-05-15",
        time: "14:00",
        region: "1ª Região",
        location: "São Paulo, SP",
        category: "Workshop",
    },
    {
        id: "2",
        title: "Feira de Artesanato Regional",
        description: "Exponha seus produtos e conheça outros artesãos da região.",
        date: "2024-06-10",
        time: "09:00",
        region: "5ª Região",
        location: "Recife, PE",
        category: "Feira",
    },
    {
        id: "3",
        title: "Networking para Empreendedores",
        description: "Encontro para trocar experiências e fazer parcerias.",
        date: "2024-05-20",
        time: "19:00",
        region: "3ª Região",
        location: "Curitiba, PR",
        category: "Networking",
    },
    {
        id: "4",
        title: "Palestra: Marketing Digital",
        description: "Estratégias para vender mais nas redes sociais.",
        date: "2024-05-25",
        time: "15:00",
        region: "8ª Região",
        location: "Brasília, DF",
        category: "Palestra",
    },
    {
        id: "5",
        title: "Curso Presencial de Costura",
        description: "Técnicas avançadas de corte e costura para iniciantes.",
        date: "2024-06-05",
        time: "08:00",
        region: "10ª Região",
        location: "Manaus, AM",
        category: "Curso Presencial",
    },
];

/**
 * Fetch all events
 * In production, this would query Firestore with filters
 */
export const listEvents = async (): Promise<Event[]> => {
    // Simulate async operation
    await new Promise((resolve) => setTimeout(resolve, 100));
    return MOCK_EVENTS;
};

/**
 * Get a single event by ID
 */
export const getEvent = async (eventId: string): Promise<Event | null> => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return MOCK_EVENTS.find((event) => event.id === eventId) || null;
};

/**
 * Register user for an event
 * In production, this would create a registration record in Firestore
 */
export const registerForEvent = async (
    userId: string,
    eventId: string
): Promise<void> => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    // Mock implementation - would create registration in Firestore
    console.log(`User ${userId} registered for event ${eventId}`);
};
