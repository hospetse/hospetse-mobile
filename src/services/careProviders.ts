import { backendApi } from './api';
import { cityName } from './hosts';

// Os dois tipos de cuidador que a busca de cuidadores aceita (#564). Hotel fica no /hosts/search
export type CareProviderType = 'pet_sitter' | 'pet_walker';

// Um item do GET /api/v1/providers/search: uma oferta (serviço) de um Pet Sitter ou Pet Walker.
// A busca não manda foto nem nota: elas só existem no detalhe (/providers/{id})
export type CareProviderSummary = {
  providerId: string;
  serviceId: string;
  providerType: CareProviderType;
  name: string;
  // Preço da visita (Pet Sitter) ou do passeio (Pet Walker), em reais
  price: number;
  serviceCity: string;
  // Lista vazia = atende a cidade toda
  serviceNeighborhoods: string[];
  // Só Pet Walker; null quando o cuidador não informou
  durationWalkMinutes: number | null;
};

export type CareProviderSearchResult = {
  items: CareProviderSummary[];
  total: number;
};

// Filtros usados pelo app. A API exige o tipo e a cidade; o resto é opcional
export type CareProviderSearch = {
  providerType: CareProviderType;
  city: string;
  neighborhood?: string;
  petId?: string | null;
  maxPrice?: number | null;
};

// O máximo que a API aceita por página
const PAGE_SIZE = 50;

// Parâmetros do GET /api/v1/providers/search, sem os campos vazios.
// A API recusa campo vazio com 400, por isso só vai o que tem valor
export function toCareSearchQuery(search: CareProviderSearch): Record<string, string | number> {
  const query: Record<string, string | number> = {
    providerType: search.providerType,
    city: cityName(search.city),
    page: 1,
    pageSize: PAGE_SIZE,
  };
  const neighborhood = search.neighborhood?.trim();
  if (neighborhood) {
    query.neighborhood = neighborhood;
  }
  if (search.petId) {
    query.petId = search.petId;
  }
  if (search.maxPrice !== undefined && search.maxPrice !== null) {
    query.maxPrice = search.maxPrice;
  }
  return query;
}

// Busca de Pet Sitters ou Pet Walkers no back-end, do mais barato para o mais caro
export async function searchCareProviders(
  search: CareProviderSearch,
): Promise<CareProviderSearchResult> {
  const { data } = await backendApi.get<CareProviderSearchResult & { page: number; pageSize: number }>(
    '/api/v1/providers/search',
    { params: toCareSearchQuery(search) },
  );
  if (!Array.isArray(data.items) || typeof data.total !== 'number') {
    throw new Error('Resposta de busca de cuidadores inválida');
  }
  return { items: data.items, total: data.total };
}
