import type { PetSize } from './search';

// Valores do cadastro de Host (#326), usados pelas telas, pelo estado e pela validação

// Apresentação do cuidador: mínimo e máximo do protótipo
export const DESCRIPTION_MIN = 80;
export const DESCRIPTION_MAX = 500;

// Mesmo limite do back-end para cada foto (5 MB)
export const PHOTO_MAX_BYTES = 5 * 1024 * 1024;

// Estrutura, experiência e os interruptores (idosos/castrados) são campos só visuais da etapa 1:
// o contrato do back-end ainda não os recebe (#326). Ficam na tela como estado local, sem persistir
export type SpaceStructure = 'house' | 'apartment' | 'house_with_yard';

export const SPACE_STRUCTURES: { value: SpaceStructure; label: string }[] = [
  { value: 'house', label: 'Casa' },
  { value: 'apartment', label: 'Apartamento' },
  { value: 'house_with_yard', label: 'Casa com quintal' },
];

export type Experience = 'under_2' | '2_to_5' | 'over_5';

export const EXPERIENCES: { value: Experience; label: string }[] = [
  { value: 'under_2', label: '< 2 anos' },
  { value: '2_to_5', label: '2 a 5 anos' },
  { value: 'over_5', label: '+ 5 anos' },
];

// Faixa de peso de cada porte, como no protótipo. Os valores de porte são os mesmos do back-end
export const SIZE_HINTS: Record<PetSize, string> = {
  small: 'Até 10kg',
  medium: '10 a 20kg',
  large: '+20kg',
};

export type RoomKey = 'living_room' | 'pantry' | 'yard';

export const ROOMS: { key: RoomKey; label: string }[] = [
  { key: 'living_room', label: 'Sala' },
  { key: 'pantry', label: 'Copa' },
  { key: 'yard', label: 'Quintal' },
];

// Espécies aceitas: mesmos valores do back-end (acceptedSpecies)
export type PetSpecies = 'dog' | 'cat';

export const PET_SPECIES_OPTIONS: { value: PetSpecies; label: string }[] = [
  { value: 'dog', label: 'Cães' },
  { value: 'cat', label: 'Gatos' },
];

// Quantos pets o Host recebe ao mesmo tempo (limite do back-end)
export const CAPACITY_MAX = 1000;

// Tipo do prestador do cadastro (#635). Hotel é o Host; Pet Sitter e Pet Walker são cuidadores.
// Mesmos valores do back-end (providers.provider_type)
export type ProviderKind = 'hotel' | 'pet_sitter' | 'pet_walker';
export type CareKind = Exclude<ProviderKind, 'hotel'>;

export function isCareKind(kind: string): kind is CareKind {
  return kind === 'pet_sitter' || kind === 'pet_walker';
}

// Nome do papel nos textos das telas
export const PROVIDER_LABELS: Record<ProviderKind, string> = {
  hotel: 'Anfitrião',
  pet_sitter: 'Pet Sitter',
  pet_walker: 'Pet Walker',
};

// Escolha do início do cadastro de cuidador
export const CARE_KIND_OPTIONS: { value: CareKind; label: string; hint: string }[] = [
  { value: 'pet_sitter', label: 'Pet Sitter', hint: 'Visitas na casa do tutor' },
  { value: 'pet_walker', label: 'Pet Walker', hint: 'Passeios com o pet' },
];

// Experiência do cuidador: mesmos valores do back-end (experienceRange)
export type CareExperience = 'lt_1' | '1_3' | 'gt_3';
export const CARE_EXPERIENCES: { value: CareExperience; label: string }[] = [
  { value: 'lt_1', label: '< 1 ano' },
  { value: '1_3', label: '1 a 3 anos' },
  { value: 'gt_3', label: '+ 3 anos' },
];

// Raio de atendimento do cuidador, em km (limite do back-end: maior que 0, até 9999,99)
export const KILOMETER_RADIUS_MAX = 9999.99;

// Documentos do cadastro: mesmos tipos do back-end (provider_documents.type).
// A qualificação só existe para Pet Sitter e Pet Walker, e é opcional
export type HostDocumentType = 'identity' | 'proof_of_address' | 'cnpj_card' | 'qualification';

export const DOCUMENT_LABELS: Record<HostDocumentType, string> = {
  identity: 'Documento de identidade (RG ou CNH)',
  proof_of_address: 'Comprovante de endereço',
  cnpj_card: 'Cartão CNPJ',
  qualification: 'Certificado de qualificação (opcional)',
};

// PDF, JPEG ou PNG, até 10 MB (limite do back-end)
export const DOCUMENT_MIME_TYPES = ['application/pdf', 'image/jpeg', 'image/png'];
export const DOCUMENT_MAX_BYTES = 10 * 1024 * 1024;

// Arquivo escolhido no aparelho, ainda não enviado
export type LocalFile = {
  uri: string;
  name: string;
  mimeType: string;
};
