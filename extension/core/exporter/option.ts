/**
 * - `leaveOut`: files do not mention images
 * - `link`: HTML files load images from their original address, and other files contain a link
 * - `downloadFromForum`: images of the forum and of Yooco are downloaded. All others are linked
 * - `downloadAll`: images of other websites are downloaded as well
 */
export type ImageHandling = 'leaveOut' | 'link' | 'downloadFromForum' | 'downloadAll';

/** What exported files contain, regardless of their format */
export type ContentOptions = {
  /** Without them, files do not mention group and thread at all, not even their usernames, dates and links */
  includeGroupAndThreadTitles: boolean;
  includeUsernames: boolean;
  includeDates: boolean;
  includeGroupAndThreadLinks: boolean;
  includeNumbersAbovePosts: boolean;
  imageHandling: ImageHandling;
  showNewestPostsFirst: boolean;
};

/** Which files an export contains. At least one of the formats is needed */
export type FileOptions = {
  createHtmlFiles: boolean;
  createDocxFiles: boolean;
  createTxtFiles: boolean;
  /** Whether the images of a thread get their own folder. Otherwise, they are next to its file */
  useImageFolder: boolean;
};

export type ExportOptions = ContentOptions &
  FileOptions & {
    /** Whether every group gets its own folder. Otherwise, the file names start with the group */
    useGroupFolders: boolean;
  };
