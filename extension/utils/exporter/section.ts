import type { Post } from '../scraper/post';
import type { Labels } from './label';
import type { ContentOptions } from './option';
import { createSubtitle } from './subtitle';

/** A post as it appears in a file */
export type Section = {
  subtitle: string | undefined;
  content: HTMLElement;
};

/**
 * Numbers the posts and puts them in the requested order.
 *
 * @param posts Oldest first
 */
export function createSections(posts: Post[], options: ContentOptions, labels: Labels): Section[] {
  const sections = posts.map<Section>((post, index) => {
    const number = options.includeNumbersAbovePosts ? `(${index + 1}/${posts.length})` : undefined;

    return {
      subtitle: createSubtitle(post, options, labels, number),
      content: post.content,
    };
  });

  return options.showNewestPostsFirst ? sections.toReversed() : sections;
}
