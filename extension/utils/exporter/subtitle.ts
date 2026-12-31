import type { AuthorAndDate } from '../scraper/author-and-date';
import type { Labels } from './label';
import type { ContentOptions } from './option';

/**
 * Creates for example `Von Anna am 18.08.2026 16:03` or `(1/3) von Anna`.
 *
 * @param number For example `(1/3)`
 * @returns Nothing if there is nothing to mention
 */
export function createSubtitle(
  { author, postedAt }: AuthorAndDate,
  options: Pick<ContentOptions, 'includeUsernames' | 'includeDates'>,
  labels: Labels,
  number?: string,
): string | undefined {
  const parts = [
    number,
    options.includeUsernames && `${labels.from} ${author || labels.unknownAuthor}`,
    options.includeDates && `${labels.on} ${formatDate(postedAt)}`,
  ].filter<string>((part) => typeof part === 'string');

  if (parts.length === 0) {
    return undefined;
  }

  const subtitle = parts.join(' ');

  return subtitle.charAt(0).toUpperCase() + subtitle.slice(1);
}

/** Writes `2026-08-18T16:03` as `18.08.2026 16:03`, like the forum */
export function formatDate(postedAt: string): string {
  const [date = '', time] = postedAt.split('T');
  const formattedDate = date.split('-').toReversed().join('.');

  return time ? `${formattedDate} ${time}` : formattedDate;
}
