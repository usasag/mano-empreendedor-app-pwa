import { BrazilRegion } from "@/types";

export const REGIONS: BrazilRegion[] = [
    "Norte",
    "Nordeste",
    "Centro-Oeste",
    "Sudeste",
    "Sul",
];

export const REGION_DETAILS: Record<BrazilRegion, { label: string; emoji: string }> = {
    "Norte": { label: "Norte", emoji: "🌿" },
    "Nordeste": { label: "Nordeste", emoji: "☀️" },
    "Centro-Oeste": { label: "Centro-Oeste", emoji: "🌾" },
    "Sudeste": { label: "Sudeste", emoji: "🏙️" },
    "Sul": { label: "Sul", emoji: "🌲" },
};

export const CATEGORIES = [
    "Alimentos",
    "Artesanato",
    "Vestuário",
    "Serviços",
    "Saúde",
    "Educação",
    "Tecnologia",
];

export const COURSE_CATEGORIES = [
    "Empreendedorismo",
    "Marketing",
    "Finanças",
    "Gestão",
    "Tecnologia",
    "Artesanato",
    "Culinária",
    "Saúde e Bem-estar",
    "Desenvolvimento Pessoal",
    "Comunicação",
];

export const EVENT_CATEGORIES = [
    "Workshop",
    "Networking",
    "Palestra",
    "Feira",
    "Curso Presencial",
];

export const RESOURCE_CATEGORIES = [
    "Gestão",
    "Marketing",
    "Finanças",
    "Jurídico",
    "Vendas",
];
