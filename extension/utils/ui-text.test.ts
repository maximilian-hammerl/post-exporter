import { describe, expect, it } from 'vitest';
import { ForumTabError, ForumUnreachableError, NoForumError } from './connection/error';
import { ForumError, NotLoggedInError } from './scraper/error';
import { describeError, UI_TEXT } from './ui-text';

describe('UI_TEXT', () => {
  it('uses singular and plural', () => {
    expect(UI_TEXT.selected(1, 1)).toBe('1 von 1 Beitrag ausgewählt');
    expect(UI_TEXT.selected(0, 12)).toBe('0 von 12 Beiträgen ausgewählt');
    expect(UI_TEXT.exported(1)).toBe('1 Beitrag wurde exportiert.');
    expect(UI_TEXT.exported(2)).toBe('2 Beiträge wurden exportiert.');
  });
});

describe('describeError', () => {
  it.each([
    [new NotLoggedInError(new URL('https://forum.test/')), 'nicht eingeloggt'],
    [new NoForumError(), 'Öffne zuerst dein Forum'],
    [new ForumTabError(), 'Verbindung zum Tab'],
    [new ForumUnreachableError(), 'nicht erreichbar'],
  ])('explains %s', (error, text) => {
    expect(describeError(error)).toContain(text);
  });

  it('says what the forum says', () => {
    const error = new ForumError(new URL('https://forum.test/'), 'Diese Gruppe ist gesperrt.');

    expect(describeError(error)).toBe('Diese Gruppe ist gesperrt.');
  });

  it('repeats the message of other errors', () => {
    expect(describeError(new Error('Something else'))).toBe('Something else');
  });
});
