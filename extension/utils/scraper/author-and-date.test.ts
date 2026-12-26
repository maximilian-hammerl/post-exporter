import { describe, expect, it } from 'vitest';
import { parseAuthorAndDate } from './author-and-date';

describe('parseAuthorAndDate', () => {
  it('reads author, date and time', () => {
    expect(parseAuthorAndDate('von Maxi am 18.08.2026 16:03')).toEqual({
      author: 'Maxi',
      postedAt: '2026-08-18T16:03',
    });
  });

  it.each(['by', 'from'])('reads the English "%s"', (word) => {
    expect(parseAuthorAndDate(`${word} Maxi on 08/18/2026 04:03 PM`)).toEqual({
      author: 'Maxi',
      postedAt: '2026-08-18T16:03',
    });
  });

  it('reads a date without time', () => {
    expect(parseAuthorAndDate('von Maxi am 18.08.2026')).toEqual({
      author: 'Maxi',
      postedAt: '2026-08-18',
    });
  });

  it.each([
    'Jörg Müller',
    'Maxi-programmiert-Sachen',
    'von Stein',
    'Chris am Meer',
    'am 01.01.2020',
  ])('reads the name "%s"', (author) => {
    expect(parseAuthorAndDate(`von ${author} am 18.08.2026 16:03`).author).toBe(author);
  });

  it.each(['von am 18.08.2026 16:03', 'von  am 18.08.2026 16:03'])(
    'reads "%s" without a name',
    (text) => {
      expect(parseAuthorAndDate(text)).toEqual({ author: '', postedAt: '2026-08-18T16:03' });
    },
  );

  it('ignores line breaks and additional spaces', () => {
    expect(parseAuthorAndDate('\n  von\u00A0Maxi\n    am 18.08.2026  16:03 \n')).toEqual({
      author: 'Maxi',
      postedAt: '2026-08-18T16:03',
    });
  });

  it.each([
    '',
    'Maxi',
    'von Maxi',
    'von Maxi am 18.8.2026',
    'von Maxi am 31.02.2026 16:03',
    'von Maxi am 18.13.2026',
    'von Maxi am 18.08.2026 24:00',
    'von Maxi am 18.08.2026 16:60',
  ])('rejects "%s"', (text) => {
    expect(() => parseAuthorAndDate(text)).toThrow(`Cannot read author and date from "${text}"`);
  });
});
