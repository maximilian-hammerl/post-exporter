export type Limit = <Value>(run: () => Promise<Value>) => Promise<Value>;

/** Creates a function that runs a limited number of tasks at the same time. The others wait for their turn */
export function createLimit(maxRunning: number): Limit {
  const waiting: (() => void)[] = [];
  let running = 0;

  return async (run) => {
    if (running >= maxRunning) {
      // The task that ends passes on its place, so `running` stays the same
      await new Promise<void>((resolve) => waiting.push(resolve));
    } else {
      running++;
    }

    try {
      return await run();
    } finally {
      const next = waiting.shift();

      if (next) {
        next();
      } else {
        running--;
      }
    }
  };
}
