/** Makes an address complete, so that it also works outside the forum */
export function resolveAddress(address: string, baseUrl: URL): string {
  return URL.canParse(address, baseUrl) ? new URL(address, baseUrl).href : address;
}

/** Finds where a link leads to. Leaves out addresses that could run code and those within the same page */
export function findLinkAddress(link: Element, baseUrl: URL): string | undefined {
  const target = link.getAttribute('href')?.trim() ?? '';

  if (target === '' || target.startsWith('#')) {
    return undefined;
  }

  const address = resolveAddress(target, baseUrl);

  return /^(https?|mailto):/.test(address) ? address : undefined;
}

/** Finds the address of a link if its text and images do not already show it */
export function findHiddenAddress(link: Element, baseUrl: URL): string | undefined {
  const address = findLinkAddress(link, baseUrl);
  const text = link.textContent.trim();
  const image = link.querySelector<HTMLImageElement>('img');

  // Nobody can see links without content
  if (!address || (text === '' && !image)) {
    return undefined;
  }

  const isImageAddress =
    image && resolveAddress(image.getAttribute('src') ?? '', baseUrl) === address;
  // The original can contain special characters such as "ü", which are encoded in the address
  const isInText = [link.getAttribute('href')?.trim() ?? '', address].some(
    (shown) => URL.canParse(shown) && text.includes(shorten(shown)),
  );

  return isImageAddress || isInText ? undefined : address;
}

/** Removes what people often leave out, for example `https://www.` */
function shorten(address: string): string {
  return address.replace(/^(https?:\/\/(www\.)?|mailto:)/, '').replace(/\/$/, '');
}
