export type AuthorAndDate = {
  author: string;
  /**
   * `2026-08-18T16:03`, or `2026-08-18` if the forum shows no time. Deliberately not a `Date`: the forum does not say
   * which time zone it uses, so the time must stay exactly as shown.
   */
  postedAt: string;
};

/** The name is matched greedily, because it can contain " am " itself */
const AUTHOR_AND_DATE = /^von (.+) am (\d{2})\.(\d{2})\.(\d{4})(?: (\d{2}):(\d{2}))?$/i;

/** Reads for example `von Maxi am 18.08.2026 16:03`, which Yooco shows for threads and posts */
export function parseAuthorAndDate(text: string): AuthorAndDate {
  const match = AUTHOR_AND_DATE.exec(text.replaceAll(/\s+/g, ' ').trim());
  const [, author, day, month, year, hour, minute] = match ?? [];
  const date = `${year}-${month}-${day}`;
  const time = hour ? `T${hour}:${minute}` : '';

  if (!author || !isValid(date, time)) {
    throw new Error(`Cannot read author and date from "${text}"`);
  }

  return { author, postedAt: `${date}${time}` };
}

/** `Date` moves dates like 31 February into the next month, so the result has to match the input */
function isValid(date: string, time: string): boolean {
  const parsed = new Date(`${date}${time || 'T00:00'}Z`);

  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(`${date}${time}`);
}
