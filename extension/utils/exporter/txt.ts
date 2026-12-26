import type { Group } from '../scraper/group';
import type { Result } from '../scraper/page';
import type { Post } from '../scraper/post';
import type { Thread } from '../scraper/thread';
import type { Labels } from './label';
import type { ContentOptions, HeadOptions } from './option';
import { convertToLines } from './plain-text';
import { createSubtitle } from './subtitle';

/** Old Windows programs only recognise this one */
const LINE_BREAK = '\r\n';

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
  const postLines = posts.map((post, index) => {
    const number = options.post.number ? `(${index + 1}/${posts.length})` : undefined;
    const subtitle = createSubtitle(post, options.post, labels, number);
    const text = convertToLines(post.content, {
      baseUrl: thread.url,
      images: options.images,
      labels,
    });

    // Two empty lines separate the posts
    return [...(subtitle ? [subtitle] : []), ...text, '', ''];
  });

  const lines = [
    ...(warnings.length > 0 ? [labels.missingPosts(warnings.length), ''] : []),
    ...createHead(group, options.group, labels),
    ...createHead(thread, options.thread, labels),
    ...(options.newestFirst ? postLines.toReversed() : postLines).flat(),
  ];

  return lines.join(LINE_BREAK).trimEnd() + LINE_BREAK;
}

function createHead(
  item: Group | Thread,
  options: HeadOptions | undefined,
  labels: Labels,
): string[] {
  if (!options) {
    return [];
  }

  const subtitle = createSubtitle(item, options, labels);

  return [
    item.title,
    ...(subtitle ? [subtitle] : []),
    ...(options.url ? [`URL: ${item.url}`] : []),
    '',
  ];
}
