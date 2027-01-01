import { reactive } from 'vue';
import { onProblem } from '../core/problem';
import type { Language } from '../core/language';
import type { ChosenOptions } from './chosen-option';

/** What else helps to understand a problem. Must not contain anything from the forum */
export type ProblemStatus = {
  version: string;
  browser: string;
  language: Language;
  options: ChosenOptions;
  groups: {
    total: number;
    loaded: number;
    unreadable: number;
  };
  threads: {
    total: number;
    selected: number;
    unreadable: number;
  };
  /** Only during an export */
  progress?: {
    finished: number;
    total: number;
    page?: number;
  };
  /** Only after an export */
  result?: {
    exported: number;
    incomplete: number;
    failed: number;
    /** Only if the export ended early */
    skipped?: number;
  };
  isCancelled: boolean;
};

type Problem = {
  count: number;
  /** Where it happened first */
  url?: URL;
};

/** How many of the first and of the last problems a report contains. More would be too long for an email */
const MAX_PROBLEMS = 25;

/** Everything that went wrong since the page was opened, by description. A problem can affect hundreds of images */
const problems = reactive<Map<string, Problem>>(new Map<string, Problem>());

/** Remembers an error for the problem report. Nothing is sent or stored */
export function logProblem(error: unknown, url?: URL): void {
  // The user cancelled the export
  if (error instanceof DOMException && error.name === 'AbortError') {
    return;
  }

  const description = describe(error);
  const problem = problems.get(description);

  if (problem) {
    problem.count++;
  } else {
    problems.set(description, { count: 1, url });
  }
}

onProblem(logProblem);

/** Creates a text that users can send to the developer. In English, because it is for developers */
export function createProblemReport(status: ProblemStatus): string {
  const descriptions = [...problems].map<string>(([description, { count, url }]) =>
    [`${count}x ${description}`, ...(url ? [`First at: ${url.href}`] : [])].join('\n'),
  );

  if (descriptions.length > 2 * MAX_PROBLEMS) {
    descriptions.splice(MAX_PROBLEMS, descriptions.length - 2 * MAX_PROBLEMS, '…');
  }

  return [
    JSON.stringify(status, undefined, 2),
    `Different problems: ${problems.size}`,
    ...descriptions,
  ].join('\n\n');
}

function describe(error: unknown): string {
  if (!(error instanceof Error)) {
    return String(error);
  }

  const { stack = '', cause } = error;
  // Only Chrome repeats the message there
  const description = stack.includes(error.message) ? stack : `${error}\n${stack}`;

  return 'cause' in error ? `${description}\nCause: ${String(cause)}` : description;
}
