import { expect, it } from 'vitest';
import { reportProblem } from '../core/problem';
import { optionStorage } from './chosen-option';
import { createProblemReport, logProblem, type ProblemStatus } from './problem-report';

const STATUS: ProblemStatus = {
  version: '3.0.1',
  browser: 'Testbrowser',
  language: 'de',
  options: optionStorage.fallback,
  groups: { total: 1, loaded: 1, unreadable: 0 },
  threads: { total: 1, selected: 0, unreadable: 0 },
  isCancelled: false,
};

it('lists every problem once, with the message even if the browser leaves it out of the stack', () => {
  const error = new Error('Kaputt', { cause: 'Keine Antwort' });
  // As in Firefox
  error.stack = 'parsePost@export.js:12:3';

  // As the core does it
  reportProblem(error, new URL('https://forum.test/1'));
  logProblem(error, new URL('https://forum.test/2'));
  logProblem(new DOMException('Cancelled by the user', 'AbortError'));

  expect(createProblemReport(STATUS)).toBe(
    [
      JSON.stringify(STATUS, undefined, 2),
      'Different problems: 1',
      '2x Error: Kaputt\nparsePost@export.js:12:3\nCause: Keine Antwort\nFirst at: https://forum.test/1',
    ].join('\n\n'),
  );
});

it('leaves out the middle of many problems, because the last one can be why the export ended', () => {
  for (let number = 1; number <= 60; number++) {
    logProblem(`Problem ${number}.`);
  }

  const report = createProblemReport(STATUS);

  expect(report).toContain('Problem 1.');
  expect(report).not.toContain('Problem 30.');
  expect(report).toContain('Problem 60.');
});
