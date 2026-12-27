import type { Language } from './language';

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
  return Object.entries(FILES)
    .map(([path, text]) => ({ name: path.split('/').at(-1)!, text }))
    .filter(({ name }) => name.endsWith(`.${language}.txt`))
    .map(({ name, text }) => ({ version: name.replace(`.${language}.txt`, ''), text }))
    .toSorted((a, b) => b.version.localeCompare(a.version, language, { numeric: true }));
}
