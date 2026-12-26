import { tryParseDate } from './date';
import { normalizeSpaces } from './text';

export type AuthorAndDate = {
  /** Empty if the forum shows no name, for example because the account was deleted */
  author: string;
  /** For example `2026-08-18T16:03`, or `2026-08-18` if the forum shows no time */
  postedAt: string;
};

/** The name is matched greedily, because it can contain " am " itself */
const AUTHOR_AND_DATE = /^(?:von|by|from) (?:(.+) )?(?:am|on) (.+)$/i;

/** Reads for example `von Maxi am 18.08.2026 16:03`. English forums show `by Maxi on …` for threads, and `from` for posts */
export function parseAuthorAndDate(text: string): AuthorAndDate {
  const [, author = '', date = ''] = AUTHOR_AND_DATE.exec(normalizeSpaces(text)) ?? [];
  const postedAt = tryParseDate(date);

  if (!postedAt) {
    throw new Error(`Cannot read author and date from "${text}"`);
  }

  return { author, postedAt };
}
