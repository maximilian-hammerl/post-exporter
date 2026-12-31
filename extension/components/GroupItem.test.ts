import { enableAutoUnmount, mount, type VueWrapper } from '@vue/test-utils';
import { afterEach, describe, expect, it } from 'vitest';
import type { GroupEntry } from '@/utils/thread-list';
import { language } from '@/utils/ui-language';
import GroupItem from './GroupItem.vue';

const INFO = { author: 'Anna', postedAt: '2026-08-18T16:03', url: new URL('https://forum.test/') };
const THREADS = [
  { id: 1, title: 'Suppe', ...INFO },
  { id: 2, title: 'Kuchen', ...INFO },
];
const WARNING = { reason: 'Ohne Autor', excerpt: 'Brot', pageUrl: INFO.url };

language.value = 'de';
enableAutoUnmount(afterEach);

function mountGroup(entry: Partial<GroupEntry> = {}, selectedIds: number[] = []): VueWrapper {
  const group = { id: 5, title: 'Kochen', ...INFO };

  return mount(GroupItem, {
    props: {
      entry: { group, threads: THREADS, warnings: [], isLoading: false, ...entry },
      selectedIds: new Set<number>(selectedIds),
      isSearching: false,
    },
  });
}

describe('GroupItem', () => {
  it('is half-checked if only some threads are selected', () => {
    const checkbox = mountGroup({}, [1]).get<HTMLInputElement>('input').element;

    expect(checkbox.checked).toBe(false);
    expect(checkbox.indeterminate).toBe(true);
  });

  it('unselects all threads if all are selected', async () => {
    const group = mountGroup({}, [1, 2]);

    await group.get('input').setValue(false);

    expect(group.emitted('select')).toStrictEqual([[THREADS, false]]);
  });

  it('shows its threads after a click, where single ones can be selected', async () => {
    const group = mountGroup();

    await group.get('button').trigger('click');
    await group.findAll('input')[2]!.setValue(true);

    expect(group.emitted('select')).toStrictEqual([[[THREADS[1]], true]]);
  });

  it('does not look empty if no thread could be read', () => {
    const group = mountGroup({ threads: [], warnings: [WARNING] });

    expect(group.text()).toContain('1 Thema konnte nicht gelesen werden');
    expect(group.text()).not.toContain('Keine Themen');
  });

  it('does not look empty if its threads could not be loaded', () => {
    const group = mountGroup({ threads: [], error: new Error('Gesperrt') });

    expect(group.text()).toContain('Die Themen konnten nicht geladen werden (Gesperrt)');
    expect(group.text()).not.toContain('Keine Themen');
  });
});
