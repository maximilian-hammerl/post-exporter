import { type AuthorAndDate, parseAuthorAndDate } from './author-and-date';
import { UnexpectedPageError } from './error';
import { type LoadPage, loadItems, type Navigation, parseElements, type Result } from './page';
import type { Thread } from './thread';

export type Post = AuthorAndDate & {
  id: number;
  /** Contains what the author wrote, without the signature. Written by other people, so never add it to a live page */
  content: HTMLElement;
};

const CONTENT = '.forum_postbody_content';

const NAVIGATION: Navigation = {
  links: 'div.pagesBar > a',
  path: '/forum/show_thread.html',
};

/** Loads all posts of a thread, oldest first. Forums can be set to show the newest first instead */
export async function loadPosts(thread: Thread, loadPage: LoadPage): Promise<Result<Post>> {
  const navigation = { ...NAVIGATION, id: thread.id };
  const { items, warnings } = await loadItems<Post>(thread.url, loadPage, parsePosts, navigation);

  // Every thread has at least one post
  if (items.length === 0 && warnings.length === 0) {
    throw new UnexpectedPageError(thread.url, 'any posts');
  }

  return { items: items.toSorted((first, second) => first.id - second.id), warnings };
}

/** Reads the posts of one page of a thread, in the order of the page */
export function parsePosts(page: Document, pageUrl: URL): Result<Post> {
  const elements = page.querySelectorAll<Element>(
    'div.forum_postbody > div.forum_postbody_content',
  );

  // Every page of a thread has this heading, even an empty one. The headings of messages have no class
  if (elements.length === 0 && !page.querySelector<Element>('#content > h1.left')) {
    throw new UnexpectedPageError(pageUrl, 'the thread');
  }

  return parseElements<Post>(elements, pageUrl, parsePost);
}

function parsePost(element: Element): Post {
  // Either someone copied a post into their own, or a tag that was not closed in the previous post contains this one
  if (element.parentElement?.closest<Element>(CONTENT)) {
    throw new Error('Cannot tell if a post inside another post is real');
  }

  const heading = element.querySelector<Element>(':scope > h2');
  const info = element.querySelector<Element>(':scope > h2 ~ span.forum_postbody_small');

  if (!heading || !info) {
    throw new Error('Cannot read a post without heading or author');
  }

  return {
    id: parseId(heading),
    ...parseAuthorAndDate(info.textContent),
    content: copyContent(element, info),
  };
}

/** The heading links to the post itself, for example `das_alte_haus-1001-t.html#1005` */
function parseId(heading: Element): number {
  const link = heading.querySelector<HTMLAnchorElement>('a')?.getAttribute('href') ?? '';
  const id = /#(\d+)$/.exec(link)?.[1];

  if (!id) {
    throw new Error(`Cannot read the ID of a post from "${link}"`);
  }

  return Number(id);
}

/**
 * Copies everything between author and signature, including text and images that are not nested in another element.
 * Signatures often continue in elements after the one marked as signature, so nothing after it belongs to the post.
 * Copied text can contain signatures of others, so only the last one counts, and none in a quote.
 */
function copyContent(element: Element, info: Element): HTMLElement {
  // Is nested deeper if a tag in the post was not closed. Copied posts can contain signatures of their own
  const signature = [...element.querySelectorAll<Element>('.signature:not(.quote *)')].findLast(
    (candidate) => candidate.closest<Element>(CONTENT) === element,
  );
  const range = element.ownerDocument.createRange();
  range.selectNodeContents(element);
  range.setStartAfter(info);

  if (signature) {
    range.setEndBefore(signature);
  }

  const content = element.ownerDocument.createElement<'div'>('div');
  content.append(range.cloneContents());

  return content;
}
