import type { Group } from '../scraper/group';
import type { Result } from '../scraper/page';
import type { Post } from '../scraper/post';
import type { Thread } from '../scraper/thread';
import { createFooter } from './footer';
import type { Labels } from './label';
import type { ContentOptions } from './option';
import { convertToLines } from './plain-text';
import { createSections } from './section';
import { createSubtitle } from './subtitle';

/** Old Windows programs only recognise this one */
export const LINE_BREAK = '\r\n';

/**
 * Creates the content of a TXT file.
 *
 * @param posts Oldest first, with a warning for every post that could not be read
 */
export function createTxt(
  group: Group,
  thread: Thread,
  { items: posts, warnings }: Result<Post>,
  options: ContentOptions,
  labels: Labels,
): string {
  const postLines = createSections(posts, options, labels).map<string[]>(
    ({ subtitle, content }) => {
      const text = convertToLines(content, {
        baseUrl: thread.url,
        includeImages: options.imageHandling !== 'leaveOut',
        labels,
      });

      // Two empty lines separate the posts
      return [...(subtitle ? [subtitle] : []), ...text, '', ''];
    },
  );

  const lines = [
    ...(warnings.length > 0 ? [labels.missingPosts(warnings.length), ''] : []),
    ...createHead(group, options, labels),
    ...createHead(thread, options, labels),
    ...postLines.flat<string[][]>(),
    createFooter(labels),
    '',
  ];

  return lines.join(LINE_BREAK);
}

function createHead(item: Group | Thread, options: ContentOptions, labels: Labels): string[] {
  if (!options.includeGroupAndThreadTitles) {
    return [];
  }

  const subtitle = createSubtitle(item, options, labels);

  return [
    item.title,
    ...(subtitle ? [subtitle] : []),
    ...(options.includeGroupAndThreadLinks ? [`URL: ${item.url}`] : []),
    '',
  ];
}
