import type { CardLegalities } from '../models/card';

export type LegalityFormat = 'standard' | 'standard_current' | 'expanded' | 'all';

/* ==========================================================================
   FUTURE MAINTENANCE INSTRUCTIONS: Standard Legality Configuration
   ========================================================================== */

/**
 * 1. LEGAL STANDARD REGULATION MARKS
 * 
 * When standard format rotations occur, edit this list!
 * For example:
 * - When G-mark rotates out: Change to ['H', 'I', 'J']
 * - When H-mark rotates out: Change to ['I', 'J', 'K']
 */
export const LEGAL_STANDARD_REG_MARKS = new Set<string>(['H', 'I', 'J']);

/**
 * 2. STANDARD REPRINT EXCEPTION LIST (Lowercase Names Only)
 * 
 * Cards that do not have a standard-legal regulation mark (or have an older
 * rotated regulation mark/no mark at all), but are still legal to play because 
 * they have been reprinted in a recent legal set with standard-legal text.
 * 
 * Add or remove card names (all in lowercase) to this set as reprints happen.
 * These are matched exactly (splitting any parentheses) to prevent substring
 * bugs like "Cross Switcher" matching "Switch".
 */
export const LEGAL_REPRINT_EXCEPTIONS = new Set<string>([
  // Items & Tools
  'switch',
  'nest ball',
  'super rod',
  'rare candy',
  'ultra ball',
  'counter catcher',
  'earthen vessel',
  'buddy-buddy poffin',
  'lost vacuum',
  'super effective glasses',
  'energy retrieval',
  'super energy retrieval',
  'pal pad',
  'exp. share',
  'rocky helmet',
  'great ball',
  'rescue board',
  'pokeball',
  'poké ball',
  'professor\'s research',
  'boss\'s orders',
  'iono',
  
  // Basic Energy Names (always legal)
  'grass energy',
  'fire energy',
  'water energy',
  'lightning energy',
  'psychic energy',
  'fighting energy',
  'darkness energy',
  'metal energy',
  'basic grass energy',
  'basic fire energy',
  'basic water energy',
  'basic lightning energy',
  'basic psychic energy',
  'basic fighting energy',
  'basic darkness energy',
  'basic metal energy'
]);

/**
 * 3. CLIENT-SIDE REGULATION MARK OVERRIDES
 * 
 * Some cards have incorrect regulation marks in the official API database.
 * For example:
 * - Ancient Booster Energy Capsule and Future Booster Energy Capsule from Temporal Forces (sv5)
 *   physically carry a 'G' regulation mark, but the API database incorrectly flags them as 'H'.
 * 
 * This map overrides specific card IDs to their true physical regulation marks.
 */
export const CARD_REGULATION_MARK_OVERRIDES: Record<string, string> = {
  'sv5-140': 'G', // Ancient Booster Energy Capsule (Temporal Forces #140)
  'sv5-149': 'G', // Future Booster Energy Capsule (Temporal Forces #149)
};

/**
 * 4. ROTATED TRAINER NAMES
 * 
 * Trainer cards that are completely rotated out of standard format (Regulation G),
 * and have NO active standard-legal printings. We explicitly override these to
 * prevent false positives in case the API flags modern sets incorrectly.
 */
export const ROTATED_TRAINER_NAMES = new Set<string>([
  'ancient booster energy capsule',
  'future booster energy capsule',
]);

/* ==========================================================================
   Legality Computation Functions
   ========================================================================== */

/**
 * Simple heuristic helper to infer if a card name is a Trainer card.
 */
export function isTrainerCardName(name: string): boolean {
  const lower = name.toLowerCase();
  
  // Energy ends with energy or contains energy terms
  if (lower.endsWith('energy') || lower.includes('double turbo') || lower.includes('reversal energy') || lower.includes('jet energy') || lower.includes('luminous energy')) {
    return false;
  }
  
  // Common trainer keywords and names
  const commonTrainerKeywords = [
    'switch', 'ball', 'rod', 'candy', 'catcher', 'vessel', 'poffin', 'vacuum', 'glasses', 'retrieval',
    'pad', 'share', 'helmet', 'research', 'orders', 'iono', 'tablet', 'belt', 'cape', 'stadium', 'map',
    'board', 'pokenav', 'judge', 'capsule', 'arven', 'cynthia', 'marnie', 'serena', 'klara', 'melony',
    'adaman', 'irida', 'grusha', 'jacq', 'nemona', 'clavel', 'sada', 'turo', 'pennant', 'pass', 'peak',
    'charm', 'booster', 'friend', 'supporter', 'stadium', 'item', 'tool'
  ];
  
  return commonTrainerKeywords.some(term => lower.includes(term));
}

