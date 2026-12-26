import { ForumError, NotLoggedInError } from './error';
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

const EXCERPT_LENGTH = 100;

/** Loads a page and makes sure that it is not a login form or an error */
export async function openPage(url: URL, loadPage: LoadPage): Promise<Page> {
  const page = await loadPage(url);

  // Yooco answers with status 200 in both cases. The header can contain a login form as well, even on public pages
  if (page.document.querySelector('#content form[action$="/login.do"]')) {
    throw new NotLoggedInError(page.url);
  }

  const heading = page.document.querySelector('#content > h1');
  const reason = page.document.querySelector('#content > pre');

  if (heading?.textContent.trim() === 'Fehler' && reason) {
    throw new ForumError(page.url, normalizeSpaces(reason.textContent));
  }

  return page;
}

/**
 * Loads a page and all pages after it, and reads the items of each.
 *
 * @param parse Reads the items of one page
 * @param navigation Selector for the links to other pages. Has to be specific, because "»" also appears elsewhere
 */
export async function loadItems<Item extends { id: number }>(
  firstUrl: URL,
  loadPage: LoadPage,
  parse: (page: Document, pageUrl: URL) => Result<Item>,
  navigation: string,
): Promise<Result<Item>> {
  // An item can move to the next page while the pages are loading, and would then appear twice
  const items = new Map<number, Item>();
  const warnings: Warning[] = [];
  // Contains text, because two `URL` objects are never the same, even with the same address
  const visited = new Set<string>();
  let url: URL | undefined = firstUrl;

  while (url) {
    if (visited.has(url.href)) {
      throw new Error(`Page links lead back to "${url}"`);
    }

    visited.add(url.href);
    const page: Page = await openPage(url, loadPage);
    const result = parse(page.document, page.url);

    for (const item of result.items) {
      items.set(item.id, item);
    }

    warnings.push(...result.warnings);
    url = findNextUrl(page, navigation);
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
      warnings.push({
        reason: error instanceof Error ? error.message : String(error),
        excerpt: normalizeSpaces(element.textContent).slice(0, EXCERPT_LENGTH),
        pageUrl,
      });
    }
  }

  return { items, warnings };
}

/** The last page has no "»" link */
function findNextUrl(page: Page, navigation: string): URL | undefined {
  const links = page.document.querySelectorAll(navigation);
  const path = [...links].find((link) => link.textContent.trim() === '»')?.getAttribute('href');

  return path ? new URL(path, page.url) : undefined;
}
