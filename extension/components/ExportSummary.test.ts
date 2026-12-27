import { mount } from '@vue/test-utils';
import { expect, it } from 'vitest';
import { ForumUnreachableError } from '@/utils/connection/error';
import type { ThreadReport } from '@/utils/exporter/export';
import { language } from '@/utils/ui-language';
import ExportSummary from './ExportSummary.vue';

const INFO = { author: 'Anna', postedAt: '2026-08-18T16:03', url: new URL('https://forum.test/') };

language.value = 'de';

function createReport(id: number, title: string): ThreadReport {
  return { group: { id: 1, title: 'Kochen', ...INFO }, thread: { id, title, ...INFO } };
}

it('lists everything that is missing', () => {
  const summary = mount(ExportSummary, {
    props: {
      result: {
        exportedCount: 1,
        stop: { error: new ForumUnreachableError(), threads: [createReport(4, 'Torte')] },
        unreadable: [
          { group: { id: 1, title: 'Kochen', ...INFO }, url: INFO.url, reason: 'Gesperrt' },
        ],
        failed: [{ ...createReport(2, 'Suppe'), reason: 'Status 500' }],
        incomplete: [
          {
            ...createReport(3, 'Brot'),
            warnings: [{ reason: 'Ohne Datum', excerpt: 'Hallo', pageUrl: INFO.url }],
            missingImages: [{ url: INFO.url, reason: 'Status 404' }],
          },
        ],
      },
    },
  });

  expect(summary.text()).toContain('Dein Forum ist nicht erreichbar.');
  expect(summary.text()).toContain('Kochen: Torte');
  expect(summary.text()).toContain('Kochen (Gesperrt)');
  expect(summary.text()).toContain('Kochen: Suppe (Status 500)');
  expect(summary.text()).toContain('Kochen: Brot');
  expect(summary.text()).toContain('Beitrag „Hallo“ (Ohne Datum)');
  expect(summary.text()).toContain('https://forum.test/ (Status 404)');
});
