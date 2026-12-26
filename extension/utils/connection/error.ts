/** The user clicked the icon on a page that cannot be a forum, for example one of the browser itself */
export class NoForumError extends Error {
  override name = 'NoForumError';

  constructor() {
    super('This page is not a forum. Open your forum and click the icon there');
  }
}

/** The forum tab was closed, reloaded, frozen or left the forum, or the browser does not allow access to it */
export class ForumTabError extends Error {
  override name = 'ForumTabError';

  constructor(options?: ErrorOptions) {
    super('No connection to the forum tab', options);
  }
}

/** The user has not allowed access to Yooco's image servers */
export class ImagePermissionError extends Error {
  override name = 'ImagePermissionError';

  constructor(readonly url: URL) {
    super(`No permission to load images from "${url.hostname}"`);
  }
}
