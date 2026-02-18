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
