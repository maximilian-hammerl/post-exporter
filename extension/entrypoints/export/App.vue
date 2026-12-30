<script setup lang="ts">
import {
  computed,
  nextTick,
  onMounted,
  ref,
  shallowRef,
  useTemplateRef,
  watch,
  watchEffect,
} from 'vue';
import pLimit from 'p-limit';
import { version } from '@/package.json';
import ChangelogDialog from '@/components/ChangelogDialog.vue';
import ExportSummary from '@/components/ExportSummary.vue';
import GroupItem from '@/components/GroupItem.vue';
import PrivacyNotice from '@/components/PrivacyNotice.vue';
import ProblemReportDialog from '@/components/ProblemReportDialog.vue';
import { agreementStorage } from '@/utils/agreement';
import { type ChosenOptions, optionStorage } from '@/utils/chosen-option';
import { connect, type Connection } from '@/utils/connection/connection';
import { GroupListError, isFatalError, NoForumError } from '@/utils/connection/error';
import { parseForumUrl } from '@/utils/connection/forum-url';
import { describeError } from '@/utils/describe-error';
import { getErrorMessage } from '@/utils/error-message';
import { exportThreads, type ExportResult, type Progress } from '@/utils/exporter/export';
import type { ExportOptions } from '@/utils/exporter/option';
import type { Language } from '@/utils/language';
import { CONTACT_EMAIL, REPOSITORY_URL } from '@/utils/link';
import { logProblem, type ProblemStatus } from '@/utils/problem-report';
import { saveFile } from '@/utils/save';
import { loadGroups } from '@/utils/scraper/group';
import type { LoadPage, Warning } from '@/utils/scraper/page';
import { loadThreads, type Thread } from '@/utils/scraper/thread';
import {
  createSelections,
  findUnreadable,
  type GroupEntry,
  searchThreads,
} from '@/utils/thread-list';
import { labels, language, languageStorage, uiText } from '@/utils/ui-language';

// Users cannot change these yet
const HEAD = { author: true, postedAt: true, url: true };
const FIXED_OPTIONS: Omit<ExportOptions, keyof ChosenOptions> = {
  group: HEAD,
  thread: HEAD,
  post: { number: true, author: true, postedAt: true },
  saveImages: true,
  useImageFolder: true,
  useGroupFolders: true,
};

/** All at once would only finish at the very end, without any progress until then */
const MAX_LOADING_GROUPS = 4;

const parameters = new URLSearchParams(location.search);

/** Unknown until it is loaded */
const hasAgreed = ref<boolean>();
const areGroupsLoading = ref<boolean>(true);
const entries = shallowRef<GroupEntry[]>([]);
const groupWarnings = shallowRef<Warning[]>([]);
const query = ref<string>('');
const selectedIds = ref<Set<number>>(new Set<number>());
const options = ref<ChosenOptions>({ ...optionStorage.fallback });
/** Something that concerns the whole page */
const error = shallowRef<unknown>();

const controller = shallowRef<AbortController>();
const progress = shallowRef<Progress>();
const result = shallowRef<Omit<ExportResult, 'zip'>>();
const fileName = ref<string>();
/** Whether the user is asked if they really want to cancel. The export continues until they confirm */
const isCancelling = ref<boolean>(false);
const isDiscarded = ref<boolean>(false);
const isReportOpen = ref<boolean>(false);
const isChangelogOpen = ref<boolean>(false);
const outcome = useTemplateRef<HTMLElement>('outcome');

