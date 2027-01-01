import { describe, expect, it } from 'vitest';
import { NoForumError } from '../../core/connection/error';
import { parseForumUrl } from './forum-url';

describe('parseForumUrl', () => {
  it.each(['https://forum.example/forum/', 'http://forum.example/'])('accepts "%s"', (address) => {
    expect(parseForumUrl(address).href).toBe(address);
  });

  it.each(['', 'chrome://version', 'about:support', 'file:///C:/a.html'])(
    'reports that "%s" is not a forum',
    (address) => {
      expect(() => parseForumUrl(address)).toThrow(NoForumError);
    },
  );
});
