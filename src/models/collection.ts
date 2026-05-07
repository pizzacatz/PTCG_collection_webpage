import type { CardLegalities } from './card';

export type FinishType = 'normal' | 'holofoil' | 'reverseHolofoil';

export interface CollectionItem {
  id: string; // generated as cardId + '_' + finishType
  cardId: string;
  name: string;
  normalizedName: string;
  setId: string;
  setName: string;
  number: string;
  regulationMark?: string;
  legalities: CardLegalities;
  finishType: FinishType;
  quantity: number;
  imageSmall: string;
  imageLarge: string;
  createdAt: string; // ISO string
  updatedAt: string; // ISO string
  supertype?: string; // Pokémon, Trainer, Energy, etc.
  releaseDate?: string; // YYYY/MM/DD
}

/**
 * Generates the unique persistent collection storage key for a card variant.
 */
export function getCollectionItemKey(cardId: string, finishType: FinishType): string {
  return `${cardId}_${finishType}`;
}
