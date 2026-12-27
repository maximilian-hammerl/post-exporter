import { expect, it } from 'vitest';
import { createProblemReport, logProblem } from './problem-report';

it('lists every problem once, with the message even if the browser leaves it out of the stack', () => {
  const error = new Error('Kaputt', { cause: 'Keine Antwort' });
  // As in Firefox
  error.stack = 'parsePost@export.js:12:3';

  logProblem(error, new URL('https://forum.test/1'));
  logProblem(error, new URL('https://forum.test/2'));

  expect(createProblemReport({ version: '3.0.1' })).toBe(
    [
      '{\n  "version": "3.0.1"\n}',
      'Different problems: 1',
      '2x Error: Kaputt\nparsePost@export.js:12:3\nCause: Keine Antwort\nFirst at: https://forum.test/1',
    ].join('\n\n'),
  );
});
