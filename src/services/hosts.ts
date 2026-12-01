import axios from 'axios';

import { AmenityFilter, PetSize, ServiceType } from '../constants/search';
import { backendApi } from './api';

// Tipos de prestador que a futura busca de cuidadores devolverá (#564).
export type ProviderType = 'hotel' | 'pet_sitter' | 'pet_walker';

// Detalhes públicos de um Host, no formato do GET /api/v1/hosts/{id} do back-end (#479).
// A API só manda cidade e bairro: rua, número e CEP nunca aparecem (LGPD).
export type HostDetails = {
  id: string;
  // users.id do Host, alvo da denúncia (#417). [provisório] O GET /api/v1/hosts/{id} ainda não devolve: pedir na #582
  userId?: string;
  // Opcional até a API atual de Hosts ser substituída pela API de cuidadores (#564).
  providerType?: ProviderType;
  name: string;
  description: string | null;
  pictureUrl: string | null;
  location: {
    city: string | null;
    neighborhood: string | null;
  };
  photos: string[];
  accepts: {
    species: string[];
    sizes: string[];
    breeds: string[];
  };
  // Do mais barato para o mais caro
  services: { id: string; name: string; price: number }[];
  reputation: {
    rating: number | null;
    reviewCount: number;
  };
  // Só Pet Sitter e Pet Walker: dados que o detalhe de cuidadores manda e o de hotel não
  care?: CareDetails;
};

// Parte do GET /api/v1/providers/{id} (#583) que não existe no hotel
export type CareDetails = {
  // Lista vazia = atende a cidade toda
  neighborhoods: string[];
  administersMedication: boolean;
  // Só Pet Walker; null quando o cuidador não informou
  durationWalkMinutes: number | null;
};

// Resposta do GET /api/v1/providers/{id}
type CareProviderDetails = {
  id: string;
  providerType: 'pet_sitter' | 'pet_walker';
  name: string;
  pictureUrl: string | null;
  serviceCity: string;
  serviceNeighborhoods: string[];
  serviceId: string | null;
  price: number | null;
  administersMedication: boolean;
  durationWalk: number | null;
};

export type AmenityIcon = 'park' | 'photo_camera' | 'air' | 'waves';

export type RoutinePeriod = 'morning' | 'afternoon' | 'night';

// Uma etapa do dia no modal de rotina (#519)
export type RoutineStep = {
  period: RoutinePeriod;
  time: string;
  title: string;
  description: string;
};

// Seções do protótipo que a API ainda NÃO tem. Ficam separadas para mostrar o que é provisório
export type HostExtras = {
  amenities: { icon: AmenityIcon; label: string }[];
  requirements: string[];
  // Resumo mostrado no detalhe
  routine: string[];
  // Etapas completas, mostradas no modal de rotina
  routineSteps: RoutineStep[];
};

export type HostPage = {
  host: HostDetails;
  extras: HostExtras;
};

// Um item do GET /api/v1/hosts/search (#476): uma oferta (serviço) de um Host
export type HostSummary = {
  hostId: string;
  serviceId: string;
  name: string;
  serviceName: string;
  dailyPrice: number;
  pictureUrl: string | null;
  location: { city: string | null; neighborhood: string | null };
  reputation: { rating: number | null; reviewCount: number };
};

export type HostSearchResult = {
  items: HostSummary[];
  total: number;
};

// Filtros que a tela de resultados tem. Os que a API ainda não aceita ficam sem efeito
export type HostSearch = {
  city: string;
  checkIn: string | null;
  checkOut: string | null;
  petId: string | null;
  // Sem efeito até o back-end filtrar por serviço (hoje todo Host é hotel)
  services: ServiceType[];
  // A API aceita um porte só: vai para a busca quando houver exatamente um marcado
  sizes: PetSize[];
  maxPrice: number | null;
  // Sem efeito até o back-end ter esse filtro
  amenities: AmenityFilter[];
};

// A API responde 404 para Host inexistente ou que não pode aparecer
export class HostNotFoundError extends Error {
  constructor() {
    super('NOT_FOUND');
  }
}

// Mais resultados do que isso pede paginação na tela, que ainda não existe
const PAGE_SIZE = 50;

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// "Maringá, PR" vira "Maringá": a API compara a cidade inteira, sem o estado
export function cityName(city: string): string {
  return city.split(',')[0].trim();
}

// Parâmetros do GET /api/v1/hosts/search, só com o que a API aceita e sem os campos vazios
export function toSearchQuery(search: HostSearch): Record<string, string | number> {
  const query: Record<string, string | number> = { page: 1, pageSize: PAGE_SIZE };
  const city = cityName(search.city);
  if (city) {
    query.city = city;
  }
  // A API exige as duas datas juntas
  if (search.checkIn && search.checkOut) {
    query.startDate = search.checkIn;
    query.endDate = search.checkOut;
  }
  if (search.maxPrice !== null) {
    query.maxPrice = search.maxPrice;
  }
  // Com pet, porte e raça vêm dele; os pets de exemplo não têm id real e ficam de fora
  if (search.petId && UUID.test(search.petId)) {
    query.petId = search.petId;
  } else if (search.sizes.length === 1) {
    query.size = search.sizes[0];
  }
  return query;
}

// Busca de Hosts no back-end (#476), do mais barato para o mais caro
export async function searchHosts(search: HostSearch): Promise<HostSearchResult> {
  const { data } = await backendApi.get<HostSearchResult & { page: number; pageSize: number }>(
    '/api/v1/hosts/search',
    { params: toSearchQuery(search) },
  );
  if (!Array.isArray(data.items) || typeof data.total !== 'number') {
    throw new Error('Resposta de busca inválida');
  }
  return { items: data.items, total: data.total };
}

