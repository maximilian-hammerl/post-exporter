import type { Group } from '../scraper/group';
import { normalizeSpaces } from '../scraper/text';
import type { Thread } from '../scraper/thread';
import type { Labels } from './label';

/** Threads of one group that someone selected for the export */
export type Selection = {
  group: Group;
  threads: Thread[];
};

type ThreadStart = {
  group: Group;
  thread: Thread;
  /** Folder of the group, or the beginning of the file name */
  start: string;
};

type NamedItem = {
  id: number;
  title: string;
  start: string;
};

export type ThreadPath = {
  group: Group;
  thread: Thread;
  /** Without file extension, for example `Beispiel Gruppe/Das alte Haus Thema` */
  path: string;
};

/** Windows only allows 260 characters for the whole path, which also contains the folder of the user and images */
const MAX_TITLE_LENGTH = 60;

/** Not allowed on Windows, which is the strictest system. The last ones are invisible and can reverse a name */
const FORBIDDEN = /[\p{Cc}<>:"/\\|?*\u200E\u200F\u202A-\u202E\u2066-\u2069]/gu;

/**
 * Creates the paths of all files. No two threads get the same path, because one would replace the other.
 *
 * @param useFolders Whether every group gets its own folder. Otherwise, the file names start with the group
 */
export function createPaths(
  selections: Selection[],
  useFolders: boolean,
  labels: Labels,
): ThreadPath[] {
  const groupNames = createNames(
    selections.map<NamedItem>(({ group }) => ({ ...group, start: '' })),
    labels.group,
  );
  const threads = selections.flatMap<ThreadStart>((selection, index) =>
    selection.threads.map<ThreadStart>((thread) => ({
      group: selection.group,
      thread,
      start: `${groupNames[index]}${useFolders ? '/' : '-'}`,
    })),
  );
  const paths = createNames(
    threads.map<NamedItem>(({ thread, start }) => ({ ...thread, start })),
    labels.thread,
  );

  return threads.map<ThreadPath>(({ group, thread }, index) => ({
    group,
    thread,
    path: paths[index]!,
  }));
}

/** Creates for example `Test Gruppe`, or `Test (5) Gruppe` if another name would be the same */
function createNames(items: NamedItem[], ending: string): string[] {
  const titles = items.map<string>(({ title }) => cleanTitle(title));
  // Without a title, only the ID is left to tell what it is
  const needsId = titles.map<boolean>((title) => title === '');

  for (;;) {
    const names = items.map<string>(
      ({ id, start }, index) =>
        start + [titles[index], needsId[index] && `(${id})`, ending].filter(Boolean).join(' '),
    );
    // Windows and macOS treat upper and lower case as the same name
    const keys = names.map<string>((name) => name.normalize('NFC').toLowerCase());
    const conflicts = keys.flatMap<number>((key, index) =>
      !needsId[index] && keys.indexOf(key) !== keys.lastIndexOf(key) ? [index] : [],
    );

    if (conflicts.length === 0) {
      return names;
    }

    // An added ID can cause a new conflict with a title that already looks like that, so this needs to be repeated
    for (const index of conflicts) {
      needsId[index] = true;
    }
  }
}

/** Removes what file names must not contain */
export function cleanTitle(title: string, maxLength: number = MAX_TITLE_LENGTH): string {
  const allowedTitle = normalizeSpaces(title.replaceAll(FORBIDDEN, ' '));

  // Names that start with a dot are hidden on macOS and Linux. Counts characters, so that emojis are not cut in half
  // oxlint-disable-next-line typescript/no-misused-spread -- Complete characters are enough here
  return [...allowedTitle.replace(/^[. ]+/, '')].slice(0, maxLength).join('').trim();
}
