import type { Group } from '../scraper/group';
import type { Result } from '../scraper/page';
import type { Post } from '../scraper/post';
import type { Thread } from '../scraper/thread';
import { createFooter } from './footer';
import styles from './html.css?raw';
import type { Labels } from './label';
import type { ContentOptions } from './option';
import { copySafely, type SavedImages } from './safe-html';
import { createSections } from './section';
import { createSubtitle } from './subtitle';

/** Second line of defence: even if a post contained code, browsers would not run it */
const SECURITY_POLICY =
  "script-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";

/**
 * Creates the content of an HTML file.
 *
 * @param posts Oldest first, with a warning for every post that could not be read
 * @param savedImages All other images keep their original address
 */
export function createHtml(
  group: Group,
  thread: Thread,
  { items: posts, warnings }: Result<Post>,
  options: ContentOptions,
  labels: Labels,
  savedImages: SavedImages,
): string {
  // Is never shown, so it neither loads images nor runs anything
  const page = document.implementation.createHTMLDocument(
    options.includeGroupAndThreadTitles ? thread.title : undefined,
  );

  /** Titles and names were written by other people too, so they must only be added as text */
  function createElement(name: string, text = ''): HTMLElement {
    const element = page.createElement(name);
    element.textContent = text;

    return element;
  }

  function createHead(item: Group | Thread, heading: string): HTMLElement[] {
    if (!options.includeGroupAndThreadTitles) {
      return [];
    }

    const elements = [createElement(heading, item.title)];
    const subtitle = createSubtitle(item, options, labels);

    if (subtitle) {
      elements.push(createElement('p', subtitle));
    }

    if (options.includeGroupAndThreadLinks) {
      const link = createElement('a', item.url.href);
      link.setAttribute('href', item.url.href);
      const line = createElement('p', 'URL: ');
      line.append(link);
      elements.push(line);
    }

    return elements;
  }

  const charset = createElement('meta');
  charset.setAttribute('charset', 'utf-8');
  const policy = createElement('meta');
  policy.setAttribute('http-equiv', 'Content-Security-Policy');
  policy.setAttribute('content', SECURITY_POLICY);
  page.head.prepend(charset, policy);
  // The frame shows where a post ends. With crafted HTML, someone can still imitate another post, but not run code.
  // `overflow` cuts off what would cover other posts, for example text with a huge border. Wide tables can be scrolled.
  page.head.append(createElement('style', styles));

  const elements = [
    ...(warnings.length > 0 ? [createElement('p', labels.missingPosts(warnings.length))] : []),
    ...createHead(group, 'h3'),
    ...createHead(thread, 'h2'),
  ];

  for (const { subtitle, content } of createSections(posts, options, labels)) {
    const post = createElement('div');
    post.className = 'post';

    if (subtitle) {
      post.append(createElement('h4', subtitle));
    }

    const safeContent = createElement('div');
    safeContent.className = 'content';
    safeContent.append(
      copySafely(content, page, {
        baseUrl: thread.url,
        includeImages: options.imageHandling !== 'leaveOut',
        savedImages,
        labels,
      }),
    );
    post.append(safeContent);
    elements.push(post);
  }

  elements.push(createElement('footer', createFooter(labels)));

  for (const element of elements) {
    page.body.append(element, '\n');
  }

  return `<!DOCTYPE html>\n${page.documentElement.outerHTML}\n`;
}
