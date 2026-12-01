import type { HostSummary } from '../services/hosts';

// Quantos cards cada lista da Home mostra
export const HOME_LIST_SIZE = 10;

// O back-end ainda não tem uma rota de destaques. Enquanto isso, "mais populares" são
// os Hosts com melhor nota; na igualdade, os com mais avaliações. Quem ainda não tem nota
// vem por último e mantém a ordem da API (menor diária primeiro).
export function popularHosts(hosts: HostSummary[]): HostSummary[] {
  return [...hosts]
    .sort((a, b) => {
      const ratingA = a.reputation.rating ?? -1;
      const ratingB = b.reputation.rating ?? -1;
      if (ratingA !== ratingB) {
        return ratingB - ratingA;
      }
      return b.reputation.reviewCount - a.reputation.reviewCount;
    })
    .slice(0, HOME_LIST_SIZE);
}
