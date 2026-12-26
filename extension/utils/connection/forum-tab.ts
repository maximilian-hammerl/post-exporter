import { load } from './load';
import type { LoadRequest, LoadResponse } from './message';

/** Chrome's limit for messages is 64 MiB, and Base64 needs a third more space. An answer above it would get lost */
const MAX_SIZE = 45 * 1024 * 1024;

/** Runs in the forum tab. Loads a page or image of the forum with the login of the user */
export async function answer({ url }: LoadRequest): Promise<LoadResponse> {
  try {
    // Without `same-origin`, a redirect could lead to another website
    const response = await load(url, { cache: 'no-store', mode: 'same-origin' });
    const content = await response.blob();

    if (content.size > MAX_SIZE) {
      throw new Error(`The file is too large (${Math.round(content.size / 1024 / 1024)} MB)`);
    }

    return {
      isLoaded: true,
      url: response.url,
      contentType: response.headers.get('content-type') ?? '',
      content: await encode(content),
    };
  } catch (error) {
    return { isLoaded: false, reason: error instanceof Error ? error.message : String(error) };
  }
}

/** Encodes as Base64 */
function encode(content: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => {
      // Looks like `data:image/png;base64,iVBORw0…`
      const dataUrl = String(reader.result);
      resolve(dataUrl.slice(dataUrl.indexOf(',') + 1));
    });
    reader.addEventListener('error', () => reject(reader.error));
    reader.readAsDataURL(content);
  });
}
