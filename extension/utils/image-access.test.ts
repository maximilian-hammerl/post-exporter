// @vitest-environment node
// Because jsdom has no locks
import { beforeEach, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { withImageAccess } from './image-access';

const request = vi.fn<() => Promise<boolean>>();
const remove = vi.fn<() => Promise<boolean>>();

beforeEach(() => {
  vi.resetAllMocks();
  Object.assign(fakeBrowser, { permissions: { request, remove } });
});

it('asks for access right away, and gives it back even if the export fails', async () => {
  const result = withImageAccess<void>('downloadAll', () => Promise.reject(new Error('Test')));

  // Without waiting, because browsers only ask right after the click
  expect(request).toHaveBeenCalledExactlyOnceWith({ origins: ['https://*/*'] });
  await expect(result).rejects.toThrow('Test');
  expect(remove).toHaveBeenCalledExactlyOnceWith({
    origins: ['https://*.yooco.de/*', 'https://*/*'],
  });
});

it('keeps the access until the last export has ended', async () => {
  const { promise, resolve } = Promise.withResolvers<void>();
  const longExport = withImageAccess<void>('downloadFromForum', () => promise);

  await withImageAccess<void>('link', () => Promise.resolve());
  expect(request).toHaveBeenCalledTimes(1);
  expect(remove).not.toHaveBeenCalled();

  resolve();
  await longExport;
  expect(remove).toHaveBeenCalledTimes(1);
});
