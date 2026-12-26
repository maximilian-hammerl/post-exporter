export type Page = {
  document: Document;
  /** Address after redirects, because links on the page are relative to it */
  url: URL;
};

export type LoadPage = (url: URL) => Promise<Page>;

/**
 * Loads a page and all pages after it, and reads the items of each.
 *
 * @param parse Reads the items of one page
 * @param navigation Selector for the links to other pages. Has to be specific, because "»" also appears elsewhere
 */
export async function loadItems<Item extends { id: number }>(
  firstUrl: URL,
  loadPage: LoadPage,
  parse: (page: Document, pageUrl: URL) => Item[],
  navigation: string,
): Promise<Item[]> {
  // An item can move to the next page while the pages are loading, and would then appear twice
  const items = new Map<number, Item>();
  // Contains text, because two `URL` objects are never the same, even with the same address
  const visited = new Set<string>();
  let url: URL | undefined = firstUrl;

  while (url) {
    if (visited.has(url.href)) {
      throw new Error(`Page links lead back to "${url}"`);
    }

    visited.add(url.href);
    const page: Page = await loadPage(url);

    for (const item of parse(page.document, page.url)) {
      items.set(item.id, item);
    }

    url = findNextUrl(page, navigation);
  }

  return [...items.values()];
}

/** The last page has no "»" link */
function findNextUrl(page: Page, navigation: string): URL | undefined {
  const links = page.document.querySelectorAll(navigation);
  const path = [...links].find((link) => link.textContent.trim() === '»')?.getAttribute('href');

  return path ? new URL(path, page.url) : undefined;
}
