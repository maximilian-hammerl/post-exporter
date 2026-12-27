import { getErrorMessage } from '../error-message';
import { logProblem } from '../problem-report';
import { ForumError, NotLoggedInError, UnexpectedPageError } from './error';
import { normalizeSpaces } from './text';

export type Page = {
  document: Document;
  /** Address after redirects, because links on the page are relative to it */
  url: URL;
};

/**
 * Has to bypass the cache of the browser (`cache: 'no-store'`). Otherwise it can return a page from before the user
 * logged in, although Yooco forbids storing pages.
 */
export type LoadPage = (url: URL) => Promise<Page>;

/** Something on a page that was skipped, because it could not be read */
export type Warning = {
  reason: string;
  /** Beginning of the skipped text, so that users can recognise what is missing */
  excerpt: string;
  pageUrl: URL;
};

export type Result<Item> = {
  items: Item[];
  warnings: Warning[];
};

/** How the pages of a list are linked */
export type Navigation = {
  /** Selector for the links to other pages. Has to be specific, because "»" also appears elsewhere */
  links: string;
  /** Path of all pages except the first */
  path: string;
  /** ID of the thread. Only posts need it, because only they can contain page links */
  id?: number;
};

const EXCERPT_LENGTH = 100;

/** Loads a page and makes sure that it is not a login form or an error */
export async function openPage(url: URL, loadPage: LoadPage): Promise<Page> {
  const page = await loadPage(url);

  // Yooco answers with status 200 in both cases. The header can contain a login form as well, even on public pages
  if (page.document.querySelector<Element>('#content form[action$="/login.do"]')) {
    throw new NotLoggedInError(page.url);
  }

  const heading = page.document.querySelector<Element>('#content > h1');
  const reason = page.document.querySelector<Element>('#content > pre');

  if (/^(Fehler|Error)$/.test(heading?.textContent.trim() ?? '') && reason) {
    throw new ForumError(page.url, normalizeSpaces(reason.textContent));
  }

  return page;
}

/**
 * Loads a page and all pages after it, and reads the items of each.
 *
 * @param parse Reads the items of one page. Has to fail on other pages, for example about maintenance, because they must
 *   not look like the end of the list
 */
export async function loadItems<Item extends { id: number }>(
  firstUrl: URL,
  loadPage: LoadPage,
  parse: (page: Document, pageUrl: URL) => Result<Item>,
  navigation: Navigation,
): Promise<Result<Item>> {
  // An item can move to the next page while the pages are loading, and would then appear twice
  const items = new Map<number, Item>();
  const warnings: Warning[] = [];
  let hasMoved = false;
  let url: URL | undefined = firstUrl;

  for (let pageNumber = 1; url; pageNumber++) {
    const page: Page = await openPage(url, loadPage);
    const result = parse(page.document, page.url);

    // The last page can disappear while the pages are loading. Yooco then shows an empty page, which can link to yet
    // another page, and so on
    if (result.items.length === 0 && result.warnings.length === 0) {
      break;
    }

    for (const item of result.items) {
      hasMoved ||= items.has(item.id);
      items.set(item.id, item);
    }

    warnings.push(...result.warnings);
    url = findNextUrl(page, navigation, pageNumber + 1);
  }

  // A new reply moves its thread to the first page, which was already read, and other threads to the next page
  if (hasMoved) {
    const page = await openPage(firstUrl, loadPage);

    for (const item of parse(page.document, page.url).items) {
      items.set(item.id, item);
    }
  }

  return { items: [...items.values()], warnings };
}

/** Reads one item per element. Unreadable ones cause a warning, so that the others are not lost */
export function parseElements<Item>(
  elements: Iterable<Element>,
  pageUrl: URL,
  parse: (element: Element) => Item,
): Result<Item> {
  const items: Item[] = [];
  const warnings: Warning[] = [];

  for (const element of elements) {
    try {
      items.push(parse(element));
    } catch (error) {
      logProblem(error, pageUrl);
      warnings.push({
        reason: getErrorMessage(error),
        excerpt: normalizeSpaces(element.textContent).slice(0, EXCERPT_LENGTH),
        pageUrl,
      });
    }
  }

  return { items, warnings };
}

/**
 * Finds the "»" link, which the last page does not have.
 *
 * Posts can contain any link, and the user is logged in when it is loaded. So the address has to be the expected one.
 */
function findNextUrl(page: Page, navigation: Navigation, nextNumber: number): URL | undefined {
  const links = [...page.document.querySelectorAll<Element>(navigation.links)].filter(
    ({ textContent }) => textContent.trim() === '»',
  );
  const link = links.find(
    ({ parentElement }) => !parentElement?.closest<Element>('.forum_postbody_content'),
  );

  // If a tag in the last post was not closed, the link is inside that post
  if (!link) {
    const nextUrl = new URL(`${navigation.path}?id=${navigation.id}&p=${nextNumber}`, page.url);

    return links.some((nested) => getUrl(nested, page)?.href === nextUrl.href)
      ? nextUrl
      : undefined;
  }

  const url = getUrl(link, page);

  if (
    url?.origin !== page.url.origin ||
    url.pathname !== navigation.path ||
    url.searchParams.get('p') !== String(nextNumber)
  ) {
    // Ending here instead would look as if everything had been loaded
    throw new UnexpectedPageError(page.url, `a valid link to page ${nextNumber}`);
  }

  return url;
}

function getUrl(link: Element, page: Page): URL | undefined {
  const address = link.getAttribute('href') ?? '';

  return URL.canParse(address, page.url) ? new URL(address, page.url) : undefined;
}
