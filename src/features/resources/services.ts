import { Resource } from "@/types/resource";

/**
 * Mock resources data.
 * In a real implementation, this would be fetched from Firestore.
 */
const MOCK_RESOURCES: Resource[] = [
    {
        id: "1",
        title: "Modelo de Plano de Negócios",
        description: "Estrutura completa para você planejar seu novo empreendimento.",
        category: "Gestão",
        type: "DOC",
    },
    {
        id: "2",
        title: "Planilha de Fluxo de Caixa",
        description: "Controle as entradas e saídas do seu negócio com facilidade.",
        category: "Finanças",
        type: "XLS",
    },
    {
        id: "3",
        title: "Guia de Marketing para Instagram",
        description: "Dicas práticas para crescer seu perfil e vender mais.",
        category: "Marketing",
        type: "PDF",
    },
    {
        id: "4",
        title: "Modelo de Contrato de Prestação de Serviços",
        description: "Segurança jurídica para suas negociações.",
        category: "Jurídico",
        type: "DOC",
    },
    {
        id: "5",
        title: "Checklist de Abertura de Empresa",
        description: "Passo a passo para formalizar o seu negócio.",
        category: "Gestão",
        type: "PDF",
    },
    {
        id: "6",
        title: "Script de Vendas por WhatsApp",
        description: "Modelos de mensagens para converter clientes.",
        category: "Vendas",
        type: "PDF",
    },
];

/**
 * Fetch all resources.
 * This is a mock implementation that returns static data.
 * In production, this would query Firestore.
 */
export const listResources = async (): Promise<Resource[]> => {
    // Simulate async operation
    return Promise.resolve(MOCK_RESOURCES);
};

/**
 * Get a specific resource by ID.
 */
export const getResource = async (resourceId: string): Promise<Resource | null> => {
    const resource = MOCK_RESOURCES.find((r) => r.id === resourceId);
    return Promise.resolve(resource || null);
};

/**
 * Filter resources by category and/or search term.
 */
export const filterResources = async (
    category?: string,
    searchTerm?: string
): Promise<Resource[]> => {
    let filtered = MOCK_RESOURCES;

    if (category) {
        filtered = filtered.filter((r) => r.category === category);
    }

    if (searchTerm) {
        const term = searchTerm.toLowerCase();
        filtered = filtered.filter(
            (r) =>
                r.title.toLowerCase().includes(term) ||
                r.description.toLowerCase().includes(term)
        );
    }

    return Promise.resolve(filtered);
};
