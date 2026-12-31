import {
  ForumTabError,
  ForumUnreachableError,
  GroupListError,
  ImagePermissionError,
  ImageServerError,
  NoForumError,
  TemporaryError,
} from './connection/error';
import { getErrorMessage } from './error-message';
import type { Labels } from './exporter/label';
import { ForumError, NotLoggedInError, UnexpectedPageError } from './scraper/error';

/* oxlint-disable eslint/curly -- One line per error is easier to compare */
/** Explains an error to users. Technical details stay in English, because they are for developers */
export function describeError(error: unknown, labels: Labels): string {
  const message = getErrorMessage(error);

  if (error instanceof NotLoggedInError) return labels.notLoggedIn;
  if (error instanceof NoForumError) return labels.noForum;
  if (error instanceof GroupListError) return labels.groupsFailed(message);
  if (error instanceof ForumTabError) return labels.forumTabLost;
  if (error instanceof ForumUnreachableError) return labels.forumUnreachable;
  if (error instanceof ImagePermissionError) return labels.noImagePermission(error.url.hostname);
  if (error instanceof ImageServerError) return labels.noImageServer(error.url.hostname);
  if (error instanceof TemporaryError) return labels.loadingFailed(message);
  if (error instanceof UnexpectedPageError) return labels.unexpectedPage(message);
  // The forum explains it itself
  if (error instanceof ForumError) return error.reason;

  return message;
}
