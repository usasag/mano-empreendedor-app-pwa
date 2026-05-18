export interface IBGEState {
    id: number;
    sigla: string;
    nome: string;
    regiao: {
        id: number;
        sigla: string;
        nome: string;
    };
}

export interface IBGECity {
    id: number;
    nome: string;
    microrregiao: {
        id: number;
        nome: string;
        mesorregiao: {
            id: number;
            nome: string;
            UF: {
                id: number;
                sigla: string;
                nome: string;
            };
        };
    };
}

const IBGE_BASE_URL = "https://servicodados.ibge.gov.br/api/v1/localidades";

export async function fetchStates(): Promise<IBGEState[]> {
    const response = await fetch(`${IBGE_BASE_URL}/estados?orderBy=nome`);
    if (!response.ok) {
        throw new Error(`Failed to fetch states: ${response.status}`);
    }
    return response.json();
}

export async function fetchCitiesByState(stateId: number): Promise<IBGECity[]> {
    const response = await fetch(`${IBGE_BASE_URL}/estados/${stateId}/municipios`);
    if (!response.ok) {
        throw new Error(`Failed to fetch cities: ${response.status}`);
    }
    return response.json();
}

export async function fetchCitiesByStateSigla(sigla: string): Promise<IBGECity[]> {
    const response = await fetch(`${IBGE_BASE_URL}/estados/${sigla}/municipios`);
    if (!response.ok) {
        throw new Error(`Failed to fetch cities: ${response.status}`);
    }
    return response.json();
}
