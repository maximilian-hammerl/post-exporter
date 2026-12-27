import type { Language } from './language';
import { REPOSITORY_URL } from './link';

const EN = {
  language: 'Language',
  keepTabOpen:
    'Keep the tab with your forum open, and do not use it until the export is finished. You can keep using other tabs.',
  privacy: {
    title: 'Privacy',
    data: 'The Post Exporter reads your groups and their threads in this forum. For an export, it also reads the posts and images of the threads you selected, including usernames and dates.',
    use: 'The Post Exporter only uses this data for your export, and only saves it on your computer. Nobody else receives your data, not even the developer.',
    images:
      'When you export images, your browser asks for access to yooco.de, because that is where Yooco stores uploaded images. Without this access, they are not saved.',
    agree: 'Agree and continue',
    policy: 'Privacy policy',
    policyUrl: `${REPOSITORY_URL}/blob/main/PRIVACY.md`,
  },
  loadingGroups: 'Loading your groups …',
  loadingThreads: (finished: number, total: number): string =>
    `Loading threads: ${finished} of ${total} ${total === 1 ? 'group' : 'groups'} finished`,
  noGroups: 'You are not in any group.',
  unreadableGroups: (count: number): string =>
    count === 1 ? '1 group could not be read:' : `${count} groups could not be read:`,
  unreadableThreads: (count: number): string =>
    count === 1 ? '1 thread could not be read' : `${count} threads could not be read`,
  failedGroup: 'The threads could not be loaded',
  options: {
    html: 'HTML files',
    docx: 'Word files',
    txt: 'Text files',
    images: 'Images',
    newestFirst: 'Newest posts first',
  },
  missingFormat: 'Select at least one type of file.',
  search: 'Search groups and threads',
  nothingFound: 'Nothing found.',
  selectAll: 'Select all',
  unselectAll: 'Unselect all',
  selectFound: 'Select all results',
  unselectFound: 'Unselect all results',
  loading: 'Loading …',
  noThreads: 'No threads',
  openInForum: 'Open in forum',
  selectedInGroup: (selected: number, total: number): string =>
    `${selected} of ${total} ${total === 1 ? 'thread' : 'threads'} selected`,
  selected: (selected: number, total: number, groupCount: number): string =>
    `${selected} of ${total} ${total === 1 ? 'thread' : 'threads'} in ${groupCount} ${groupCount === 1 ? 'group' : 'groups'} selected`,
  startExport: 'Start export',
  cancel: 'Cancel',
  confirmCancel: 'Really cancel? Everything exported so far will be lost.',
  discardExport: 'Discard export',
  continueExport: 'Continue export',
  cancelled: 'The export was cancelled.',
  progress: (finished: number, total: number): string =>
    `${finished} of ${total} ${total === 1 ? 'thread' : 'threads'} exported`,
  currentThread: (title: string, page: number): string => `"${title}", page ${page}`,
  creatingZip: 'Creating the ZIP file …',
  exported: (count: number): string =>
    count === 1 ? '1 thread was exported.' : `${count} threads were exported.`,
  saved: (fileName: string): string =>
    `Your browser saves the file "${fileName}", usually in your downloads folder.`,
  contact: 'Questions, problems or ideas? Write to me:',
  problem: {
    title: 'Report a problem',
    send: 'Send me this report by email, and describe what you expected and what happened instead.',
    content:
      'It can contain addresses, titles and usernames from your forum. Remove what you do not want to share. Nothing is sent automatically.',
    report: 'Problem report',
    copy: 'Copy problem report',
    copied: 'Copied.',
  },
  version: (version: string): string => `Version ${version}`,
  sourceCode: 'Source code',
  close: 'Close',
  changelog: 'What is new?',
};

/** What only the extension's page says. Errors and texts in exported files are in `Labels` */
export type UiText = typeof EN;

