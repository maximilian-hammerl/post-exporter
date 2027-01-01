export function normalizeSpaces(text: string): string {
  return text.replaceAll(/\s+/g, ' ').trim();
}