const foundEntries = computed<GroupEntry[]>(() => searchThreads(entries.value, query.value));
const isSearching = computed<boolean>(() => query.value.trim() !== '');
const hasNoFormat = computed<boolean>(
  () => !options.value.html && !options.value.docx && !options.value.txt,
);
const threadCount = computed<number>(() =>
  entries.value.reduce<number>((count, { threads }) => count + threads.length, 0),
);
const selectedGroupCount = computed<number>(
  () =>
    entries.value.filter(({ threads }) => threads.some(({ id }) => selectedIds.value.has(id)))
      .length,
);
const loadedCount = computed<number>(
  () => entries.value.filter(({ isLoading }) => !isLoading).length,
);
// Otherwise, "select all" and the export would leave out threads that appear later
const isLoading = computed<boolean>(
  () => areGroupsLoading.value || loadedCount.value < entries.value.length,
);
const status = computed<ProblemStatus>(() => ({
  version,
  browser: navigator.userAgent,
  language: language.value,
  options: options.value,
  groups: {
    total: entries.value.length,
    loaded: loadedCount.value,
    unreadable: groupWarnings.value.length,
  },
  threads: {
    total: threadCount.value,
    selected: selectedIds.value.size,
    unreadable: entries.value.reduce<number>((count, { warnings }) => count + warnings.length, 0),
  },
  progress: progress.value && {
    finished: progress.value.finished,
    total: progress.value.total,
    page: progress.value.page,
  },
  result: result.value && {
    exported: result.value.exportedCount,
    incomplete: result.value.incomplete.length,
    failed: result.value.failed.length,
    skipped: result.value.stop?.threads.length,
  },
  isCancelled: isDiscarded.value || (result.value?.stop !== undefined && !result.value.stop.error),
}));

function openConnection(signal?: AbortSignal): Connection & { forumUrl: URL } {
  const forumUrl = parseForumUrl(parameters.get('url') ?? '');

  return { forumUrl, ...connect(Number(parameters.get('tab')), forumUrl, signal) };
}

async function loadList(): Promise<void> {
  try {
    const { forumUrl, loadPage } = openConnection();
    const { items, warnings } = await loadGroups(forumUrl, loadPage);
    groupWarnings.value = warnings;
    entries.value = items.map<GroupEntry>((group) => ({
      group,
      threads: [],
      warnings: [],
      isLoading: true,
    }));
    areGroupsLoading.value = false;
    const limit = pLimit(MAX_LOADING_GROUPS);
    await Promise.all<void>(
      entries.value.map<Promise<void>>((entry) =>
        limit<[], void>(() => loadEntry(entry, loadPage)),
      ),
    );
  } catch (cause) {
    logProblem(cause);
    error.value =
      isFatalError(cause) || cause instanceof NoForumError
        ? cause
        : new GroupListError(getErrorMessage(cause));
  } finally {
    areGroupsLoading.value = false;
  }
}

/** A group that cannot be loaded does not affect the others */
async function loadEntry(entry: GroupEntry, loadPage: LoadPage): Promise<void> {
  const loadedEntry: GroupEntry = { ...entry, isLoading: false };

  try {
    const { items, warnings } = await loadThreads(entry.group, loadPage);
    loadedEntry.threads = items;
    loadedEntry.warnings = warnings;
  } catch (cause) {
    logProblem(cause, entry.group.url);
    loadedEntry.error = cause;

    if (isFatalError(cause)) {
      error.value = cause;
    }
  }

  entries.value = entries.value.map<GroupEntry>((other) =>
    other.group.id === entry.group.id ? loadedEntry : other,
  );
}

function select(threads: Thread[], isSelected: boolean): void {
  for (const { id } of threads) {
    if (isSelected) {
      selectedIds.value.add(id);
    } else {
      selectedIds.value.delete(id);
    }
  }
}

function selectFound(isSelected: boolean): void {
  select(
    foundEntries.value.flatMap<Thread>(({ threads }) => threads),
    isSelected,
  );
}

async function startExport(): Promise<void> {
  const { signal } = (controller.value = new AbortController());
  error.value = undefined;
  result.value = undefined;
  fileName.value = undefined;
  isCancelling.value = false;
  isDiscarded.value = false;
  // The browser then asks before it closes the page, which would lose everything exported so far
  window.onbeforeunload = (event: BeforeUnloadEvent): void => event.preventDefault();

  try {
    // Before anything else, because browsers only ask right after a click. If the user refuses, the result says so
    if (options.value.images) {
      await browser.permissions.request({ origins: ['https://*.yooco.de/*'] });
    }

    const { zip, ...rest } = await exportThreads(
      createSelections(entries.value, selectedIds.value),
      findUnreadable(entries.value, groupWarnings.value, selectedIds.value, labels.value),
      { ...FIXED_OPTIONS, ...options.value },
      labels.value,
      openConnection(signal),
      (value) => {
        progress.value = value;
      },
      signal,
    );

    if (isDiscarded.value) {
      return;
    }

    result.value = rest;

    if (zip) {
      fileName.value = `Post Exporter ${new Date().toLocaleDateString('sv')}.zip`;
      saveFile(zip, fileName.value);
    }
  } catch (cause) {
    logProblem(cause);
    error.value = cause;
  } finally {
    window.onbeforeunload = null;
    controller.value = undefined;
    progress.value = undefined;
    // The result is above the list, which can be very long. The focus makes screen readers read it
    await nextTick();
    outcome.value?.focus();
    scrollTo({ top: 0 });
  }
}

