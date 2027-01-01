import { describe, expect, it } from 'vitest';
import { parseDate } from './date';

describe('parseDate', () => {
  it.each([
    ['18.08.2026', '2026-08-18'],
    [' 18.08.2026  16:03\n', '2026-08-18T16:03'],
    ['08/18/2026', '2026-08-18'],
    ['08/18/2026 04:03 PM', '2026-08-18T16:03'],
    ['08/18/2026 12:03 AM', '2026-08-18T00:03'],
    ['08/18/2026 12:03 PM', '2026-08-18T12:03'],
  ])('reads "%s"', (text, date) => {
    expect(parseDate(text)).toBe(date);
  });

  it.each(['', 'gestern', '31.02.2026', '18.08.2026 24:00', '18/08/2026'])(
    'rejects "%s"',
    (text) => {
      expect(() => parseDate(text)).toThrow(`Cannot read date from "${text}"`);
    },
  );
});