const DE: UiText = {
  language: 'Sprache',
  keepTabOpen:
    'Lass den Tab mit deinem Forum geöffnet und benutze ihn nicht, bis der Export fertig ist. Andere Tabs kannst du weiter benutzen.',
  privacy: {
    title: 'Datenschutz',
    data: 'Der Post Exporter liest deine Gruppen und deren Themen in diesem Forum. Für einen Export liest er auch die Beiträge und Bilder der ausgewählten Themen, einschließlich Benutzernamen und Datum.',
    use: 'Der Post Exporter nutzt diese Daten nur für deinen Export und speichert sie nur auf deinem Computer. Niemand sonst erhält deine Daten, auch nicht der Entwickler.',
    images:
      'Wenn du Bilder exportierst, fragt dein Browser nach Zugriff auf yooco.de, weil Yooco hochgeladene Bilder dort speichert. Ohne diesen Zugriff werden sie nicht gespeichert.',
    agree: 'Zustimmen und fortfahren',
    policy: 'Datenschutzerklärung',
    policyUrl: `${REPOSITORY_URL}/blob/main/PRIVACY.de.md`,
  },
  loadingGroups: 'Deine Gruppen werden geladen …',
  loadingThreads: (finished, total) =>
    `Themen werden geladen: ${finished} von ${total} ${total === 1 ? 'Gruppe' : 'Gruppen'} fertig`,
  noGroups: 'Du bist in keiner Gruppe.',
  unreadableGroups: (count) =>
    count === 1
      ? '1 Gruppe konnte nicht gelesen werden:'
      : `${count} Gruppen konnten nicht gelesen werden:`,
  unreadableThreads: (count) =>
    count === 1
      ? '1 Thema konnte nicht gelesen werden'
      : `${count} Themen konnten nicht gelesen werden`,
  failedGroup: 'Die Themen konnten nicht geladen werden',
  options: {
    html: 'HTML-Dateien',
    docx: 'Word-Dateien',
    txt: 'Textdateien',
    images: 'Bilder',
    newestFirst: 'Neueste Beiträge zuerst',
  },
  missingFormat: 'Wähle mindestens eine Art von Dateien aus.',
  search: 'Gruppen und Themen suchen',
  nothingFound: 'Nichts gefunden.',
  selectAll: 'Alle auswählen',
  unselectAll: 'Alle abwählen',
  selectFound: 'Alle Treffer auswählen',
  unselectFound: 'Alle Treffer abwählen',
  loading: 'Lädt …',
  noThreads: 'Keine Themen',
  openInForum: 'Im Forum öffnen',
  selectedInGroup: (selected, total) =>
    `${selected} von ${total} ${total === 1 ? 'Thema' : 'Themen'} ausgewählt`,
  selected: (selected, total, groupCount) =>
    `${selected} von ${total} ${total === 1 ? 'Thema' : 'Themen'} in ${groupCount} ${groupCount === 1 ? 'Gruppe' : 'Gruppen'} ausgewählt`,
  startExport: 'Export starten',
  cancel: 'Abbrechen',
  confirmCancel: 'Wirklich abbrechen? Alles bisher Exportierte geht verloren.',
  discardExport: 'Export verwerfen',
  continueExport: 'Weiter exportieren',
  cancelled: 'Der Export wurde abgebrochen.',
  progress: (finished, total) =>
    `${finished} von ${total} ${total === 1 ? 'Thema' : 'Themen'} exportiert`,
  currentThread: (title, page) => `„${title}“, Seite ${page}`,
  creatingZip: 'Die ZIP-Datei wird erstellt …',
  exported: (count) =>
    count === 1 ? '1 Thema wurde exportiert.' : `${count} Themen wurden exportiert.`,
  saved: (fileName) =>
    `Dein Browser speichert die Datei „${fileName}“, normalerweise im Ordner „Downloads“.`,
  contact: 'Fragen, Probleme oder Ideen? Schreib mir:',
  problem: {
    title: 'Problem melden',
    send: 'Schick mir diesen Bericht per E-Mail und beschreibe, was du erwartet hast und was stattdessen passiert ist.',
    content:
      'Er kann Adressen, Titel und Benutzernamen aus deinem Forum enthalten. Entferne, was du nicht weitergeben möchtest. Nichts wird automatisch gesendet.',
    report: 'Problembericht',
    copy: 'Problembericht kopieren',
    copied: 'Kopiert.',
  },
  version: (version) => `Version ${version}`,
  sourceCode: 'Quellcode',
  close: 'Schließen',
  changelog: 'Was ist neu?',
};

export const UI_TEXTS: Record<Language, UiText> = { en: EN, de: DE };
