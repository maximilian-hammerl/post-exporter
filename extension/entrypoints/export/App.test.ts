import {
  type DOMWrapper,
  enableAutoUnmount,
  flushPromises,
  mount,
  type VueWrapper,
} from '@vue/test-utils';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { fakeBrowser } from 'wxt/testing/fake-browser';
import { agreementStorage } from '@/utils/agreement';
import { type ExportResult, exportThreads, type Progress } from '@/utils/exporter/export';
import { LABELS } from '@/utils/exporter/label';
import { logProblem } from '@/utils/problem-report';
import { saveFile } from '@/utils/save';
import { NotLoggedInError } from '@/utils/scraper/error';
import { loadGroups } from '@/utils/scraper/group';
import { loadThreads } from '@/utils/scraper/thread';
import { languageStorage } from '@/utils/ui-language';
import App from './App.vue';

// These have tests of their own
vi.mock(import('@/utils/exporter/export'));
vi.mock(import('@/utils/save'));
vi.mock(import('@/utils/scraper/group'));
vi.mock(import('@/utils/scraper/thread'));

const FORUM_URL = new URL('https://forum.test/');
const INFO = { author: 'Anna', postedAt: '2026-08-18T16:03', url: FORUM_URL };
const COOKING = { id: 1, title: 'Kochen', ...INFO };
const GAMES = { id: 2, title: 'Spiele', ...INFO };
const SOUP = { id: 11, title: 'Suppe', ...INFO };
const CAKE = { id: 12, title: 'Kuchen', ...INFO };
const CHESS = { id: 21, title: 'Schach', ...INFO };
const WARNING = { reason: 'Ohne Autor', excerpt: 'Brot', pageUrl: FORUM_URL };

type RunningExport = {
  page: VueWrapper;
  resolve: (result: ExportResult) => void;
  reject: (reason: unknown) => void;
  onProgress: (progress: Progress) => void;
  signal: AbortSignal;
};

const requestPermission = vi.fn<() => Promise<boolean>>();

async function open(): Promise<VueWrapper> {
  const page = mount(App, { attachTo: document.body });
  await flushPromises();

  return page;
}

function findButton(page: VueWrapper, text: string): DOMWrapper<HTMLButtonElement> {
  return page.findAll('button').find((button) => button.text() === text)!;
}

function isDisabled(page: VueWrapper, text: string): boolean {
  return findButton(page, text).element.disabled;
}

/** Continues from the list to the options, and starts the export there */
async function clickThroughExport(page: VueWrapper): Promise<void> {
  await findButton(page, 'Weiter').trigger('click');
  await findButton(page, 'Export starten').trigger('click');
}

enableAutoUnmount(afterEach);

beforeEach(async () => {
  vi.resetAllMocks();
  fakeBrowser.reset();
  await languageStorage.setValue('de');
  await agreementStorage.setValue(true);
  Object.assign(fakeBrowser, { permissions: { request: requestPermission } });
  vi.stubGlobal('scrollTo', vi.fn<() => void>());
  // Do not exist in jsdom
  Object.assign(HTMLDialogElement.prototype, { showModal() {}, close() {} });
  history.replaceState(undefined, '', `?tab=1&url=${FORUM_URL}`);
  vi.mocked(loadGroups).mockResolvedValue({ items: [COOKING, GAMES], warnings: [] });
  vi.mocked(loadThreads).mockImplementation(async ({ id }) =>
    id === COOKING.id
      ? { items: [SOUP, CAKE], warnings: [WARNING] }
      : { items: [CHESS], warnings: [] },
  );
});

describe('privacy notice', () => {
  it('must be accepted once before anything is read', async () => {
    await agreementStorage.setValue(false);
    const page = await open();
    expect(loadGroups).not.toHaveBeenCalled();

    await findButton(page, 'Zustimmen und fortfahren').trigger('click');
    await flushPromises();

    expect(page.text()).toContain('Kochen');
    expect(await agreementStorage.getValue()).toBe(true);
  });
});

