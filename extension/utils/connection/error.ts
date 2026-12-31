import { NotLoggedInError } from '../scraper/error';

/** The user clicked the icon on a page that cannot be a forum, for example one of the browser itself */
export class NoForumError extends Error {
  override name = 'NoForumError';

  constructor() {
    super('This page is not a forum. Open your forum and click the icon there');
  }
}

/** The list of groups could not be loaded, possibly because the user clicked the icon on another website */
export class GroupListError extends Error {
  override name = 'GroupListError';
}

/** Loading a file failed, but could work later, for example because the internet connection was lost for a moment */
export class TemporaryError extends Error {
  override name = 'TemporaryError';
}

/** Nothing more can be loaded from the forum */
// oxlint-disable-next-line unicorn/custom-error-definition -- Only the classes below are thrown, and have names
export abstract class ConnectionLostError extends Error {}

/** The forum tab was closed, reloaded, frozen or left the forum, or the browser does not allow access to it */
export class ForumTabError extends ConnectionLostError {
  override name = 'ForumTabError';

  constructor(options?: ErrorOptions) {
    super('No connection to the forum tab', options);
  }
}

/** The forum did not answer for a while, although the forum tab works */
export class ForumUnreachableError extends ConnectionLostError {
  override name = 'ForumUnreachableError';

  constructor() {
    super('The forum cannot be reached');
  }
}

/** The user has not allowed access to Yooco's image servers */
export class ImagePermissionError extends Error {
  override name = 'ImagePermissionError';

  constructor(readonly url: URL) {
    super(`No permission to load images from "${url.hostname}"`);
  }
}

/** The server of an image has not worked for a while, so the image was skipped */
export class ImageServerError extends Error {
  override name = 'ImageServerError';

  constructor(readonly url: URL) {
    super(`Skipped, because "${url.hostname}" cannot be reached`);
  }
}

/** Further requests to the forum would fail as well, until the user does something about it */
export type FatalError = ConnectionLostError | NotLoggedInError;

export function isFatalError(error: unknown): error is FatalError {
  return error instanceof ConnectionLostError || error instanceof NotLoggedInError;
}
