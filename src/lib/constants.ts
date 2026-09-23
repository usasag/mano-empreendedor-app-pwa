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
    // Primeira: quem é da Sede Geral não precisa percorrer 19 regiões
    // numeradas para se achar.
    "Sede Geral",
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
 */
export const NUCLEOS_POR_REGIAO: Record<UDVRegion, string[]> = {
    "Global": [
        "Casa da União"
    ],
    "1ª Região": [
        "Núcleo Caminho do Mestre",
        "Núcleo Erunaiá",
        "Núcleo Estrela do Norte",
        "Núcleo Mestre Bartolomeu",
        "Núcleo Mestre Gabriel",
        "Núcleo Mestre Iagora",
        "Núcleo Mestre Pequenina",
        "Núcleo Mestre Pernambuco",
        "Núcleo Palmeiral",
        "Núcleo São Miguel",
        "Núcleo Templo de Salomão",
        "Núcleo União das Barquinhas",
    ],
    "2ª Região": [
        "Núcleo Águas Claras",
        "Núcleo Amor Vivíssimo",
        "Núcleo Caupuri",
        "Núcleo Flor do Norte",
        "Núcleo Jardim do Chacronal",
        "Núcleo Jardim do Norte",
        "Núcleo Luz do Norte",
        "Núcleo Menino Deus",
        "Núcleo Mestre Angílio",
        "Núcleo Mestre Vicente Marques",
        "Núcleo Novo Airão",
        "Núcleo Princesa Sama",
        "Núcleo Rosário de Luz",
        "Núcleo Tiuaco",
    ],
    "3ª Região": [
        "DAV Taubaté",
        "Núcleo Alto das Cordilheiras",
        "Núcleo Castanheira",
        "Núcleo Divino Manto",
        "Núcleo Estrela Bonita",
        "Núcleo Estrela Encantadora",
        "Núcleo Grande Ventura",
        "Núcleo Lupunamanta",
        "Núcleo Menino Galante",
        "Núcleo Mestre Mário Piacentini",
        "Núcleo Princesa Encantada",
        "Núcleo Rainha das Águas",
        "Núcleo Rei Davi",
        "Núcleo Rei Divino",
        "Núcleo Samaúma",
        "Núcleo São João Batista",
    ],
    "4ª Região": [
        "Núcleo Amor Divino",
        "Núcleo Apuí",
        "Núcleo Caminho Real",
        "Núcleo Coração de Maria",
        "Núcleo Divino São João",
        "Núcleo Encanto das Águas",
        "Núcleo Estrela da Manhã",
        "Núcleo Mestre Antônio Gabriel",
        "Núcleo Pedra Mar",
        "Núcleo Porto Seguro",
        "Núcleo Reis Magos",
        "Núcleo Rosa das Campinas",
        "Núcleo Salvador",
        "Núcleo Santana dos Olhos D'Água",
        "Núcleo Serenita",
        "Núcleo Sultão das Matas",
        "Núcleo Vento Divino",
        "Núcleo Vitória",
    ],
    "5ª Região": [
        "DAV Cariacica",
        "Núcleo Agulha de Marear",
        "Núcleo Camalango",
        "Núcleo Divino Espírito Santo",
        "Núcleo Fonte de Santana",
        "Núcleo Janaína",
        "Núcleo Lumiar",
        "Núcleo Luz Dourada",
        "Núcleo Príncipe Ancarilho",
        "Núcleo Pupuramanta",
    ],
    "6ª Região": [
        "Núcleo Alto Paraíso",
        "Núcleo Campo Novo",
        "Núcleo Luz do Caminho",
        "Núcleo Mestre Hilton",
        "Núcleo Mestre Janico",
        "Núcleo Mestre Nesclar",
        "Núcleo Mestre Ramos",
        "Núcleo Mestre Rubens",
    ],
    "7ª Região": [
        "DAV Vista Alegre do Abunã",
        "Núcleo Belo Jardim",
        "Núcleo Belo Reinado",
        "Núcleo Coração do Mestre",
        "Núcleo Encanto da Rosa",
        "Núcleo Estrela de Belém",
        "Núcleo Estrela Divina",
        "Núcleo Jardim Real",
        "Núcleo João Lango Moura",
        "Núcleo Mestre Pojó",
        "Núcleo Porto Rico",
    ],
    "8ª Região": [
        "DAV Uberaba",
        "Núcleo Araguaína",
        "Núcleo Bem-Te-Vi",
        "Núcleo Caminho Firme",
        "Núcleo Canário Verde",
        "Núcleo Convite aos Encantos",
        "Núcleo Divino Mestre",
        "Núcleo Encantos da Natureza",
        "Núcleo Estrela Matutina",
        "Núcleo Fonte das Águas",
        "Núcleo Gaspar",
        "Núcleo Grande Reinado",
        "Núcleo Luz do Oriente",
        "Núcleo Mestre Manoel Nogueira",
        "Núcleo Príncipe Teceu",
        "Núcleo Rainha da Luz",
        "Núcleo Realeza Divina",
        "Núcleo Rei Hoasqueiro",
        "Núcleo Rei Inca",
        "Núcleo Sabiá",
    ],
    "9ª Região": [
        "DAV Erechim",
        "DAV Imbaú",
        "DAV Massaranduba",
        "DAV Pelotas",
        "DAV Ponta Grossa",
        "Núcleo Água Boa",
        "Núcleo Aliança",
        "Núcleo Arco-Íris",
        "Núcleo Bom Jardineiro",
        "Núcleo Cores Divinas",
        "Núcleo Coroa Divina",
        "Núcleo Estrela D'Alva",
        "Núcleo Estrela de Maria",
        "Núcleo Jardim das Cordilheiras",
        "Núcleo Jardim das Flores",
        "Núcleo Luz Abençoada",
        "Núcleo Mãe Santíssima",
        "Núcleo Manto de Luz",
        "Núcleo Mestre José Carvalho",
        "Núcleo Monte Alegre",
        "Núcleo Porto Alegre",
        "Núcleo São Cosmo e São Damião",
    ],
    "10ª Região": [
        "Núcleo Cajueiro",
        "Núcleo Campina Grande",
        "Núcleo Conselheiro Salomão Gabriel",
        "Núcleo Flor de Maria",
        "Núcleo Flor Pequenina",
        "Núcleo Imburana de Cheiro",
        "Núcleo Mãe Gloriosa",
        "Núcleo Mestre Ernesto",
        "Núcleo Mouraiá",
        "Núcleo Natal",
        "Núcleo Pau Darco",
        "Núcleo Princesa Mariana",
        "Núcleo São José",
    ],
    "11ª Região": [
        "DAV Parnaíba",
        "Núcleo Amor Filial",
        "Núcleo Bendito Filho",
        "Núcleo Cajueiro Pequenino",
        "Núcleo Estrela Brilhante",
        "Núcleo Flor Divina",
        "Núcleo Fortaleza",
        "Núcleo Fortaleza do Mestre",
        "Núcleo Jardim Florando",
        "Núcleo Linha de Tucunacá",
        "Núcleo Mestre Adamir",
        "Núcleo Mestre Raimundo Nonato da Silva",
        "Núcleo Mestre Sidom",
        "Núcleo Portal Imensidão da Luz",
        "Núcleo Santa Fé do Cariri",
        "Núcleo Sereno do Mar",
        "Núcleo Tucunacá",
    ],
    "12ª Região": [
        "DAV Ingaí",
        "Núcleo Bom Jesus do Amparo",
        "Núcleo Divinópolis",
        "Núcleo Estrela Dourada",
        "Núcleo Flor de Mariri",
        "Núcleo Flor de Santana",
        "Núcleo Flor Encantadora",
        "Núcleo Jardim do Mestre",
        "Núcleo Lagoa da Prata",
        "Núcleo Luz Divina",
        "Núcleo Menino Rei",
        "Núcleo Mestre Euclides",
        "Núcleo Recanto das Flores",
        "Núcleo Rei Rabino",
        "Núcleo Rei Salomão",
        "Núcleo Rosa Divina",
        "Núcleo Santana do Paraíso",
        "Núcleo São João",
    ],
    "13ª Região": [
        "DAV Cáceres",
        "DAV Tangará da Serra",
        "Núcleo Arvoredo",
        "Núcleo Breuzim",
        "Núcleo Florestal",
        "Núcleo Fonte Divina",
        "Núcleo Luz de Maria",
        "Núcleo Luz Sublime",
        "Núcleo Maria Santíssima",
        "Núcleo Mestre Elias",
        "Núcleo Mestre Luziário",
        "Núcleo Mestre Napoleão",
        "Núcleo Primavera",
        "Núcleo Sagrada Família",
        "Núcleo Santa Luzia",
        "Núcleo São Joaquim",
        "Núcleo Senhora Santana",
        "Núcleo Solhinha",
    ],
    "14ª Região": [
        "DAV Marabá",
        "Núcleo Augusto Cangulê",
        "Núcleo Caminho da Luz",
        "Núcleo Castelo de Marfim",
        "Núcleo Jardim Florido",
        "Núcleo Príncipe Ram",
        "Núcleo Rei Canaã",
    ],
    "15ª Região": [
        "Núcleo Alta Floresta",
        "Núcleo Estrela Guia",
        "Núcleo Estrela Oriental",
        "Núcleo Mestre Bacurau",
        "Núcleo Mestre Cícero",
        "Núcleo Mestre José Rodrigues Sobrinho",
        "Núcleo Mestre Manoel Bento",
        "Núcleo Sereno de Luz",
    ],
    "16ª Região": [
        "Núcleo Boa Vista",
        "Núcleo Estrela do Oriente",
        "Núcleo Mestre Constantino",
        "Núcleo Romper da Aurora",
        "Núcleo Santa Rosa",
    ],
    "17ª Região": [
        "DAV Cusco",
        "Núcleo Água da Vida",
        "Núcleo Cruzeiro do Sul",
        "Núcleo Jardim da Realeza",
        "Núcleo João Brandinho",
        "Núcleo Marechal",
        "Núcleo Mestre Francisco",
        "Núcleo Mestre Maciel",
        "Núcleo Mestre Tito",
        "Núcleo Mulateiro",
        "Núcleo Novo Horizonte",
        "Núcleo Rio Jordão",
        "Núcleo Senhora das Águas",
    ],
    "18ª Região": [
        "DAV Salt Lake City",
        "DAV South Florida",
        "DAV Vancouver",
        "DAV Washington DC",
        "Núcleo Azul do Mar",
        "Núcleo Claridade Divina",
        "Núcleo Grande Esperança",
        "Núcleo Jardim Florescendo",
        "Núcleo Luz da Aurora",
        "Núcleo Luz da Natureza",
        "Núcleo Sagrada União",
        "Núcleo San Francisco",
        "Núcleo San Miguel",
        "Núcleo Santa Fe",
    ],
    "19ª Região": [
        "DAV Holanda",
        "DAV Itália",
        "DAV Reino Unido",
        "Núcleo Inmaculada Concepción",
        "Núcleo Luz Boa",
        "Núcleo Sagrado Poder",
        "Núcleo Valencia",
    ],
    // Sem núcleos de propósito: é o que faz o cadastro deixar de pedir um.
    "Sede Geral": [],
    "Outros": []
};

/** Lista plana de todos os núcleos (backward compat) */
export const NUCLEOS = Object.values(NUCLEOS_POR_REGIAO).flat();

/** Retorna os núcleos filtrados pela região selecionada */
export function getNucleosByRegion(region: UDVRegion | ""): string[] {
    if (!region) return [];
    return NUCLEOS_POR_REGIAO[region as UDVRegion] ?? [];
}

/**
 * Whether this região has núcleos to choose from at all.
 *
 * Derived rather than a list of special cases: a região with no núcleos is a
 * região whose members have none, so the form stops asking. Today that is the
 * Sede Geral; any later administrative formation works the same way without
 * touching the screens.
 */
export function regionHasNucleos(region: UDVRegion | ""): boolean {
    return getUserSelectableNucleosByRegion(region).length > 0;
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