describe('list', () => {
  it('can only be exported once everything is loaded and something is selected', async () => {
    const lastGroup = Promise.withResolvers<Awaited<ReturnType<typeof loadThreads>>>();
    vi.mocked(loadThreads).mockResolvedValueOnce({ items: [SOUP], warnings: [] });
    vi.mocked(loadThreads).mockReturnValueOnce(lastGroup.promise);
    const page = await open();

    await page.get('li input').setValue(true);
    expect(isDisabled(page, 'Alle auswählen')).toBe(true);
    expect(isDisabled(page, 'Weiter')).toBe(true);

    lastGroup.resolve({ items: [CHESS], warnings: [] });
    await flushPromises();
    expect(isDisabled(page, 'Weiter')).toBe(false);

    await findButton(page, 'Alle abwählen').trigger('click');
    expect(isDisabled(page, 'Weiter')).toBe(true);
  });

  it('exports everything, and passes on what could not be read', async () => {
    vi.mocked(loadGroups).mockResolvedValue({ items: [COOKING, GAMES], warnings: [WARNING] });
    const page = await open();

    await findButton(page, 'Alle auswählen').trigger('click');
    await clickThroughExport(page);

    const [selections, unreadable] = vi.mocked(exportThreads).mock.lastCall!;
    expect(selections).toStrictEqual([
      { group: COOKING, threads: [SOUP, CAKE] },
      { group: GAMES, threads: [CHESS] },
    ]);
    expect(unreadable).toHaveLength(2);
  });

  it('only selects what was found, and keeps what was selected before', async () => {
    const page = await open();

    for (const query of ['Schach', 'Kuchen']) {
      await page.get('input[type=search]').setValue(query);
      expect(page.text()).toContain(query);
      await findButton(page, 'Alle Treffer auswählen').trigger('click');
    }

    expect(page.text()).toContain('2 von 3 Themen in 2 Gruppen ausgewählt');

    await clickThroughExport(page);

    expect(vi.mocked(exportThreads).mock.lastCall![0]).toStrictEqual([
      { group: COOKING, threads: [CAKE] },
      { group: GAMES, threads: [CHESS] },
    ]);
  });

  it('says if nothing was found', async () => {
    const page = await open();

    await page.get('input[type=search]').setValue('Garten');

    expect(page.text()).toContain('Nichts gefunden.');
  });

  it('says which groups could not be read', async () => {
    vi.mocked(loadGroups).mockResolvedValue({ items: [], warnings: [WARNING] });
    const page = await open();

    expect(page.text()).toContain('Brot (Ohne Autor)');
    expect(page.text()).not.toContain('Du bist in keiner Gruppe.');
  });

  it('still shows the other groups if one cannot be loaded', async () => {
    vi.mocked(loadThreads).mockRejectedValueOnce(new Error('Gesperrt'));
    const page = await open();

    expect(page.text()).toContain('Die Themen konnten nicht geladen werden (Gesperrt)');
    expect(page.text()).toContain('0 von 1 Thema in 0 Gruppen ausgewählt');
    expect(page.find('[role=alert]').exists()).toBe(false);
  });

  it('explains once that the user is logged out', async () => {
    vi.mocked(loadThreads).mockRejectedValue(new NotLoggedInError(FORUM_URL));
    const page = await open();

    expect(page.text().match(/Du bist nicht eingeloggt/g)).toHaveLength(1);
  });

  it('asks if this is the forum if the groups cannot be loaded', async () => {
    vi.mocked(loadGroups).mockRejectedValue(new Error('Status 404'));
    const page = await open();

    expect(page.get('[role=alert]').text()).toContain('Ist das dein Forum? (Status 404)');
  });

  it('explains what to do if the page is not a forum', async () => {
    history.replaceState(undefined, '', '?tab=1&url=');
    const page = await open();

    expect(page.get('[role=alert]').text()).toContain('Öffne zuerst dein Forum');
  });
});

describe('language', () => {
  it('applies to the page and the export, and is remembered', async () => {
    const page = await open();
    await page.get('select').setValue('en');
    await findButton(page, 'Select all').trigger('click');
    await findButton(page, 'Continue').trigger('click');
    await findButton(page, 'Start export').trigger('click');

    expect(vi.mocked(exportThreads).mock.lastCall![3]).toBe(LABELS.en);
    expect(await languageStorage.getValue()).toBe('en');
  });
});

/** Opens the dialog with the options */
async function openOptions(): Promise<VueWrapper> {
  const page = await open();
  await findButton(page, 'Alle auswählen').trigger('click');
  await findButton(page, 'Weiter').trigger('click');

  return page;
}

describe('options', () => {
  it('are used for the export and remembered', async () => {
    const first = await openOptions();
    await first.get('dialog input').setValue(false);
    const page = await openOptions();
    expect(page.text()).toContain('Wähle mindestens eine Art von Dateien aus.');
    expect(isDisabled(page, 'Export starten')).toBe(true);

    await page.findAll('dialog input')[1]!.setValue(true);
    await findButton(page, 'Export starten').trigger('click');

    expect(vi.mocked(exportThreads).mock.lastCall![2]).toMatchObject({
      createHtmlFiles: false,
      createDocxFiles: true,
    });
  });
});

