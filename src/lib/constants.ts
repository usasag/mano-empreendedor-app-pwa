import { UDVRegion, UserInterest } from "@/types";

export const REGIONS: UDVRegion[] = [
    "1ª Região",
    "2ª Região",
    "3ª Região",
    "4ª Região",
    "5ª Região",
    "6ª Região",
    "7ª Região",
    "8ª Região",
    "9ª Região",
    "10ª Região",
    "11ª Região",
    "12ª Região",
    "13ª Região",
    "14ª Região",
    "15ª Região",
    "16ª Região",
    "17ª Região",
    "18ª Região",
];

export const REGION_DETAILS: Record<UDVRegion, { label: string }> = {
    "1ª Região": { label: "1ª Região" },
    "2ª Região": { label: "2ª Região" },
    "3ª Região": { label: "3ª Região" },
    "4ª Região": { label: "4ª Região" },
    "5ª Região": { label: "5ª Região" },
    "6ª Região": { label: "6ª Região" },
    "7ª Região": { label: "7ª Região" },
    "8ª Região": { label: "8ª Região" },
    "9ª Região": { label: "9ª Região" },
    "10ª Região": { label: "10ª Região" },
    "11ª Região": { label: "11ª Região" },
    "12ª Região": { label: "12ª Região" },
    "13ª Região": { label: "13ª Região" },
    "14ª Região": { label: "14ª Região" },
    "15ª Região": { label: "15ª Região" },
    "16ª Região": { label: "16ª Região" },
    "17ª Região": { label: "17ª Região" },
    "18ª Região": { label: "18ª Região" },
};

export const NUCLEOS = [
    "Estrela Brilhante",
    "Fortaleza",
    "Fortaleza do Mestre",
    "Linha de Tucunacá",
    "Flor Divina",
];

export const INTEREST_OPTIONS: { value: UserInterest; label: string }[] = [
    { value: "comprador", label: "Comprador" },
    { value: "vendedor", label: "Vendedor" },
    { value: "instrutor", label: "Instrutor" },
];

export const CATEGORIES = [
    "Agropecuária",
    "Alimentos & Gastronomia",
    "Artesanato",
    "Beleza & Cosméticos",
    "Casa & Decoração",
    "Educação & Capacitação",
    "Espiritualidade & Cultura",
    "Moda & Vestuário",
    "Produtos Orgânicos",
    "Saúde & Bem-Estar",
    "Serviços Gerais",
    "Serviços Profissionais",
    "Tecnologia",
    "Outros",
];

/**
 * Prohibited terms aligned with UDV business rules.
 * Anything related to alcohol, adult content, or items outside community values.
 */
export const PROHIBITED_TERMS = [
    // Alcohol
    "cerveja", "vinho", "cachaça", "destilado", "bebida alcoólica",
    "whisky", "whiskey", "vodka", "rum", "licor", "chopp", "choppe",
    "champagne", "espumante", "aguardente", "tequila", "gin",
    "drink", "coquetel alcoólico", "bar de drinks", "adega",
    // Adult content
    "sex shop", "erótico", "erótica", "sensual", "produto adulto",
    "produto sexual", "lingerie sensual", "fetiche", "consolo", "vibrador", "sexual", "sexo", "pornô", "pornografia",
    // Tobacco / drugs
    "cigarro", "tabaco", "fumo", "narguilé", "vape", "vaporizador",
    "maconha", "cannabis", "thc", "droga",
    // Weapons
    "arma de fogo", "munição", "explosivo",
];

/**
 * Validates text against prohibited terms.
 * Returns an array of matched prohibited terms found in the text.
 * An empty array means the text is clean.
 */
export function validateProhibitedContent(text: string): string[] {
    if (!text) return [];
    const lower = text.toLowerCase();
    return PROHIBITED_TERMS.filter((term) => lower.includes(term));
};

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
