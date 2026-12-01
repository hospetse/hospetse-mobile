import type { PetSummary } from '../components/SearchModal';

// Fallback apenas para a prévia de desenvolvimento do chat; a busca usa PetsContext.
export const SAMPLE_PETS: PetSummary[] = [
  {
    id: 'pet-1',
    name: 'Paçoca',
    imageUri: 'https://images.unsplash.com/photo-1552053831-71594a27632d?w=300',
  },
  {
    id: 'pet-2',
    name: 'Luna',
    imageUri: 'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?w=300',
  },
];
