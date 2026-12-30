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
  { failed, incomplete, unreadable, stop }: Omit<ExportResult, 'zip' | 'exportedCount'>,
  labels: Labels,
): string | undefined {
  const sections = [
    createSection(
      stop ? `${describeStop(stop, labels)} ${labels.missingThreads(stop.threads.length)}` : '',
      stop?.threads.map<string>(({ group, thread }) => `- ${describe(group, thread)}`) ?? [],
    ),
    createSection(
      labels.unreadable,
      unreadable.map<string>(
        (missing) => `- ${describeUnreadable(missing, labels)} (${missing.url}): ${missing.reason}`,
      ),
    ),
    createSection(
      labels.failedThreads,
      failed.map<string>(({ group, thread, reason }) => `- ${describe(group, thread)}: ${reason}`),
    ),
    createSection(
      labels.incompleteThreads,
      incomplete.flatMap<string>(({ group, thread, warnings, missingImages }) => [
        `- ${describe(group, thread)}`,
        ...warnings.map<string>(
          ({ excerpt, pageUrl, reason }) =>
            `  - ${labels.post} ${labels.quote(excerpt)} ${labels.at} ${pageUrl}: ${reason}`,
        ),
        ...missingImages.map<string>(
          ({ url, reason }) => `  - ${labels.image} ${labels.at} ${url}: ${reason}`,
        ),
      ]),
    ),
  ].flat<string[][]>();

  return sections.length > 0
    ? [labels.incompleteExport, '', ...sections].join(LINE_BREAK).trimEnd() + LINE_BREAK
    : undefined;
}

/** Explains why an export ended early */
export function describeStop({ error }: NonNullable<ExportResult['stop']>, labels: Labels): string {
  return error ? describeError(error, labels) : labels.cancelled;
}

export function describeUnreadable({ group, excerpt }: Unreadable, labels: Labels): string {
  return [group?.title, excerpt && labels.quote(excerpt)].filter(Boolean).join(': ');
}

function createSection(title: string, lines: string[]): string[] {
  return lines.length > 0 ? [title, ...lines, ''] : [];
}

function describe(group: Group, thread: Thread): string {
  return `${group.title}: ${thread.title} (${thread.url})`;
}
