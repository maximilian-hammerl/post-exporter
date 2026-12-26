import { normalizeSpaces } from './text';

const GERMAN_DATE =
  /^(?<day>\d{2})\.(?<month>\d{2})\.(?<year>\d{4})(?: (?<hour>\d{2}):(?<minute>\d{2}))?$/;
const ENGLISH_DATE =
  /^(?<month>\d{2})\/(?<day>\d{2})\/(?<year>\d{4})(?: (?<hour>\d{2}):(?<minute>\d{2}) (?<period>AM|PM))?$/;

/**
 * Reads for example `18.08.2026 16:03` as `2026-08-18T16:03`, or `18.08.2026` as `2026-08-18`. English forums show
 * `08/18/2026 04:03 PM` instead.
 *
 * Deliberately not a `Date`: the forum does not say which time zone it uses, so the time must stay as shown.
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
  const normalizedText = normalizeSpaces(text);
  const match = GERMAN_DATE.exec(normalizedText) ?? ENGLISH_DATE.exec(normalizedText);

  if (!match?.groups) {
    return undefined;
  }

  const { day, month, year, hour, minute, period } = match.groups;
  const date = `${year}-${month}-${day}`;
  const time = hour ? `T${period ? to24Hours(hour, period) : hour}:${minute}` : '';

  return isValid(date, time) ? `${date}${time}` : undefined;
}

/** 12 AM is midnight, and 12 PM is noon */
function to24Hours(hour: string, period: string): string {
  return String((Number(hour) % 12) + (period === 'PM' ? 12 : 0)).padStart(2, '0');
}

/** `Date` moves dates like 31 February into the next month, so the result has to match the input */
function isValid(date: string, time: string): boolean {
  const parsed = new Date(`${date}${time || 'T00:00'}Z`);

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(`${date}${time}`);
}
