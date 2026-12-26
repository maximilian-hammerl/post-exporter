import { describe, expect, it } from 'vitest';
import { createLimit } from './limit';

describe('createLimit', () => {
  it('runs everything, but only a few at the same time', async () => {
    const limit = createLimit(2);
    let running = 0;
    let maxRunning = 0;

    const results = await Promise.all(
      [1, 2, 3, 4, 5].map((number) =>
        limit(async () => {
          running++;
          maxRunning = Math.max(maxRunning, running);
          await new Promise((resolve) => setTimeout(resolve, 1));
          running--;

          return number;
        }),
      ),
    );

    expect(results).toEqual([1, 2, 3, 4, 5]);
    expect(maxRunning).toBe(2);
  });

  it('continues after a failure', async () => {
    const limit = createLimit(1);
    const failure = limit(() => Promise.reject(new Error('Failed')));
    const next = limit(async () => 'Next');

    await expect(failure).rejects.toThrow('Failed');
    await expect(next).resolves.toBe('Next');
    await expect(limit(async () => 'Last')).resolves.toBe('Last');
  });
});
