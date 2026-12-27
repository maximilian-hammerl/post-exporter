export type HeadOptions = {
  author: boolean;
  postedAt: boolean;
  url: boolean;
};

/** What exported files contain, regardless of their format */
export type ContentOptions = {
  /** Without it, files do not mention the group */
  group?: HeadOptions;
  /** Without it, files do not mention the thread */
  thread?: HeadOptions;
  post: {
    number: boolean;
    author: boolean;
    postedAt: boolean;
  };
  images: boolean;
  newestFirst: boolean;
};

/** Which files an export contains. At least one of the formats is needed */
export type FileOptions = {
  html: boolean;
  docx: boolean;
  txt: boolean;
  /** Without it, HTML files load the images from the forum, and Word files link to them */
  saveImages: boolean;
  /** Whether the images of a thread get their own folder. Otherwise, they are next to its file */
  useImageFolder: boolean;
};

export type ExportOptions = ContentOptions &
  FileOptions & {
    /** Whether every group gets its own folder. Otherwise, the file names start with the group */
    useGroupFolders: boolean;
  };
