import type { CareProviderSummary } from '../services/careProviders';
import { formatHostLocation, HostSummary } from '../services/hosts';

// O que um card da Home precisa, venha a oferta de um hotel ou de um cuidador
export type HomeOffer = {
  key: string;
  // Id do prestador: com ele a Home busca a foto no detalhe quando a busca não manda
  providerId: string;
  // Diz qual rota de detalhe tem a foto: /hosts/{id} (hotel) ou /providers/{id} (cuidador)
  kind: 'hotel' | 'care';
  name: string;
  imageUri: string | null;
  location: string;
  price: string;
  priceUnit: string;
  rating: string | null;
  // Rota do detalhe; null quando o app ainda não tem tela para esse tipo
  detailPath: string | null;
};

// Oferta de hotel (GET /api/v1/hosts/search): tem foto e nota, e abre o detalhe do Host
export function hostToOffer(host: HostSummary): HomeOffer {
  return {
    key: host.serviceId,
    providerId: host.hostId,
    kind: 'hotel',
    name: host.name,
    imageUri: host.pictureUrl,
    location: formatHostLocation(host),
    price: `R$${host.dailyPrice}`,
    priceUnit: '/diário',
    rating: host.reputation.rating !== null ? host.reputation.rating.toFixed(1) : 'Novo',
    detailPath: `/host/${host.hostId}`,
  };
}

// "Pinheiros, São Paulo", "Pinheiros +2, São Paulo" ou só "São Paulo" (lista vazia = cidade toda)
export function formatCareLocation(provider: CareProviderSummary): string {
  const [first, ...others] = provider.serviceNeighborhoods;
  if (!first) {
    return provider.serviceCity;
  }
  const neighborhoods = others.length > 0 ? `${first} +${others.length}` : first;
  return `${neighborhoods}, ${provider.serviceCity}`;
}

// Oferta de Pet Sitter ou Pet Walker (GET /api/v1/providers/search).
// A busca não manda foto nem nota. O detalhe usa a mesma tela do hotel (/host/{id})
export function careProviderToOffer(provider: CareProviderSummary): HomeOffer {
  return {
    key: provider.serviceId,
    providerId: provider.providerId,
    kind: 'care',
    name: provider.name,
    imageUri: null,
    location: formatCareLocation(provider),
    price: `R$${provider.price}`,
    priceUnit: provider.providerType === 'pet_walker' ? '/passeio' : '/visita',
    rating: null,
    detailPath: `/host/${provider.providerId}`,
  };
}

// Cards que vieram sem foto, um por prestador (o mesmo hotel pode estar nas duas listas)
export function offersWithoutImage(offers: HomeOffer[]): HomeOffer[] {
  const seen = new Set<string>();
  return offers.filter((offer) => {
    if (offer.imageUri || seen.has(offer.providerId)) {
      return false;
    }
    seen.add(offer.providerId);
    return true;
  });
}

// Troca a foto vazia pela que veio do detalhe, quando houver
export function withPictures(offers: HomeOffer[], pictures: Record<string, string>): HomeOffer[] {
  return offers.map((offer) =>
    offer.imageUri || !pictures[offer.providerId] ? offer : { ...offer, imageUri: pictures[offer.providerId] },
  );
}
