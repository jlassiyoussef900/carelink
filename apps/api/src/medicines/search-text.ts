/**
 * Lower case and without accents, so that "paracetamol" finds "Paracétamol".
 * Used on what is saved and on what is typed.
 */
export function toSearchText(...parts: string[]): string {
  return parts
    .join(' ')
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .trim();
}
