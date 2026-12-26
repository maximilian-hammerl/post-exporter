import { normalizeSpaces } from './text';

const DATE = /^(\d{2})\.(\d{2})\.(\d{4})(?: (\d{2}):(\d{2}))?$/;

/**
 * Reads for example `18.08.2026 16:03` as `2026-08-18T16:03`, or `18.08.2026` as `2026-08-18`. Deliberately not a
 * `Date`: the forum does not say which time zone it uses, so the time must stay exactly as shown.
 */
export function parseDate(text: string): string {
  const date = tryParseDate(text);

  if (!date) {
    throw new Error(`Cannot read date from "${text}"`);
  }

  return date;
}

/** Like {@link parseDate}, but without an error if the text is not a date */
export function tryParseDate(text: string): string | undefined {
  const match = DATE.exec(normalizeSpaces(text));

  if (!match) {
    return undefined;
  }

  const [, day, month, year, hour, minute] = match;
  const date = `${year}-${month}-${day}`;
  const time = hour ? `T${hour}:${minute}` : '';

  return isValid(date, time) ? `${date}${time}` : undefined;
}

/** `Date` moves dates like 31 February into the next month, so the result has to match the input */
function isValid(date: string, time: string): boolean {
  const parsed = new Date(`${date}${time || 'T00:00'}Z`);

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(`${date}${time}`);
}