// PROVISÓRIO: comodidades, requisitos e rotina não existem na API. Pedir ao back-end
const SAMPLE_EXTRAS: HostExtras = {
  amenities: [
    { icon: 'park', label: 'Ar livre' },
    { icon: 'photo_camera', label: 'Monitoramento' },
    { icon: 'air', label: 'Climatização' },
    { icon: 'waves', label: 'Piscina' },
  ],
  requirements: [
    'Carteira de vacinação atualizada',
    'Controle de pulgas e carrapatos',
    'Pets sociáveis para áreas coletivas',
  ],
  routine: ['Atividades diversas', 'Alimentação', 'Descanso', 'Recreação', 'Passeio no fim da tarde'],
  routineSteps: [
    {
      period: 'morning',
      time: '08:00',
      title: 'Café da manhã e passeio',
      description: 'Ração no mesmo horário de casa, água fresca e uma caminhada leve.',
    },
    {
      period: 'afternoon',
      time: '14:00',
      title: 'Recreação e descanso',
      description: 'Brincadeiras supervisionadas na área verde e soneca num lugar fresco.',
    },
    {
      period: 'night',
      time: '20:00',
      title: 'Jantar e hora de dormir',
      description: 'Última refeição, carinho e cama no espaço climatizado.',
    },
  ],
};

// Cuidador não tem comodidades, requisitos nem rotina de exemplo: as seções somem na tela
const NO_EXTRAS: HostExtras = { amenities: [], requirements: [], routine: [], routineSteps: [] };

function isNotFound(error: unknown): boolean {
  return axios.isAxiosError(error) && error.response?.status === 404;
}

// Coloca o detalhe do cuidador no mesmo formato do Host, para as telas usarem um tipo só.
// A API de cuidadores não manda galeria, descrição, espécies aceitas nem avaliações
export function careToHostDetails(care: CareProviderDetails): HostDetails {
  const serviceName = care.providerType === 'pet_walker' ? 'Passeio' : 'Visita';
  return {
    id: care.id,
    providerType: care.providerType,
    name: care.name,
    description: null,
    pictureUrl: care.pictureUrl,
    location: { city: care.serviceCity, neighborhood: null },
    photos: [],
    accepts: { species: [], sizes: [], breeds: [] },
    services:
      care.serviceId && care.price !== null
        ? [{ id: care.serviceId, name: serviceName, price: care.price }]
        : [],
    reputation: { rating: null, reviewCount: 0 },
    care: {
      neighborhoods: care.serviceNeighborhoods,
      administersMedication: care.administersMedication,
      durationWalkMinutes: care.durationWalk,
    },
  };
}

// Detalhe do cuidador (#583). O 404 vira HostNotFoundError
async function getCarePage(id: string): Promise<HostPage> {
  try {
    const { data } = await backendApi.get<CareProviderDetails>(
      `/api/v1/providers/${encodeURIComponent(id)}`,
    );
    if (!Array.isArray(data.serviceNeighborhoods) || typeof data.name !== 'string') {
      throw new Error('Resposta de detalhe inválida');
    }
    return { host: careToHostDetails(data), extras: NO_EXTRAS };
  } catch (error) {
    if (isNotFound(error)) {
      throw new HostNotFoundError();
    }
    throw error;
  }
}

// Detalhe do Host no back-end (#479). Hotel e cuidador usam o mesmo id de prestador:
// se /hosts/{id} responde 404, o id pode ser de um Pet Sitter ou Pet Walker, e o app
// tenta /providers/{id}. Assim o detalhe, o chat e a solicitação abrem os dois tipos.
// O 404 nas duas rotas vira HostNotFoundError
export async function getHostPage(id: string): Promise<HostPage> {
  try {
    const { data } = await backendApi.get<HostDetails>(`/api/v1/hosts/${encodeURIComponent(id)}`);
    if (!Array.isArray(data.photos) || !Array.isArray(data.services)) {
      throw new Error('Resposta de detalhe inválida');
    }
    return { host: data, extras: SAMPLE_EXTRAS };
  } catch (error) {
    if (isNotFound(error)) {
      return getCarePage(id);
    }
    throw error;
  }
}

// Foto do card quando a busca não manda (cuidador) ou o hotel não tem foto de perfil.
// Usa a mesma capa do detalhe: primeira foto da galeria e, sem galeria, a foto de perfil.
// null quando o prestador não tem foto nenhuma
export async function getProviderPicture(id: string, kind: 'hotel' | 'care'): Promise<string | null> {
  const path = kind === 'hotel' ? '/api/v1/hosts/' : '/api/v1/providers/';
  const { data } = await backendApi.get<{ photos?: unknown; pictureUrl?: unknown }>(
    `${path}${encodeURIComponent(id)}`,
  );
  const firstPhoto = Array.isArray(data.photos) && typeof data.photos[0] === 'string' ? data.photos[0] : null;
  const picture = typeof data.pictureUrl === 'string' ? data.pictureUrl : null;
  return firstPhoto ?? picture;
}

// "Pinheiros, Moema" ou "Toda a cidade", para a área de atendimento do cuidador
export function formatCareArea(care: CareDetails): string {
  return care.neighborhoods.length > 0 ? care.neighborhoods.join(', ') : 'Toda a cidade';
}

// Preço do serviço mais barato, ou null quando o Host não tem serviço ativo
export function lowestPrice(host: HostDetails): number | null {
  return host.services.length > 0 ? host.services[0].price : null;
}

// "Zona 7, Maringá": junta o que a API mandar, sem inventar o resto
export function formatHostLocation(host: Pick<HostDetails, 'location'>): string {
  return [host.location.neighborhood, host.location.city].filter(Boolean).join(', ');
}
