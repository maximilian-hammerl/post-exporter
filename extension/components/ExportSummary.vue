<script setup lang="ts">
import type { ExportResult } from '@/utils/exporter/export';
import { describeError, UI_TEXT } from '@/utils/ui-text';

defineProps<{ result: Omit<ExportResult, 'zip'> }>();
</script>

<template>
  <section class="space-y-3 rounded-lg border border-neutral-300 p-4 dark:border-neutral-700">
    <p class="font-medium">{{ UI_TEXT.exported(result.exportedCount) }}</p>
    <template v-if="result.stop">
      <p class="text-red-700 dark:text-red-400">{{ describeError(result.stop.error) }}</p>
      <h2 class="font-medium">{{ UI_TEXT.stopped }}</h2>
      <ul class="list-disc pl-5 wrap-anywhere">
        <li v-for="{ group, thread } in result.stop.threads" :key="thread.id">
          {{ group.title }}: {{ thread.title }}
        </li>
      </ul>
    </template>
    <template v-if="result.failed.length > 0">
      <h2 class="font-medium">{{ UI_TEXT.failedThreads }}</h2>
      <ul class="list-disc pl-5 wrap-anywhere">
        <li v-for="{ group, thread, reason } in result.failed" :key="thread.id">
          {{ group.title }}: {{ thread.title }} ({{ reason }})
        </li>
      </ul>
    </template>
    <template v-if="result.incomplete.length > 0">
      <h2 class="font-medium">{{ UI_TEXT.incompleteThreads }}</h2>
      <ul class="list-disc pl-5 wrap-anywhere">
        <li
          v-for="{ group, thread, warnings, missingImages } in result.incomplete"
          :key="thread.id"
        >
          {{ group.title }}: {{ thread.title }}
          <ul class="list-disc pl-5 text-sm">
            <li v-for="(warning, index) in warnings" :key="index">
              {{ UI_TEXT.post }} „{{ warning.excerpt }}“ ({{ warning.reason }})
            </li>
            <li v-for="{ url, reason } in missingImages" :key="url.href">
              {{ url.href }} ({{ reason }})
            </li>
          </ul>
        </li>
      </ul>
    </template>
  </section>
</template>
