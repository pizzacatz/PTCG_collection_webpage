export interface CardLegalities {
  standard?: 'Legal' | 'Banned';
  expanded?: 'Legal' | 'Banned';
  unlimited?: 'Legal' | 'Banned';
}

export interface CardSet {
  id: string;
  name: string;
  series: string;
  printedTotal: number;
  total: number;
  images: {
    symbol: string;
    logo: string;
  };
  releaseDate?: string;
}

export interface CardImages {
  small: string;
  large: string;
}

export interface PokemonCard {
  id: string;
  name: string;
  supertype: 'Pokémon' | 'Trainer' | 'Energy' | string;
  subtypes?: string[];
  number: string;
  set: CardSet;
  images: CardImages;
  legalities: CardLegalities;
  regulationMark?: string;
  finishes?: ('normal' | 'holofoil' | 'reverseHolofoil' | string)[];
  rarity?: string;
}
