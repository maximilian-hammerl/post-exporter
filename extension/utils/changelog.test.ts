import { describe, expect, it } from 'vitest';
import { version } from '../package.json';
import { findChanges } from './changelog';
import type { Language } from './language';
import { UI_TEXTS } from './ui-text';

describe('findChanges', () => {
  it.each(Object.keys(UI_TEXTS) as Language[])(
    'contains the current version in this language: %s',
    (language) => {
      expect(findChanges(language)).toContainEqual({
        version,
        text: expect.stringMatching(/^- /),
      });
    },
  );
});
