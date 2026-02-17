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
 * Fetch all resources
 * In production, this would query Firestore with filters
 */
export const listResources = async (): Promise<Resource[]> => {
    // Simulate async operation
    await new Promise((resolve) => setTimeout(resolve, 100));
    return MOCK_RESOURCES;
};

/**
 * Get a single resource by ID
 */
export const getResource = async (resourceId: string): Promise<Resource | null> => {
    await new Promise((resolve) => setTimeout(resolve, 50));
    return MOCK_RESOURCES.find((resource) => resource.id === resourceId) || null;
};

/**
 * Download a resource
 * In production, this would generate a signed URL or trigger a download
 */
export const downloadResource = async (resourceId: string): Promise<string> => {
    await new Promise((resolve) => setTimeout(resolve, 100));
    // Mock implementation - would return download URL
    return `https://example.com/resources/${resourceId}`;
};
