import type { Language } from './language';

const EN = {
  language: 'Language',
  keepTabOpen: 'Keep the tab with your forum open until the export is finished.',
  loadingGroups: 'Loading your groups …',
  loadingThreads: (finished: number, total: number) =>
    `Loading threads: ${finished} of ${total} groups finished`,
  noGroups: 'You are not in any group.',
  unreadableGroups: (count: number) =>
    count === 1 ? '1 group could not be read:' : `${count} groups could not be read:`,
  unreadableThreads: (count: number) =>
    count === 1 ? '1 thread could not be read' : `${count} threads could not be read`,
  failedGroup: 'The threads could not be loaded',
  options: {
    html: 'HTML files',
    txt: 'Text files',
    images: 'Images',
    newestFirst: 'Newest posts first',
  },
  missingFormat: 'Select HTML or text files.',
  search: 'Search groups and threads',
  nothingFound: 'Nothing found.',
  selectAll: 'Select all',
  unselectAll: 'Unselect all',
  selectFound: 'Select all results',
  unselectFound: 'Unselect all results',
  loading: 'Loading …',
  noThreads: 'No threads',
  openInForum: 'Open in forum',
  selectedInGroup: (selected: number, total: number) => `${selected} of ${total}`,
  selected: (selected: number, total: number) =>
    `${selected} of ${total} ${total === 1 ? 'thread' : 'threads'} selected`,
  startExport: 'Start export',
  cancel: 'Cancel',
  cancelled: 'The export was cancelled.',
  progress: (finished: number, total: number) =>
    `${finished} of ${total} ${total === 1 ? 'thread' : 'threads'} exported`,
  currentThread: (title: string, page: number) => `"${title}", page ${page}`,
  creatingZip: 'Creating the ZIP file …',
  exported: (count: number) =>
    count === 1 ? '1 thread was exported.' : `${count} threads were exported.`,
};

/** What only the extension's page says. Texts that also appear in exported files are in `Labels` */
type UiText = typeof EN;

const DE: UiText = {
  language: 'Sprache',
  keepTabOpen: 'Lass den Tab mit deinem Forum geöffnet, bis der Export fertig ist.',
  loadingGroups: 'Deine Gruppen werden geladen …',
  loadingThreads: (finished, total) =>
    `Beiträge werden geladen: ${finished} von ${total} Gruppen fertig`,
  noGroups: 'Du bist in keiner Gruppe.',
  unreadableGroups: (count) =>
    count === 1
      ? '1 Gruppe konnte nicht gelesen werden:'
      : `${count} Gruppen konnten nicht gelesen werden:`,
  unreadableThreads: (count) =>
    count === 1
      ? '1 Beitrag konnte nicht gelesen werden'
      : `${count} Beiträge konnten nicht gelesen werden`,
  failedGroup: 'Die Beiträge konnten nicht geladen werden',
  options: {
    html: 'HTML-Dateien',
    txt: 'Text-Dateien',
    images: 'Bilder',
    newestFirst: 'Neueste Antworten zuerst',
  },
  missingFormat: 'Wähle HTML- oder Text-Dateien aus.',
  search: 'Gruppen und Beiträge suchen',
  nothingFound: 'Nichts gefunden.',
  selectAll: 'Alle auswählen',
  unselectAll: 'Alle abwählen',
  selectFound: 'Alle Treffer auswählen',
  unselectFound: 'Alle Treffer abwählen',
  loading: 'Lädt …',
  noThreads: 'Keine Beiträge',
  openInForum: 'Im Forum öffnen',
  selectedInGroup: (selected, total) => `${selected} von ${total}`,
  selected: (selected, total) =>
    `${selected} von ${total} ${total === 1 ? 'Beitrag' : 'Beiträgen'} ausgewählt`,
  startExport: 'Export starten',
  cancel: 'Abbrechen',
  cancelled: 'Der Export wurde abgebrochen.',
  progress: (finished, total) =>
    `${finished} von ${total} ${total === 1 ? 'Beitrag' : 'Beiträgen'} exportiert`,
  currentThread: (title, page) => `„${title}“, Seite ${page}`,
  creatingZip: 'Die ZIP-Datei wird erstellt …',
  exported: (count) =>
    count === 1 ? '1 Beitrag wurde exportiert.' : `${count} Beiträge wurden exportiert.`,
};

export const UI_TEXTS: Record<Language, UiText> = { en: EN, de: DE };
