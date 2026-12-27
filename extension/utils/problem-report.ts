import { reactive } from 'vue';

type Problem = {
  count: number;
  /** Where it happened first */
  url?: URL;
};

/** How many of the first and of the last problems a report contains. More would be too long for an email */
const MAX_PROBLEMS = 25;

/** Everything that went wrong since the page was opened, by description. A problem can affect hundreds of images */
const problems = reactive(new Map<string, Problem>());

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

/**
 * Creates a text that users can send to the developer. In English, because it is for developers.
 *
 * @param status What else helps to understand a problem. Must not contain anything from the forum
 */
export function createProblemReport(status: Record<string, unknown>): string {
  const descriptions = [...problems].map(([description, { count, url }]) =>
    [`${count}x ${description}`, ...(url ? [`First at: ${url}`] : [])].join('\n'),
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

  return cause ? `${description}\nCause: ${cause}` : description;
}
