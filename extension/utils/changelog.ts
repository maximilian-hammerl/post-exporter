import type { Language } from '../core/language';

type Changes = {
  version: string;
  /** Without formatting, so that it can be shown as it is */
  text: string;
};

/** Includes the texts themselves in the extension */
const FILES = import.meta.glob<string>('../changelog/*.txt', {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** Finds what changed in each version, newest first */
export function findChanges(language: Language): Changes[] {
  const ending = `.${language}.txt`;

  return Object.entries<string>(FILES)
    .filter(([path]) => path.endsWith(ending))
    .map<Changes>(([path, text]) => ({
      version: path.split('/').at(-1)!.replace(ending, ''),
      text,
    }))
    .toSorted((a, b) => b.version.localeCompare(a.version, language, { numeric: true }));
}
