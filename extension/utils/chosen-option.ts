import { storage } from 'wxt/utils/storage';
import type { ContentOptions, FileOptions } from '../core/exporter/option';

/** The options that users can change */
export type ChosenOptions = ContentOptions &
  Pick<FileOptions, 'createHtmlFiles' | 'createDocxFiles' | 'createTxtFiles'>;

/** Remembers the options for the next export */
export const optionStorage = storage.defineItem<ChosenOptions>('local:exportOptions', {
  fallback: {
    createHtmlFiles: true,
    createDocxFiles: false,
    createTxtFiles: false,
    imageHandling: 'downloadFromForum',
    includeGroupAndThreadTitles: true,
    includeUsernames: true,
    includeDates: true,
    includeGroupAndThreadLinks: true,
    includeNumbersAbovePosts: true,
    showNewestPostsFirst: false,
  },
});
