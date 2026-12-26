import type { Language } from '../language';

const EN = {
  /** As in "from Anna" */
  from: 'from',
  /** As in "on 18.08.2026" */
  on: 'on',
  /** Replaces the name of an author if the forum shows none */
  unknownAuthor: 'Unknown',
  image: 'Image',
  /** As in "Image at https://…" */
  at: 'at',
};

/** Words that the extension adds to exported files */
export type Labels = typeof EN;

const DE: Labels = {
  from: 'von',
  on: 'am',
  unknownAuthor: 'Unbekannt',
  image: 'Bild',
  at: 'unter',
};

export const LABELS: Record<Language, Labels> = { en: EN, de: DE };
