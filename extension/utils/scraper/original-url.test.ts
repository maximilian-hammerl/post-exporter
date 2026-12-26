import { describe, expect, it } from 'vitest';
import { findOriginalUrl } from './original-url';

function find(path: string): string {
  return findOriginalUrl(new URL(path, 'https://forum.example')).href;
}

describe('findOriginalUrl', () => {
  it.each([
    ['/gruppenforum?u=%2Fforum%2Ftitel-1001-t.html', '/forum/titel-1001-t.html'],
    ['/foren?u=/forum/f.10-gruppe.html', '/forum/f.10-gruppe.html'],
    [
      '/foren?u=%2Fforum%2Fshow_thread.html%3Fid%3D1001%26p%3D2#1005',
      '/forum/show_thread.html?id=1001&p=2',
    ],
  ])('finds the page behind "%s"', (path, original) => {
    expect(find(path)).toBe(`https://forum.example${original}`);
  });

  it.each(['/', '/forum/titel-1001-t.html', '/groups/group.html?id=5'])('keeps "%s"', (path) => {
    expect(find(path)).toBe(`https://forum.example${path}`);
  });

  it('removes the position on the page', () => {
    expect(find('/forum/titel-1001-t.html#1005')).toBe(
      'https://forum.example/forum/titel-1001-t.html',
    );
  });

  it.each(['https://other.example/forum/', '//other.example/forum/', 'titel', ''])(
    'ignores "%s", because it is not a page of the forum',
    (value) => {
      const path = `/suche?u=${encodeURIComponent(value)}`;

      expect(find(path)).toBe(`https://forum.example${path}`);
    },
  );

  it('does not change the given address', () => {
    const url = new URL('https://forum.example/forum/titel-1001-t.html#1005');
    findOriginalUrl(url);

    expect(url.hash).toBe('#1005');
  });
});
