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
