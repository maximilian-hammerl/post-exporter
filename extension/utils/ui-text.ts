import { ForumTabError, ForumUnreachableError, NoForumError } from './connection/error';
import { getErrorMessage } from './error-message';
import { ForumError, NotLoggedInError } from './scraper/error';

/** Everything the extension's page says. Uses the words of the old app: threads are "Beiträge", posts are "Antworten" */
export const UI_TEXT = {
  keepTabOpen: 'Lass den Tab mit deinem Forum geöffnet, bis der Export fertig ist.',
  loadingGroups: 'Deine Gruppen werden geladen …',
  loadingThreads: (finished: number, total: number) =>
    `Beiträge werden geladen: ${finished} von ${total} Gruppen fertig`,
  noGroups: 'Du bist in keiner Gruppe.',
  unreadableGroups: (count: number) =>
    count === 1
      ? '1 Gruppe konnte nicht gelesen werden:'
      : `${count} Gruppen konnten nicht gelesen werden:`,
  unreadableThreads: (count: number) =>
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
  selectedInGroup: (selected: number, total: number) => `${selected} von ${total}`,
  selected: (selected: number, total: number) =>
    `${selected} von ${total} ${total === 1 ? 'Beitrag' : 'Beiträgen'} ausgewählt`,
  startExport: 'Export starten',
  cancel: 'Abbrechen',
  cancelled: 'Der Export wurde abgebrochen.',
  progress: (finished: number, total: number) =>
    `${finished} von ${total} ${total === 1 ? 'Beitrag' : 'Beiträgen'} exportiert`,
  currentThread: (title: string, page: number) => `„${title}“, Seite ${page}`,
  creatingZip: 'Die ZIP-Datei wird erstellt …',
  exported: (count: number) =>
    count === 1 ? '1 Beitrag wurde exportiert.' : `${count} Beiträge wurden exportiert.`,
  stopped: 'Der Export ist vorzeitig abgebrochen. Diese Beiträge fehlen:',
  failedThreads: 'Diese Beiträge konnten nicht exportiert werden:',
  incompleteThreads: 'Diese Beiträge wurden exportiert, aber nicht vollständig:',
  post: 'Antwort',
};

/** Explains what to do about an error, or repeats its message if there is nothing better to say */
export function describeError(error: unknown): string {
  if (error instanceof NotLoggedInError) {
    return 'Du bist nicht eingeloggt. Melde dich in deinem Forum an und klicke dann dort erneut auf das Symbol des Post Exporters.';
  }

  if (error instanceof NoForumError) {
    return 'Öffne zuerst dein Forum und klicke dann dort auf das Symbol des Post Exporters.';
  }

  if (error instanceof ForumTabError) {
    return 'Die Verbindung zum Tab mit deinem Forum ist verloren gegangen. Lade dein Forum neu und klicke dann dort erneut auf das Symbol des Post Exporters.';
  }

  if (error instanceof ForumUnreachableError) {
    return 'Dein Forum ist nicht erreichbar. Prüfe deine Internetverbindung und versuche es später noch einmal.';
  }

  if (error instanceof ForumError) {
    return error.reason;
  }

  return getErrorMessage(error);
}
