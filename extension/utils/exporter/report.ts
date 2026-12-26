import type { ExportResult } from './export';
import type { Labels } from './label';
import type { Group } from '../scraper/group';
import type { Thread } from '../scraper/thread';
import { LINE_BREAK } from './txt';

/** Lists everything that is missing in the ZIP file. Returns nothing if it is complete */
export function createReport(
  { failed, incomplete, stop }: Pick<ExportResult, 'failed' | 'incomplete' | 'stop'>,
  labels: Labels,
): string | undefined {
  const sections = [
    createSection(
      stop ? labels.stopped(stop.error.message) : '',
      stop?.threads.map(({ group, thread }) => `- ${describe(group, thread)}`) ?? [],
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
