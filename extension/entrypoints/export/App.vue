<script setup lang="ts">
import { onMounted, ref, shallowRef } from 'vue';
import { connect } from '@/utils/connection/connection';
import { parseForumUrl } from '@/utils/connection/forum-url';
import { exportThreads, type ExportResult, type Progress } from '@/utils/exporter/export';
import { LABELS } from '@/utils/exporter/label';
import type { ExportOptions } from '@/utils/exporter/option';
import type { Selection } from '@/utils/exporter/path';
import { saveFile } from '@/utils/save';
import { type Group, loadGroups } from '@/utils/scraper/group';
import { loadThreads } from '@/utils/scraper/thread';

// Only a placeholder to try the export, until there is a real UI
const HEAD = { author: true, postedAt: true, url: true };
const OPTIONS: ExportOptions = {
  group: HEAD,
  thread: HEAD,
  post: { number: true, author: true, postedAt: true },
  images: true,
  newestFirst: false,
  html: true,
  txt: true,
  saveImages: true,
  useImageFolder: true,
  useGroupFolders: true,
};

const parameters = new URLSearchParams(location.search);
const status = ref('Loading your groups…');
const groups = shallowRef<Group[]>([]);
const result = shallowRef<ExportResult>();
const controller = shallowRef<AbortController>();

function openConnection(signal?: AbortSignal) {
  const forumUrl = parseForumUrl(parameters.get('url') ?? '');

  return { forumUrl, ...connect(Number(parameters.get('tab')), forumUrl, signal) };
}

function showProgress({ finished, total, current, page }: Progress) {
  status.value = `${finished} of ${total} threads finished. ${current ? `Exporting "${current.title}", page ${page}…` : 'Creating the ZIP file…'}`;
}

async function exportAll() {
  const { signal } = (controller.value = new AbortController());
  result.value = undefined;

  try {
    const connection = openConnection(signal);
    const selections: Selection[] = [];
    let unreadableCount = 0;

    for (const group of groups.value) {
      status.value = `Loading the threads of "${group.title}"…`;
      const { items, warnings } = await loadThreads(group, connection.loadPage);
      unreadableCount += warnings.length;
      selections.push({ group, threads: items });
    }

    const { zip, ...rest } = await exportThreads(
      selections,
      OPTIONS,
      LABELS.de,
      connection,
      showProgress,
      signal,
    );
    result.value = rest;
    status.value = `${rest.exportedCount} threads exported, ${unreadableCount} could not be read`;

    if (zip) {
      saveFile(zip, `Post Exporter ${new Date().toLocaleDateString('sv')}.zip`);
    }
  } catch (error) {
    status.value = signal.aborted ? 'Cancelled' : String(error);
  } finally {
    controller.value = undefined;
  }
}

onMounted(async () => {
  try {
    const { forumUrl, loadPage } = openConnection();
    const { items, warnings } = await loadGroups(forumUrl, loadPage);
    groups.value = items;
    status.value = `${forumUrl.hostname}: ${items.length} groups found, ${warnings.length} could not be read`;
  } catch (error) {
    status.value = String(error);
  }
});
</script>

<template>
  <h1>Post Exporter</h1>
  <p>Keep the forum tab open.</p>
  <p id="status">{{ status }}</p>
  <button v-if="controller" id="cancel" type="button" @click="controller.abort()">Cancel</button>
  <button v-else id="export" type="button" :disabled="groups.length === 0" @click="exportAll">
    Export all threads
  </button>
  <div v-if="result" id="result">
    <template v-if="result.stop">
      <h2>Stopped early: {{ result.stop.error.message }}</h2>
      <ul>
        <li v-for="{ group, thread } in result.stop.threads" :key="thread.id">
          {{ group.title }}: {{ thread.title }}
        </li>
      </ul>
    </template>
    <template v-if="result.failed.length > 0">
      <h2>Failed</h2>
      <ul>
        <li v-for="{ group, thread, reason } in result.failed" :key="thread.id">
          {{ group.title }}: {{ thread.title }}: {{ reason }}
        </li>
      </ul>
    </template>
    <template v-if="result.incomplete.length > 0">
      <h2>Incomplete</h2>
      <ul>
        <li
          v-for="{ group, thread, warnings, missingImages } in result.incomplete"
          :key="thread.id"
        >
          {{ group.title }}: {{ thread.title }}
          <ul>
            <li v-for="(warning, index) in warnings" :key="index">
              Post "{{ warning.excerpt }}": {{ warning.reason }}
            </li>
            <li v-for="{ url, reason } in missingImages" :key="url.href">
              {{ url.href }}: {{ reason }}
            </li>
          </ul>
        </li>
      </ul>
    </template>
  </div>
</template>