describe('export', () => {
  /** Starts an export that waits until the test decides how it ends */
  async function start(): Promise<RunningExport> {
    const { promise, resolve, reject } = Promise.withResolvers<ExportResult>();
    vi.mocked(exportThreads).mockReturnValue(promise);
    const page = await open();
    await findButton(page, 'Alle auswählen').trigger('click');
    await clickThroughExport(page);
    const parameters = vi.mocked(exportThreads).mock.lastCall!;

    return { page, resolve, reject, onProgress: parameters[5], signal: parameters[6] };
  }

  /** Whether the browser would ask before it closes the page */
  function isClosingPrevented(): boolean {
    return !dispatchEvent(new Event('beforeunload', { cancelable: true }));
  }

  it.each([
    ['downloadFromForum', 1],
    ['link', 0],
  ])('only asks for access to images if they are downloaded: %s', async (handling, requests) => {
    const page = await openOptions();
    await page.get(`input[value=${handling}]`).setValue(true);

    // Without waiting, because browsers only ask right after the click
    findButton(page, 'Export starten').element.click();

    expect(requestPermission).toHaveBeenCalledTimes(requests);
  });

  it('shows the progress, and locks the list', async () => {
    const { page, onProgress } = await start();
    expect(isDisabled(page, 'Weiter')).toBe(true);

    onProgress({ finished: 1, total: 3, current: CAKE, page: 4 });
    await flushPromises();

    expect(page.text()).toContain('„Kuchen“, Seite 4');
    expect(page.get('fieldset').element.disabled).toBe(true);
  });

  it('saves the ZIP file and shows the result', async () => {
    const { resolve } = await start();
    const zip = new Blob();
    expect(isClosingPrevented()).toBe(true);

    resolve({ zip, exportedCount: 3, failed: [], incomplete: [], unreadable: [] });
    await flushPromises();

    expect(document.activeElement?.textContent).toMatch(
      /3 Themen wurden exportiert\..*„Post Exporter .*\.zip“/,
    );
    expect(saveFile).toHaveBeenCalledExactlyOnceWith(zip, expect.stringMatching(/\.zip$/));
    expect(scrollTo).toHaveBeenCalledWith({ top: 0 });
    expect(isClosingPrevented()).toBe(false);
  });

  it('saves nothing if no thread was exported', async () => {
    const { resolve } = await start();

    resolve({ exportedCount: 0, failed: [], incomplete: [], unreadable: [] });
    await flushPromises();

    expect(saveFile).not.toHaveBeenCalled();
    expect(document.activeElement?.textContent).not.toContain('.zip');
  });

  it.each([
    ['Fertige Themen speichern', 1],
    ['Export verwerfen', 0],
  ])('can be cancelled, but asks first: %s', async (button, savedFiles) => {
    const { page, resolve, onProgress, signal } = await start();
    onProgress({ finished: 1, total: 3 });
    await flushPromises();

    await findButton(page, 'Abbrechen').trigger('click');
    expect(signal.aborted).toBe(false);

    await findButton(page, button).trigger('click');
    expect(signal.aborted).toBe(true);

    const stop = { threads: [{ group: GAMES, thread: CHESS }] };
    resolve({
      zip: new Blob(),
      exportedCount: 1,
      failed: [],
      incomplete: [],
      unreadable: [],
      stop,
    });
    await flushPromises();

    expect(page.text()).toContain('Der Export wurde abgebrochen.');
    expect(saveFile).toHaveBeenCalledTimes(savedFiles);
  });

  it('shows unexpected errors', async () => {
    const { page, reject } = await start();

    reject(new Error('Kaputt'));
    await flushPromises();

    expect(page.get('[role=alert]').text()).toBe('Kaputt');
  });
});

describe('problem report', () => {
  it('contains errors, also new ones, and is copied as the user edited it', async () => {
    const writeText = vi.fn<(text: string) => Promise<void>>();
    vi.stubGlobal('navigator', { userAgent: 'Testbrowser', clipboard: { writeText } });
    vi.mocked(loadThreads).mockRejectedValueOnce(new Error('Gesperrt'));
    const page = await open();
    await findButton(page, 'Problem melden').trigger('click');
    const report = page.get('textarea');
    expect(report.element.value).toContain('Error: Gesperrt');
    expect(report.element.value).toContain('Testbrowser');

    logProblem(new Error('Kaputt'));
    await flushPromises();
    expect(report.element.value).toContain('Error: Kaputt');

    await report.setValue('Gekürzt');
    await findButton(page, 'Problembericht kopieren').trigger('click');
    await flushPromises();

    expect(writeText).toHaveBeenCalledExactlyOnceWith('Gekürzt');
    expect(page.text()).toContain('Kopiert.');
  });
});
