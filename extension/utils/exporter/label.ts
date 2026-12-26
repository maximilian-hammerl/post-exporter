import type { Language } from '../language';

const EN = {
  /** Ends the names of folders and files, as in "Test Group" */
  group: 'Group',
  thread: 'Thread',
  /** As in "from Anna" */
  from: 'from',
  /** As in "on 18.08.2026" */
  on: 'on',
  /** Replaces the name of an author if the forum shows none */
  unknownAuthor: 'Unknown',
  image: 'Image',
  smiley: 'Smiley',
  video: 'Video',
  audio: 'Audio',
  file: 'File',
  /** As in "Image at https://…" */
  at: 'at',
  /** Name of the file that lists what is missing */
  reportName: 'Incomplete',
  incompleteExport: 'This export is incomplete.',
  stopped: (reason: string) => `Threads that are missing because the export stopped (${reason}):`,
  unreadable: 'Groups and threads that could not be read, and could therefore not be selected:',
  failedThreads: 'Threads that could not be exported:',
  incompleteThreads: 'Threads that were exported, but not completely:',
  post: 'Post',
  missingPosts: (count: number) =>
    count === 1 ? 'Note: 1 post could not be read' : `Note: ${count} posts could not be read`,
};

/** Words that the extension adds to exported files. In German, threads are "Beiträge" and posts are "Antworten" */
export type Labels = typeof EN;

const DE: Labels = {
  group: 'Gruppe',
  thread: 'Beitrag',
  from: 'von',
  on: 'am',
  unknownAuthor: 'Unbekannt',
  image: 'Bild',
  smiley: 'Smiley',
  video: 'Video',
  audio: 'Audio',
  file: 'Datei',
  at: 'unter',
  reportName: 'Unvollständig',
  incompleteExport: 'Dieser Export ist unvollständig.',
  stopped: (reason) => `Beiträge, die fehlen, weil der Export abgebrochen ist (${reason}):`,
  unreadable:
    'Gruppen und Beiträge, die nicht gelesen und deshalb nicht ausgewählt werden konnten:',
  failedThreads: 'Beiträge, die nicht exportiert werden konnten:',
  incompleteThreads: 'Beiträge, die exportiert wurden, aber nicht vollständig:',
  post: 'Antwort',
  missingPosts: (count) =>
    count === 1
      ? 'Hinweis: 1 Antwort konnte nicht gelesen werden'
      : `Hinweis: ${count} Antworten konnten nicht gelesen werden`,
};

export const LABELS: Record<Language, Labels> = { en: EN, de: DE };
