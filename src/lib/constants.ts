import { UDVRegion, UserInterest } from "@/types";

export const CDU_ADMIN_UID = "5zDo2RxiAXOItfHSwuAfB5KgBbD2";
export const CDU_ADMIN_EMAIL = "ti.profamilia@casadauniao.org.br";

export function isCasaDaUniaoUser(uid?: string | null, email?: string | null): boolean {
    if (uid && uid === CDU_ADMIN_UID) return true;
    if (email && email.toLowerCase() === CDU_ADMIN_EMAIL) return true;
    return false;
}

export const CDU_COURSE_CATEGORIES = [
    "Empregabilidade e Profissionalização",
    "Empreendedorismo e Inovação",
];

export const REGIONS: UDVRegion[] = [
    "Global",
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
    "19ª Região"
];

export const USER_REGION_OPTIONS: UDVRegion[] = REGIONS.filter((region) => region !== "Global");

export const OUTSIDE_BRAZIL_REGIONS: UDVRegion[] = ["18ª Região", "19ª Região"];

export function isOutsideBrazilRegion(region: UDVRegion | ""): boolean {
    if (!region) return false;
    return OUTSIDE_BRAZIL_REGIONS.includes(region as UDVRegion);
}

/**
 * Núcleos organizados por região.
 * TODO: Preencher os núcleos de cada região conforme informação disponível.
 */
export const NUCLEOS_POR_REGIAO: Record<UDVRegion, string[]> = {
    "Global": [
        "Casa da União"
    ],
    "1ª Região": [
        "Núcleo Estrela do Norte",
    ],
    "2ª Região": [
        "Núcleo Águas Claras",
        "Núcleo Tiuaco",
    ],
    "3ª Região": [
        "Núcleo Rainha das Águas",
        "Núcleo Mestre Mário Piacentini",
        "Núcleo Lupunamanta",
    ],
    "4ª Região": [
        "Núcleo Sultão das Matas",
        "Núcleo Caminho Real",
        "Núcleo Vento Divino",
        "Núcleo Coração de Maria"
    ],
    "5ª Região": [
        "Núcleo Fonte de Santana",
        "Núcleo Janaína",
    ],
    "6ª Região": [
        "Núcleo Mestre Rubens",
    ],
    "7ª Região": [
        "Núcleo Estrela de Belém",
    ],
    "8ª Região": [
        "Núcleo Rei Inca",
    ],
    "9ª Região": [
        "Núcleo Jardim das Flores"
    ],
    "10ª Região": [
        "Núcleo Flor de Maria",
        "Núcleo Natal",
        "Núcleo Princesa Mariana",
    ],
    "11ª Região": [
        "Núcleo Estrela Brilhante",
        "Núcleo Fortaleza",
        "Núcleo Fortaleza do Mestre",
        "Núcleo Linha de Tucunacá",
        "Núcleo Flor Divina",
        "Núcleo Santa Fé do Cariri",
        "Núcleo Mestre Sidom",
        "Núcleo Crato",
        "Núcleo Jardim Florando"
    ],
    "12ª Região": [
        "Núcleo Flor Encantadora",
        "Núcleo Menino Rei",
        "Núcleo Bom Jesus do Amparo",
    ],
    "13ª Região": [
        "Núcleo Mestre Elias"
    ],
    "14ª Região": [
        "Núcleo Jardim Florido",
        "Núcleo Castelo de Marfim"
    ],
    "15ª Região": [],
    "16ª Região": [],
    "17ª Região": [
        "Núcleo João Brandinho",
    ],
    "18ª Região": [
        "Núcleo Luz Boa",
        "DAV South Florida"
    ],
    "19ª Região": [],
    "Outros": []
};

/** Lista plana de todos os núcleos (backward compat) */
export const NUCLEOS = Object.values(NUCLEOS_POR_REGIAO).flat();

/** Retorna os núcleos filtrados pela região selecionada */
export function getNucleosByRegion(region: UDVRegion | ""): string[] {
    if (!region) return [];
    return NUCLEOS_POR_REGIAO[region as UDVRegion] ?? [];
}

export function getUserSelectableNucleosByRegion(region: UDVRegion | ""): string[] {
    return getNucleosByRegion(region).filter(
        (nucleo) => nucleo !== "Casa da União" && nucleo !== "Casa da Uniao"
    );
}

export const USER_SELECTABLE_REGIONS_SET = new Set<UDVRegion>(USER_REGION_OPTIONS);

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
