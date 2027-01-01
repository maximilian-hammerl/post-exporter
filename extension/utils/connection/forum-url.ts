import { NoForumError } from '../../core/connection/error';

/**
 * Reads the address of the tab in which the user clicked the icon.
 *
 * @param address Empty if the browser does not tell it, which happens on its own pages
 */
export function parseForumUrl(address: string): URL {
  const url = URL.canParse(address) ? new URL(address) : undefined;

  if (!url || !/^https?:$/.test(url.protocol)) {
    throw new NoForumError();
  }

  return url;
}
