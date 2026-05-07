/**
 * Normalizes a card name for grouping purposes (playable grouping).
 * Converts to lowercase, trims whitespace, standardizes accented characters,
 * and removes special characters or extra internal spaces.
 */
export function normalizeCardName(name: string): string {
  if (!name) return '';

  return name
    .toLowerCase()
    .trim()
    // Standardize common accented characters
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    // Standardize special pokemon character symbols
    .replace(/♀/g, 'f')
    .replace(/♂/g, 'm')
    // Standardize apostrophes and dashes
    .replace(/[’'’`‘]/g, "'")
    .replace(/[–—]/g, '-')
    // Remove other non-alphanumeric characters (except spaces, hyphens, and apostrophes)
    .replace(/[^a-z0-9\s'-]/g, '')
    // Collapse multiple spaces into one
    .replace(/\s+/g, ' ');
}
