/** In milliseconds. Long enough for large images with a slow connection */
export const TIMEOUT = 120_000;

/** Loads a file. Fails if the server reports an error or takes too long */
export async function load(url: URL | string, options: RequestInit): Promise<Response> {
  const response = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT) });

  if (!response.ok) {
    throw new Error(`The server answered with status ${response.status}`);
  }

  return response;
}
