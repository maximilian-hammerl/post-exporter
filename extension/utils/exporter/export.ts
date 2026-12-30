import type { Connection } from '../connection/connection';
import { type FatalError, isFatalError } from '../connection/error';
import { describeError } from '../describe-error';
import { logProblem } from '../problem-report';
import type { Group } from '../scraper/group';
import type { Warning } from '../scraper/page';
import { loadPosts } from '../scraper/post';
import type { Thread } from '../scraper/thread';
import type { Labels } from './label';
import type { ExportOptions } from './option';
import { createPaths, type Selection } from './path';
import { createReport, type Unreadable } from './report';
import { createThreadFiles, type MissingImage, type ThreadFiles } from './thread-file';
import { createZip, type ExportFile } from './zip';

export type Progress = {
  /** How many threads are finished, including the ones that failed */
  finished: number;
  total: number;
  /** The thread that is being exported. Missing at the end */
  current?: Thread;
  /** Which page of the thread is being loaded. How many there are is not known in advance */
  page?: number;
};

export type ThreadReport = {
  group: Group;
  thread: Thread;
};

/** The ZIP file does not contain this thread */
export type FailedThread = ThreadReport & { reason: string };

/** The ZIP file contains this thread, but not everything in it */
export type IncompleteThread = ThreadReport & {
  /** Posts that could not be read */
  warnings: Warning[];
  missingImages: MissingImage[];
};

export type ExportResult = {
  /** Missing if no thread was exported */
  zip?: Blob;
  exportedCount: number;
  failed: FailedThread[];
  incomplete: IncompleteThread[];
  unreadable: Unreadable[];
  /** Why the export ended early. The ZIP file then only contains the threads before that */
  stop?: {
    /** Missing if the user cancelled the export */
    error?: FatalError;
    /** Threads that were not exported because of it */
    threads: ThreadReport[];
  };
};

/**
 * Exports threads one after another into a ZIP file.
 *
 * If something is missing, the ZIP file contains a list of it. A thread that fails does not stop the others. If all
 * further ones would fail as well, for example because the user is no longer logged in, or if the user cancels the export,
 * it ends early, but keeps what it has.
 *
 * @param unreadable What is missing as well, although nobody could select it
 * @param signal Cancels the export. The thread that is being exported is then left out
 */
export async function exportThreads(
  selections: Selection[],
  unreadable: Unreadable[],
  options: ExportOptions,
  labels: Labels,
  { loadPage, loadImage }: Connection,
  onProgress: (progress: Progress) => void,
  signal: AbortSignal,
): Promise<ExportResult> {
  const paths = createPaths(selections, options.useGroupFolders, labels);
  const result: ExportResult = { exportedCount: 0, failed: [], incomplete: [], unreadable };

  async function* createFiles(): AsyncGenerator<ExportFile> {
    for (const [index, path] of paths.entries()) {
      const { group, thread } = path;
      let threadFiles: ThreadFiles & { warnings: Warning[] };
      let page = 0;

      try {
        threadFiles = await untilAborted<typeof threadFiles>(async () => {
          const posts = await loadPosts(thread, (url) => {
            // The export has already ended, but this can still be running
            signal.throwIfAborted();
            page++;
            onProgress({ finished: index, total: paths.length, current: thread, page });

            return loadPage(url);
          });
          const files = await createThreadFiles(path, posts, options, labels, loadImage);

          return { ...files, warnings: posts.warnings };
        }, signal);
      } catch (error) {
        if (signal.aborted) {
          result.stop = { threads: paths.slice(index) };
          break;
        }

        logProblem(error, thread.url);

        if (isFatalError(error)) {
          result.stop = { error, threads: paths.slice(index) };
          break;
        }

        result.failed.push({ group, thread, reason: describeError(error, labels) });
        continue;
      }

      const { files, missingImages, warnings } = threadFiles;

      if (warnings.length > 0 || missingImages.length > 0) {
        result.incomplete.push({ group, thread, warnings, missingImages });
      }

      result.exportedCount++;
      yield* files;
    }

    if (!result.stop) {
      onProgress({ finished: paths.length, total: paths.length });
    }

    const report = createReport(result, labels);

    if (report) {
      yield { path: `${labels.reportName}.txt`, content: report };
    }
  }

  const zip = await createZip(createFiles());

  return result.exportedCount > 0 ? { ...result, zip } : result;
}

/** Fails as soon as the signal is aborted, without waiting for requests that are still running */
async function untilAborted<Value>(run: () => Promise<Value>, signal: AbortSignal): Promise<Value> {
  signal.throwIfAborted();
  const { promise: aborted, reject } = Promise.withResolvers<never>();
  const onAbort = (): void => reject(signal.reason);
  signal.addEventListener<'abort'>('abort', onAbort);

  try {
    return await Promise.race<Value>([run(), aborted]);
  } finally {
    signal.removeEventListener<'abort'>('abort', onAbort);
  }
}
