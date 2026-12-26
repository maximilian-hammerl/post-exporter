/** The forum shows its login form instead of the page */
export class NotLoggedInError extends Error {
  override name = 'NotLoggedInError';

  constructor(readonly url: URL) {
    super(`Not logged in, so the forum does not show "${url}"`);
  }
}

/** The forum shows an error instead of the page, for example because a thread was deleted */
export class ForumError extends Error {
  override name = 'ForumError';

  /** @param reason What the forum says, in the language of the forum */
  constructor(
    readonly url: URL,
    readonly reason: string,
  ) {
    super(`The forum does not show "${url}": ${reason}`);
  }
}

/** The page looks different than expected, probably because Yooco changed it */
export class UnexpectedPageError extends Error {
  override name = 'UnexpectedPageError';

  /** @param missing What should have been on the page */
  constructor(
    readonly url: URL,
    readonly missing: string,
  ) {
    super(`Cannot find ${missing} on "${url}"`);
  }
}