/**
 * Checks if a card's legalities match the chosen gameplay format.
 * Implements strict Standard-format regulation mark checks to bypass outdated API entries.
 * 
 * @param legalities - The card's raw legalities returned by the TCG API
 * @param format - The gameplay format ('standard' | 'standard_current' | 'expanded' | 'all')
 * @param cardName - Optional card name for standard reprint exception lookups
 * @param regulationMark - Optional regulation mark letter (e.g. 'E', 'F', 'G', 'H', 'I')
 * @param cardId - Optional unique card ID (e.g. 'sv5-140') to match client-side regulation overrides
 */
export function isCardFormatLegal(
  legalities: CardLegalities | undefined,
  format: LegalityFormat,
  cardName?: string,
  regulationMark?: string,
  cardId?: string
): boolean {
  if (format === 'all') {
    return true;
  }

  if (!legalities) {
    return false;
  }

  // Expanded format - direct API check
  if (format === 'expanded') {
    return legalities.expanded === 'Legal';
  }

  // Standard modes
  if (format === 'standard' || format === 'standard_current') {
    // If API itself does not think it is legal, return false
    if (legalities.standard !== 'Legal') {
      return false;
    }

    const rawMark = (cardId && CARD_REGULATION_MARK_OVERRIDES[cardId]) || regulationMark;
    const normalizedMark = rawMark?.trim().toUpperCase();

    // Determine card supertype (Pokemon, Trainer, Energy)
    const isTrainer = cardName ? isTrainerCardName(cardName) : false;

    // Explicit rotated trainer overrides (Capsules)
    if (cardName && isTrainer) {
      const cleanedName = cardName.trim().toLowerCase();
      const baseName = cleanedName.split('(')[0].trim();
      if (ROTATED_TRAINER_NAMES.has(baseName)) {
        return false;
      }
    }

    // Standard Current Mode: Strictly only cards printed with current regulation marks (or basic energy)
    if (format === 'standard_current') {
      if (normalizedMark) {
        return LEGAL_STANDARD_REG_MARKS.has(normalizedMark);
      }

      // Basic energy is timeless and has no regulation mark, but we allow it
      if (cardName) {
        const cleanedName = cardName.trim().toLowerCase();
        const baseName = cleanedName.split('(')[0].trim();
        if (baseName.endsWith('energy') && LEGAL_REPRINT_EXCEPTIONS.has(baseName)) {
          return true;
        }
      }

      return false;
    }

    // Standard Mode (with overrides for outdated API database entries)
    
    // 1. If it is a Trainer card and marked standard-legal by the API, all versions are Standard-legal!
    if (isTrainer) {
      return true;
    }

    // 2. For Pokémon or Energy cards with a regulation mark, verify mark is currently legal in Standard
    if (normalizedMark) {
      if (LEGAL_STANDARD_REG_MARKS.has(normalizedMark)) {
        return true;
      }

      // If card has an older/rotated regulation mark, check exact match against reprinted exceptions
      if (cardName) {
        const cleanedName = cardName.trim().toLowerCase();
        const baseName = cleanedName.split('(')[0].trim();
        if (LEGAL_REPRINT_EXCEPTIONS.has(baseName)) {
          return true;
        }
      }

      return false;
    }

    // 3. If card has NO regulation mark (older prints or basic energies)
    if (cardName) {
      const cleanedName = cardName.trim().toLowerCase();
      const baseName = cleanedName.split('(')[0].trim();
      
      // Basic energy is always Standard legal
      if (baseName.endsWith('energy') && LEGAL_REPRINT_EXCEPTIONS.has(baseName)) {
        return true;
      }
      
      // Otherwise, check if it's a legal card on our standard exception list
      if (LEGAL_REPRINT_EXCEPTIONS.has(baseName)) {
        return true;
      }
    }

    // Default to false for anything else with no regulation mark
    return false;
  }

  return false;
}
