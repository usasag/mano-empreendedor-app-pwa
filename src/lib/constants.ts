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

export const RESOURCES = [
    {
        title: "Guia do MEI 2024",
        description: "Tudo o que você precisa saber para se formalizar como Microempreendedor Individual.",
        type: "PDF",
        category: "Empreendedorismo",
        url: "#",
    },
    {
        title: "Planilha de Fluxo de Caixa",
        description: "Controle suas entradas e saídas com esta planilha simples e eficiente.",
        type: "Excel",
        category: "Finanças",
        url: "#",
    },
    {
        title: "Marketing Digital para Iniciantes",
        description: "Aprenda os conceitos básicos para divulgar seu negócio nas redes sociais.",
        type: "E-book",
        category: "Marketing",
        url: "#",
    },
    {
        title: "Modelo de Plano de Negócios",
        description: "Estruture sua ideia de negócio com este modelo completo.",
        type: "PDF",
        category: "Gestão",
        url: "#",
    },
];

export const EVENTS = [
    {
        title: "Feira do Empreendedor 2024",
        date: "15/06/2024",
        location: "São Paulo, SP",
        region: "Sudeste",
        description: "O maior evento de empreendedorismo do país, com palestras e workshops.",
    },
    {
        title: "Encontro Regional de Artesãos",
        date: "22/07/2024",
        location: "Recife, PE",
        region: "Nordeste",
        description: "Networking e exposição de produtos artesanais da região.",
    },
    {
        title: "Workshop de Gestão Financeira",
        date: "10/08/2024",
        location: "Online",
        region: "Nacional",
        description: "Aprenda a gerir as finanças do seu negócio de forma eficiente.",
    },
    {
        title: "Semana da Inovação",
        date: "05/09/2024",
        location: "Florianópolis, SC",
        region: "Sul",
        description: "Descubra as tendências de tecnologia e inovação para pequenos negócios.",
    },
];

export const BADGES = [
    {
        id: "first-sale",
        label: "Primeira Venda",
        description: "Parabéns pela sua primeira venda!",
        iconName: "LuStore",
        color: "#10B981", // green-500
    },
    {
        id: "course-finisher",
        label: "Estudioso",
        description: "Completou seu primeiro curso.",
        iconName: "LuBookOpen",
        color: "#3B82F6", // blue-500
    },
    {
        id: "community-star",
        label: "Estrela da Comunidade",
        description: "Participou de 5 eventos.",
        iconName: "LuStar",
        color: "#F59E0B", // amber-500
    },
    {
        id: "early-adopter",
        label: "Pioneiro",
        description: "Membro desde o início da plataforma.",
        iconName: "LuRocket",
        color: "#8B5CF6", // purple-500
    },
];
