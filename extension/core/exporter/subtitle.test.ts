import { describe, expect, it } from 'vitest';
import { LABELS } from './label';
import { createSubtitle } from './subtitle';

const POST = { author: 'von Stein', postedAt: '2026-08-18T16:03' };

describe('createSubtitle', () => {
  it.each([
    [true, true, undefined, 'Von von Stein am 18.08.2026 16:03'],
    [true, false, undefined, 'Von von Stein'],
    [false, true, undefined, 'Am 18.08.2026 16:03'],
    [true, true, '(1/3)', '(1/3) von von Stein am 18.08.2026 16:03'],
    [false, false, '(1/3)', '(1/3)'],
    [false, false, undefined, undefined],
  ])(
    'with author %s, date %s and number %s creates "%s"',
    (includeUsernames, includeDates, number, subtitle) => {
      expect(createSubtitle(POST, { includeUsernames, includeDates }, LABELS.de, number)).toBe(
        subtitle,
      );
    },
  );

  it('supports English, missing names and dates without time', () => {
    const options = { includeUsernames: true, includeDates: true };

    expect(createSubtitle({ author: '', postedAt: '2026-08-18' }, options, LABELS.en)).toBe(
      'From Unknown on 18.08.2026',
    );
  });
});
