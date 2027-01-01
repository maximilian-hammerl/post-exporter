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
  quote: (text: string): string => `"${text}"`,
  /** Last line of every file, as in "Exported with Post Exporter 3.0.1 on 27.12.2026" */
  exportedWith: (program: string, date: string): string => `Exported with ${program} on ${date}`,
  /** Name of the file that lists what is missing */
  reportName: 'Incomplete',
  incompleteExport: 'This export is incomplete.',
  cancelled: 'The export was cancelled.',
  /** Follows the reason, as in "Your forum cannot be reached." */
  missingThreads: (count: number): string =>
    count === 1 ? '1 thread is missing:' : `${count} threads are missing:`,
  unreadable: 'Groups and threads that could not be read, and could therefore not be selected:',
  failedThreads: 'Threads that could not be exported:',
  incompleteThreads: 'Threads that were exported, but not completely:',
  post: 'Post',
  missingPosts: (count: number): string =>
    count === 1 ? 'Note: 1 post could not be read' : `Note: ${count} posts could not be read`,
  notLoggedIn:
    'You are not logged in. Log in to your forum, and click the icon of the Post Exporter there again.',
  noForum: 'First open your forum, and click the icon of the Post Exporter there.',
  forumTabLost:
    'The connection to the tab with your forum was lost. Reload your forum, and click the icon of the Post Exporter there again.',
  forumUnreachable:
    'Your forum cannot be reached. Check your internet connection, and try again later.',
  groupsFailed: (details: string): string =>
    `Your groups could not be loaded. Is this your forum? (${details})`,
  loadingFailed: (details: string): string => `Could not be loaded: ${details}`,
  unexpectedPage: (details: string): string =>
    `The page looks different than expected (${details})`,
  noImagePermission: (host: string): string => `No permission to load images from ${host}`,
  noImageServer: (host: string): string =>
    `Skipped, because ${host} could not be reached for several minutes`,
  emptyImage: 'The image is empty',
  noImage: (type: string): string => `The file is not an image, but "${type}"`,
};

/** Texts in exported files, and all errors. The page uses them as well. In German, threads are "Themen" and posts are "Beiträge" */
export type Labels = typeof EN;

const DE: Labels = {
  group: 'Gruppe',
  thread: 'Thema',
  from: 'von',
  on: 'am',
  unknownAuthor: 'Unbekannt',
  image: 'Bild',
  smiley: 'Smiley',
  video: 'Video',
  audio: 'Audio',
  file: 'Datei',
  at: 'unter',
  quote: (text) => `„${text}“`,
  exportedWith: (program, date) => `Exportiert mit ${program} am ${date}`,
  reportName: 'Unvollständig',
  incompleteExport: 'Dieser Export ist unvollständig.',
  cancelled: 'Der Export wurde abgebrochen.',
  missingThreads: (count) => (count === 1 ? '1 Thema fehlt:' : `${count} Themen fehlen:`),
  unreadable: 'Gruppen und Themen, die nicht gelesen und deshalb nicht ausgewählt werden konnten:',
  failedThreads: 'Themen, die nicht exportiert werden konnten:',
  incompleteThreads: 'Themen, die exportiert wurden, aber nicht vollständig:',
  post: 'Beitrag',
  missingPosts: (count) =>
    count === 1
      ? 'Hinweis: 1 Beitrag konnte nicht gelesen werden'
      : `Hinweis: ${count} Beiträge konnten nicht gelesen werden`,
  notLoggedIn:
    'Du bist nicht eingeloggt. Melde dich in deinem Forum an und klicke dann dort erneut auf das Symbol des Post Exporters.',
  noForum: 'Öffne zuerst dein Forum und klicke dann dort auf das Symbol des Post Exporters.',
  forumTabLost:
    'Die Verbindung zum Tab mit deinem Forum ist verloren gegangen. Lade dein Forum neu und klicke dann dort erneut auf das Symbol des Post Exporters.',
  forumUnreachable:
    'Dein Forum ist nicht erreichbar. Prüfe deine Internetverbindung und versuche es später noch einmal.',
  groupsFailed: (details) =>
    `Deine Gruppen konnten nicht geladen werden. Ist das dein Forum? (${details})`,
  loadingFailed: (details) => `Konnte nicht geladen werden: ${details}`,
  unexpectedPage: (details) => `Die Seite sieht anders aus als erwartet (${details})`,
  noImagePermission: (host) => `Keine Berechtigung, Bilder von ${host} zu laden`,
  noImageServer: (host) => `Übersprungen, weil ${host} mehrere Minuten lang nicht erreichbar war`,
  emptyImage: 'Das Bild ist leer',
  noImage: (type) => `Die Datei ist kein Bild, sondern „${type}“`,
};

export const LABELS: Record<Language, Labels> = { en: EN, de: DE };
