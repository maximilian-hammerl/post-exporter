import { describeError } from '../core/describe-error';
import type { Labels } from '../core/exporter/label';
import type { Selection } from '../core/exporter/path';
import type { Unreadable } from '../core/exporter/report';
import type { Group } from '../core/scraper/group';
import type { Warning } from '../core/scraper/page';
import { normalizeSpaces } from '../core/scraper/text';
import type { Thread } from '../core/scraper/thread';

/** A group and what is known about its threads so far */
export type GroupEntry = {
  group: Group;
  threads: Thread[];
  /** Threads that could not be read */
  warnings: Warning[];
  isLoading: boolean;
  /** Why the threads could not be loaded at all */
  error?: unknown;
};

/**
 * Finds the threads whose title contains the query. If the title of a group contains it, all of its threads are found.
 *
 * @returns Only groups with something to show. All of them if the query is empty
 */
export function searchThreads(entries: GroupEntry[], query: string): GroupEntry[] {
  const text = normalize(query);

  if (text === '') {
    return entries;
  }

  return entries.flatMap<GroupEntry>((entry) => {
    if (normalize(entry.group.title).includes(text)) {
      return [entry];
    }

    const threads = entry.threads.filter(({ title }) => normalize(title).includes(text));

    return threads.length > 0 ? [{ ...entry, threads }] : [];
  });
}

/** Puts together what to export, without groups in which nothing is selected */
export function createSelections(
  entries: GroupEntry[],
  selectedIds: ReadonlySet<number>,
): Selection[] {
  return entries
    .map<Selection>(({ group, threads }) => ({
      group,
      threads: threads.filter(({ id }) => selectedIds.has(id)),
    }))
    .filter(({ threads }) => threads.length > 0);
}

/**
 * Finds what is missing in the lists, but only where everything else was selected. Someone who selects a single thread
 * does not expect the others.
 *
 * @param groupWarnings Groups that could not be read
 */
export function findUnreadable(
  entries: GroupEntry[],
  groupWarnings: Warning[],
  selectedIds: ReadonlySet<number>,
  labels: Labels,
): Unreadable[] {
  const isSelected = ({ threads }: GroupEntry): boolean =>
    threads.every(({ id }) => selectedIds.has(id));
  const isEverythingSelected = entries.every((entry) => isSelected(entry));
  const unreadable = entries.flatMap<Unreadable>((entry) => {
    const { group, threads, warnings, error } = entry;

    // Without threads, the group itself could not be selected
    if (threads.length > 0 ? !isSelected(entry) : !isEverythingSelected) {
      return [];
    }

    return [
      ...(error ? [{ group, url: group.url, reason: describeError(error, labels) }] : []),
      ...warnings.map<Unreadable>(({ excerpt, pageUrl, reason }) => ({
        group,
        excerpt,
        url: pageUrl,
        reason,
      })),
    ];
  });

  return isEverythingSelected
    ? [
        ...groupWarnings.map<Unreadable>(({ excerpt, pageUrl, reason }) => ({
          excerpt,
          url: pageUrl,
          reason,
        })),
        ...unreadable,
      ]
    : unreadable;
}

function normalize(text: string): string {
  return normalizeSpaces(text).toLowerCase();
}
