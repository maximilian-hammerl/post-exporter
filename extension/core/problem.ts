type ProblemListener = (error: unknown, url?: URL) => void;

let listener: ProblemListener | undefined;

/** Sets what happens with problems. Without it, only the result of an export tells what is missing */
export function onProblem(newListener: ProblemListener): void {
  listener = newListener;
}

/**
 * Reports an error that does not stop the program, with its technical details.
 *
 * @param url Where it happened
 */
export function reportProblem(error: unknown, url?: URL): void {
  listener?.(error, url);
}
