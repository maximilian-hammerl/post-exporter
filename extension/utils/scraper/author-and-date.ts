import { tryParseDate } from './date';
import { normalizeSpaces } from './text';

export type AuthorAndDate = {
  /** Empty if the forum shows no name, for example because the account was deleted */
  author: string;
  /** For example `2026-08-18T16:03`, or `2026-08-18` if the forum shows no time */
  postedAt: string;
};

/** The name is matched greedily, because it can contain " am " itself */
const AUTHOR_AND_DATE = /^von (?:(.+) )?am (\d{2}\.\d{2}\.\d{4}(?: \d{2}:\d{2})?)$/i;

/** Reads for example `von Maxi am 18.08.2026 16:03`, which Yooco shows for threads and posts */
export function parseAuthorAndDate(text: string): AuthorAndDate {
  const [, author = '', date = ''] = AUTHOR_AND_DATE.exec(normalizeSpaces(text)) ?? [];
  const postedAt = tryParseDate(date);

  if (!postedAt) {
    throw new Error(`Cannot read author and date from "${text}"`);
  }

  return { author, postedAt };
}
