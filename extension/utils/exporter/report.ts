import { describeError } from '../describe-error';
import type { Group } from '../scraper/group';
import type { Thread } from '../scraper/thread';
import type { ExportResult } from './export';
import type { Labels } from './label';
import { LINE_BREAK } from './txt';

/** A group or thread that is missing in the lists, so that nobody could select it */
export type Unreadable = {
  /** Missing if the group itself could not be read */
  group?: Group;
  /** Beginning of the text in the list. Missing if the threads of the group could not be loaded at all */
  excerpt?: string;
  url: URL;
  reason: string;
};

/** Lists everything that is missing in the ZIP file. Returns nothing if it is complete */
export function createReport(
  { failed, incomplete, stop }: Pick<ExportResult, 'failed' | 'incomplete' | 'stop'>,
  unreadable: Unreadable[],
  labels: Labels,
): string | undefined {
  const sections = [
    createSection(
      stop ? `${describeError(stop.error, labels)} ${labels.stopped}` : '',
      stop?.threads.map(({ group, thread }) => `- ${describe(group, thread)}`) ?? [],
    ),
    createSection(
      labels.unreadable,
      unreadable.map(({ group, excerpt, url, reason }) => {
        const names = [group?.title, excerpt && `"${excerpt}"`].filter(Boolean);

        return `- ${names.join(': ')} (${url}): ${reason}`;
      }),
    ),
    createSection(
      labels.failedThreads,
      failed.map(({ group, thread, reason }) => `- ${describe(group, thread)}: ${reason}`),
    ),
    createSection(
      labels.incompleteThreads,
      incomplete.flatMap(({ group, thread, warnings, missingImages }) => [
        `- ${describe(group, thread)}`,
        ...warnings.map(
          ({ excerpt, pageUrl, reason }) =>
            `  - ${labels.post} "${excerpt}" ${labels.at} ${pageUrl}: ${reason}`,
        ),
        ...missingImages.map(
          ({ url, reason }) => `  - ${labels.image} ${labels.at} ${url}: ${reason}`,
        ),
      ]),
    ),
  ].flat();

  return sections.length > 0
    ? [labels.incompleteExport, '', ...sections].join(LINE_BREAK).trimEnd() + LINE_BREAK
    : undefined;
}

function createSection(title: string, lines: string[]): string[] {
  return lines.length > 0 ? [title, ...lines, ''] : [];
}

function describe(group: Group, thread: Thread): string {
  return `${group.title}: ${thread.title} (${thread.url})`;
}