/** Ends the export early, but keeps the threads that are finished */
function saveFinished(): void {
  isCancelling.value = false;
  controller.value?.abort();
}

function discardExport(): void {
  isDiscarded.value = true;
  controller.value?.abort();
}

async function agree(): Promise<void> {
  hasAgreed.value = true;
  await agreementStorage.setValue(true);
  await loadList();
}

onMounted(async () => {
  // Options that are newer than the saved ones get their default
  options.value = { ...optionStorage.fallback, ...(await optionStorage.getValue()) };
  language.value = await languageStorage.getValue();
  hasAgreed.value = await agreementStorage.getValue();

  if (hasAgreed.value) {
    await loadList();
  }
});
watch<ChosenOptions>(options, (value) => optionStorage.setValue({ ...value }), { deep: true });
watch<Language>(language, (value) => languageStorage.setValue(value));
watchEffect(() => {
  document.documentElement.lang = language.value;
});
</script>

<template>
  <main class="mx-auto flex min-h-screen max-w-3xl flex-col gap-6 px-4 pt-8">
    <header class="space-y-3">
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-3">
          <img src="@/assets/icon.svg" alt="" class="size-10 rounded-lg" />
          <h1 class="font-title text-2xl font-extrabold">Post Exporter</h1>
        </div>
        <select
          v-model="language"
          class="rounded-md border border-neutral-400 bg-white px-2 py-1 dark:border-neutral-600 dark:bg-neutral-900"
          :aria-label="uiText.language"
        >
          <option value="de">Deutsch</option>
          <option value="en">English</option>
        </select>
      </div>
      <p class="text-neutral-600 dark:text-neutral-400">{{ uiText.keepTabOpen }}</p>
    </header>

    <div ref="outcome" tabindex="-1" class="empty:hidden">
      <p
        v-if="error"
        role="alert"
        class="rounded-lg border border-red-700 p-4 text-red-700 dark:border-red-400 dark:text-red-400"
      >
        {{ describeError(error, labels) }}
      </p>
      <p v-if="isDiscarded" role="status">{{ labels.cancelled }}</p>
      <ExportSummary v-if="result" :result="result" :file-name="fileName" />
    </div>

    <details v-if="groupWarnings.length > 0" open class="text-red-700 dark:text-red-400">
      <summary>{{ uiText.unreadableGroups(groupWarnings.length) }}</summary>
      <ul class="list-disc pl-5 text-sm">
        <li v-for="(warning, index) in groupWarnings" :key="index">
          {{ warning.excerpt }} ({{ warning.reason }})
        </li>
      </ul>
    </details>

    <PrivacyNotice v-if="hasAgreed === false" @agree="agree" />
    <p v-else-if="areGroupsLoading" role="status">{{ uiText.loadingGroups }}</p>
    <p v-else-if="entries.length === 0 && groupWarnings.length === 0 && !error">
      {{ uiText.noGroups }}
    </p>

    <!-- Changes during an export would have no effect -->
    <fieldset v-if="entries.length > 0" :disabled="controller !== undefined" class="space-y-4">
      <div class="flex flex-wrap gap-x-6 gap-y-2">
        <label
          v-for="(text, option) in uiText.options"
          :key="option"
          class="flex items-center gap-2"
        >
          <input v-model="options[option]" type="checkbox" class="size-4 accent-turquoise" />
          {{ text }}
        </label>
      </div>
      <div class="flex flex-wrap items-center gap-2">
        <input
          v-model="query"
          type="search"
          class="min-w-60 grow rounded-md border border-neutral-400 px-3 py-2 dark:border-neutral-600"
          :placeholder="uiText.search"
          :aria-label="uiText.search"
        />
        <button type="button" class="button" :disabled="isLoading" @click="selectFound(true)">
          {{ isSearching ? uiText.selectFound : uiText.selectAll }}
        </button>
        <button type="button" class="button" :disabled="isLoading" @click="selectFound(false)">
          {{ isSearching ? uiText.unselectFound : uiText.unselectAll }}
        </button>
      </div>
      <p v-if="foundEntries.length === 0">{{ uiText.nothingFound }}</p>
      <ul
        v-else
        class="overflow-hidden rounded-lg border border-neutral-300 dark:border-neutral-700"
      >
        <GroupItem
          v-for="entry in foundEntries"
          :key="entry.group.id"
          :entry="entry"
          :selected-ids="selectedIds"
          :is-searching="isSearching"
          @select="select"
        />
      </ul>
    </fieldset>

    <footer
      v-if="entries.length > 0"
      class="sticky bottom-0 flex flex-wrap items-center gap-4 border-t border-neutral-300 bg-white py-4 dark:border-neutral-700 dark:bg-neutral-900"
    >
      <!-- These buttons replace each other, so they ignore the second click of a double click -->
      <!-- Not before the export is running, because the browser may ask for access to images first -->
      <template v-if="progress">
        <div class="min-w-0 grow basis-60">
          <progress
            class="progress"
            aria-labelledby="progress"
            :value="progress.finished"
            :max="progress.total"
          />
          <p id="progress" role="status">
            {{ uiText.progress(progress.finished, progress.total) }}
          </p>
          <p v-if="isCancelling" role="alert">{{ uiText.confirmCancel }}</p>
          <p v-else class="truncate text-sm text-neutral-600 dark:text-neutral-400">
            {{
              progress.current
                ? uiText.currentThread(progress.current.title, progress.page ?? 1)
                : uiText.creatingZip
            }}
          </p>
        </div>
        <div class="flex flex-wrap gap-4">
          <template v-if="isCancelling">
            <button
              type="button"
              class="button button-primary"
              :disabled="progress.finished === 0"
              @click="$event.detail > 1 || saveFinished()"
            >
              {{ uiText.saveFinished }}
            </button>
            <button type="button" class="button" @click="$event.detail > 1 || discardExport()">
              {{ uiText.discardExport }}
            </button>
          </template>
          <button
            type="button"
            class="button"
            @click="$event.detail > 1 || (isCancelling = !isCancelling)"
          >
            {{ isCancelling ? uiText.continueExport : uiText.cancel }}
          </button>
        </div>
      </template>
      <template v-else>
        <p class="grow" role="status">
          {{
            isLoading
              ? uiText.loadingThreads(loadedCount, entries.length)
              : hasNoFormat
                ? uiText.missingFormat
                : uiText.selected(selectedIds.size, threadCount, selectedGroupCount)
          }}
        </p>
        <button
          type="button"
          class="button button-primary"
          :disabled="controller !== undefined || isLoading || hasNoFormat || selectedIds.size === 0"
          @click="$event.detail > 1 || startExport()"
        >
          {{ uiText.startExport }}
        </button>
      </template>
    </footer>

    <!-- At the bottom of the window if the page is short -->
    <div class="mt-auto space-y-2 pb-6 text-sm text-neutral-600 dark:text-neutral-400">
      <p>
        {{ uiText.contact }}
        <!-- The address is visible, because the link does nothing without an email program -->
        <a :href="`mailto:${CONTACT_EMAIL}`" target="_blank" class="underline">{{
          CONTACT_EMAIL
        }}</a>
        ·
        <button type="button" class="underline" @click="isReportOpen = true">
          {{ uiText.problem.title }}
        </button>
      </p>
      <p>
        {{ uiText.version(version) }} ·
        <button type="button" class="underline" @click="isChangelogOpen = true">
          {{ uiText.changelog }}
        </button>
        ·
        <a :href="uiText.privacy.policyUrl" target="_blank" class="underline">{{
          uiText.privacy.policy
        }}</a>
        ·
        <a :href="REPOSITORY_URL" target="_blank" class="underline">{{ uiText.sourceCode }}</a>
      </p>
    </div>

    <ProblemReportDialog v-model:is-open="isReportOpen" :status="status" />
    <ChangelogDialog v-model:is-open="isChangelogOpen" />
  </main>
</template>
