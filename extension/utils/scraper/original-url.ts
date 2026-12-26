/**
 * Finds the address of the original Yooco page.
 *
 * Some forums have a design of their own, whose pages load an original page and display it differently. They have
 * different names, but always contain the original address: `/gruppenforum?u=%2Fforum%2Ftest-1-t.html` shows
 * `/forum/test-1-t.html`. Other addresses are already original.
 */
export function findOriginalUrl(url: URL): URL {
  const path = url.searchParams.get('u');
  const originalUrl = new URL(path?.startsWith('/forum/') ? path : url, url);
  // Only marks a position on the page
  originalUrl.hash = '';

  return originalUrl;
}
