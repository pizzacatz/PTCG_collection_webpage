import type { PokemonCard } from '../models/card';
import type { FinishType } from '../models/collection';

/**
 * Infers the available finish types for a specific card based on API finishes metadata
 * and falls back to intelligent rarity-based heuristics if the finishes array is missing.
 */
export function inferAvailableFinishes(card: PokemonCard): FinishType[] {
  // If the API directly specifies the available finishes, we map them directly.
  if (card.finishes && card.finishes.length > 0) {
    const validFinishes: FinishType[] = [];
    
    if (card.finishes.includes('normal')) {
      validFinishes.push('normal');
    }
    if (card.finishes.includes('holofoil')) {
      validFinishes.push('holofoil');
    }
    if (card.finishes.includes('reverseHolofoil')) {
      validFinishes.push('reverseHolofoil');
    }
    
    // If we successfully resolved some standard finishes, return them.
    if (validFinishes.length > 0) {
      return validFinishes;
    }
  }

  // Fallback heuristics based on rarity if the API "finishes" field is missing/empty
  const rarity = (card.rarity || '').toLowerCase();
  
  // Ultra rares, Secret rares, full arts, etc., usually are strictly Holofoil (no normal version, no reverse holo version)
  if (
    rarity.includes('holo') || 
    rarity.includes('shining') || 
    rarity.includes('ultra') || 
    rarity.includes('secret') || 
    rarity.includes('promo') ||
    rarity.includes('gallery') ||
    rarity.includes('rare ace') ||
    rarity.includes('rare break') ||
    rarity.includes('rare prime') ||
    rarity.includes('prism star')
  ) {
    return ['holofoil'];
  }

  // Common, Uncommon, and standard Rares usually have both Normal and Reverse Holo versions in modern sets (from Expedition 2002 onwards)
  if (
    rarity.includes('common') || 
    rarity.includes('uncommon') || 
    rarity.includes('rare')
  ) {
    return ['normal', 'reverseHolofoil'];
  }

  // Default fallback is just a normal finish
  return ['normal'];
}
