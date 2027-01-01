import { TemporaryError } from '../../core/connection/error';
import { load } from '../../core/connection/load';
import { getErrorMessage } from '../../core/error-message';
import type { LoadRequest, LoadResponse } from './message';

/** Chrome's limit for messages is 64 MiB, and Base64 needs a third more space. An answer above it would get lost */
const MAX_SIZE = 45 * 1024 * 1024;

/** Runs in the forum tab. Loads a page or image of the forum with the login of the user */
export async function answer({ url }: LoadRequest): Promise<LoadResponse> {
  try {
    // Without `same-origin`, a redirect could lead to another website
    const file = await load(url, { cache: 'no-store', mode: 'same-origin' });
    const { size } = file.content;

    if (size > MAX_SIZE) {
      throw new Error(`The file is too large (${Math.round(size / 1024 / 1024)} MB)`);
    }

    const bytes = new Uint8Array(await file.content.arrayBuffer());

    return { ...file, isLoaded: true, content: bytes.toBase64() };
  } catch (error) {
    return {
      isLoaded: false,
      reason: getErrorMessage(error),
      isTemporary: error instanceof TemporaryError,
    };
  }
}
