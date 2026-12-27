import { describe, expect, it } from 'vitest';
import { ForumUnreachableError } from '../connection/error';
import type { Group } from '../scraper/group';
import type { Thread } from '../scraper/thread';
import { LABELS } from './label';
import { createReport } from './report';

function createItem(id: number, title: string): Group & Thread {
  const url = new URL(`https://forum.example/${id}`);

  return { id, title, url, author: 'Anna', postedAt: '2026-08-18T16:03' };
}

const group = createItem(1, 'Kochen');

describe('createReport', () => {
  it('lists everything that is missing', () => {
    const report = createReport(
      {
        stop: {
          error: new ForumUnreachableError(),
          threads: [{ group, thread: createItem(4, 'Torte') }],
        },
        failed: [{ group, thread: createItem(2, 'Suppe'), reason: 'Status 500' }],
        incomplete: [
          {
            group,
            thread: createItem(3, 'Brot'),
            warnings: [{ reason: 'Ohne Datum', excerpt: 'Hallo', pageUrl: group.url }],
            missingImages: [{ url: new URL('https://forum.example/a.png'), reason: 'Status 404' }],
          },
        ],
        unreadable: [
          { excerpt: 'Alte Gruppe', url: group.url, reason: 'Ohne Titel' },
          { group, url: group.url, reason: 'Gesperrt' },
          { group, excerpt: 'Kuchen', url: group.url, reason: 'Ohne Autor' },
        ],
      },
      LABELS.de,
    );

    expect(report?.split('\r\n')).toEqual([
      'Dieser Export ist unvollständig.',
      '',
      `${LABELS.de.forumUnreachable} Der Export ist vorzeitig abgebrochen. Diese Themen fehlen:`,
      '- Kochen: Torte (https://forum.example/4)',
      '',
      'Gruppen und Themen, die nicht gelesen und deshalb nicht ausgewählt werden konnten:',
      '- „Alte Gruppe“ (https://forum.example/1): Ohne Titel',
      '- Kochen (https://forum.example/1): Gesperrt',
      '- Kochen: „Kuchen“ (https://forum.example/1): Ohne Autor',
      '',
      'Themen, die nicht exportiert werden konnten:',
      '- Kochen: Suppe (https://forum.example/2): Status 500',
      '',
      'Themen, die exportiert wurden, aber nicht vollständig:',
      '- Kochen: Brot (https://forum.example/3)',
      '  - Beitrag „Hallo“ unter https://forum.example/1: Ohne Datum',
      '  - Bild unter https://forum.example/a.png: Status 404',
      '',
    ]);
  });

  it('is not needed for a complete export', () => {
    expect(createReport({ failed: [], incomplete: [], unreadable: [] }, LABELS.de)).toBeUndefined();
  });
});
