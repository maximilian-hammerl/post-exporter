import type { Group } from '../scraper/group';
import type { Result } from '../scraper/page';
import type { Post } from '../scraper/post';
import type { Thread } from '../scraper/thread';
import type { Labels } from './label';
import type { ContentOptions, HeadOptions } from './option';
import { copySafely, type SavedImages } from './safe-html';
import { createSections } from './section';
import { createSubtitle } from './subtitle';

/** Second line of defence: even if a post contained code, browsers would not run it */
const SECURITY_POLICY =
  "script-src 'none'; object-src 'none'; frame-src 'none'; base-uri 'none'; form-action 'none'";

/**
 * The frame shows where a post ends. With crafted HTML, someone can still imitate another post, but not run code.
 * `overflow` cuts off what would cover other posts, for example text with a huge border. Wide tables can be scrolled.
 */
const STYLES = `
img { max-width: 100%; object-fit: contain; }
.post { margin-bottom: 1em; padding: 1em; border: 1px solid #ccc; }
.post > h4 { margin-top: 0; }
.content { overflow: auto hidden; }
.quote, .code { margin: 0.5em 0; padding: 0.5em 1em; border-left: 3px solid #ccc; background: #f5f5f5; }
.code { font-family: monospace; white-space: pre-wrap; }
`;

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
  savedImages: SavedImages = new Map(),
): string {
  // Is never shown, so it neither loads images nor runs anything
  const page = document.implementation.createHTMLDocument(thread.title);

  /** Titles and names were written by other people too, so they must only be added as text */
  function createElement(name: string, text = ''): HTMLElement {
    const element = page.createElement(name);
    element.textContent = text;

    return element;
  }

  function createHead(
    item: Group | Thread,
    heading: string,
    include: HeadOptions | undefined,
  ): HTMLElement[] {
    if (!include) {
      return [];
    }

    const elements = [createElement(heading, item.title)];
    const subtitle = createSubtitle(item, include, labels);

    if (subtitle) {
      elements.push(createElement('p', subtitle));
    }

    if (include.url) {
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
  page.head.append(createElement('style', STYLES));

  const elements = [
    ...(warnings.length > 0 ? [createElement('p', labels.missingPosts(warnings.length))] : []),
    ...createHead(group, 'h3', options.group),
    ...createHead(thread, 'h2', options.thread),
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
        images: options.images,
        savedImages,
        labels,
      }),
    );
    post.append(safeContent);
    elements.push(post);
  }

  for (const element of elements) {
    page.body.append(element, '\n');
  }

  return `<!DOCTYPE html>\n${page.documentElement.outerHTML}\n`;
}
