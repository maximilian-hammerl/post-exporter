import type { Language } from '../core/language';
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
      'When you save images, your browser asks for access to yooco.de, because that is where Yooco stores uploaded images. Without this access, they are not saved. It only asks for access to all websites if you also want to save images from other websites. The Post Exporter gives the access back after each export.',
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
  formats: {
    question: 'Which files do you want?',
    hint: 'Each thread becomes a file of its own. You can select several types.',
    choices: {
      createHtmlFiles: {
        label: 'HTML file (.html)',
        description: 'To read in your browser, with formatting and images',
      },
      createDocxFiles: {
        label: 'Word document (.docx)',
        description: 'To edit and print, with formatting and images',
      },
      createTxtFiles: {
        label: 'Plain text (.txt)',
        description: 'Only the text, without formatting. Images are replaced by their links',
      },
    },
  },
  images: {
    question: 'What should happen to images?',
    choices: {
      leaveOut: { label: 'Leave out' },
      link: {
        label: 'Only link',
        description: 'You can only see them as long as they still exist on the internet',
      },
      downloadFromForum: {
        label: 'Save images from the forum',
        description: 'Images from other websites are only linked',
      },
      downloadAll: {
        label: 'Save all images',
        description:
          'Also from other websites. For this, the Post Exporter needs access to all websites. It only uses it for these images, and gives it back after the export',
      },
    },
  },
  details: {
    question: 'Which details should the files contain?',
    choices: {
      includeGroupAndThreadTitles: 'Titles of group and thread',
      includeUsernames: 'Usernames',
      includeDates: 'Dates',
      includeGroupAndThreadLinks: 'Links to the forum',
      includeNumbersAbovePosts: 'Post numbers',
    },
    example: (subtitle?: string): string =>
      subtitle ? `Example: ${subtitle}` : 'There is nothing above the posts then.',
  },
  order: {
    question: 'In which order?',
    oldestToNewest: 'From the oldest to the newest posts',
    newestToOldest: 'From the newest to the oldest posts',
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
  nextStep: 'You choose files and images in the next step.',
  next: 'Continue',
  exportTitle: (count: number, groupCount: number): string =>
    `Export ${count} ${count === 1 ? 'thread' : 'threads'} in ${groupCount} ${groupCount === 1 ? 'group' : 'groups'}`,
  back: 'Back',
  startExport: 'Start export',
  cancel: 'Cancel',
  confirmCancel: 'Really cancel?',
  saveFinished: 'Save what is finished',
  discardExport: 'Discard export',
  continueExport: 'Continue export',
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
      'Wenn du Bilder speicherst, fragt dein Browser nach Zugriff auf yooco.de, weil Yooco hochgeladene Bilder dort speichert. Ohne diesen Zugriff werden sie nicht gespeichert. Nach Zugriff auf alle Webseiten fragt er nur, wenn du auch Bilder von anderen Webseiten speichern möchtest. Der Post Exporter gibt den Zugriff nach jedem Export wieder ab.',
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
  formats: {
    question: 'Welche Dateien möchtest du?',
    hint: 'Jedes Thema wird eine eigene Datei. Du kannst mehrere Arten auswählen.',
    choices: {
      createHtmlFiles: {
        label: 'HTML-Datei (.html)',
        description: 'Zum Lesen im Browser, mit Formatierung und Bildern',
      },
      createDocxFiles: {
        label: 'Word-Dokument (.docx)',
        description: 'Zum Bearbeiten und Drucken, mit Formatierung und Bildern',
      },
      createTxtFiles: {
        label: 'Einfacher Text (.txt)',
        description: 'Nur der Text, ohne Formatierung. Statt Bildern steht dort ihr Link',
      },
    },
  },
  images: {
    question: 'Was soll mit Bildern passieren?',
    choices: {
      leaveOut: { label: 'Weglassen' },
      link: {
        label: 'Nur verlinken',
        description: 'Du siehst sie nur, solange es sie im Internet noch gibt',
      },
      downloadFromForum: {
        label: 'Bilder aus dem Forum speichern',
        description: 'Bilder von anderen Webseiten werden nur verlinkt',
      },
      downloadAll: {
        label: 'Alle Bilder speichern',
        description:
          'Auch von anderen Webseiten. Dafür braucht der Post Exporter Zugriff auf alle Webseiten. Er nutzt ihn nur für diese Bilder und gibt ihn nach dem Export wieder ab',
      },
    },
  },
  details: {
    question: 'Welche Angaben sollen in den Dateien stehen?',
    choices: {
      includeGroupAndThreadTitles: 'Titel von Gruppe und Thema',
      includeUsernames: 'Benutzernamen',
      includeDates: 'Datumsangaben',
      includeGroupAndThreadLinks: 'Links zum Forum',
      includeNumbersAbovePosts: 'Nummern der Beiträge',
    },
    example: (subtitle) =>
      subtitle ? `Beispiel: ${subtitle}` : 'Über den Beiträgen steht dann nichts.',
  },
  order: {
    question: 'In welcher Reihenfolge?',
    oldestToNewest: 'Von den ältesten zu den neuesten Beiträgen',
    newestToOldest: 'Von den neuesten zu den ältesten Beiträgen',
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
  nextStep: 'Dateien und Bilder wählst du im nächsten Schritt.',
  next: 'Weiter',
  exportTitle: (count, groupCount) =>
    `${count} ${count === 1 ? 'Thema' : 'Themen'} in ${groupCount} ${groupCount === 1 ? 'Gruppe' : 'Gruppen'} exportieren`,
  back: 'Zurück',
  startExport: 'Export starten',
  cancel: 'Abbrechen',
  confirmCancel: 'Wirklich abbrechen?',
  saveFinished: 'Fertige Themen speichern',
  discardExport: 'Export verwerfen',
  continueExport: 'Weiter exportieren',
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
