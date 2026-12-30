<script setup lang="ts">
import type { ExportResult } from '@/utils/exporter/export';
import { describeStop, describeUnreadable } from '@/utils/exporter/report';
import { labels, uiText } from '@/utils/ui-language';

defineProps<{
  result: Omit<ExportResult, 'zip'>;
  /** Missing if no thread was exported */
  fileName?: string;
}>();
</script>

<template>
  <section
    class="space-y-3 rounded-lg border p-4"
    :class="
      fileName ? 'border-turquoise bg-turquoise/15' : 'border-neutral-300 dark:border-neutral-700'
    "
  >
    <p class="text-xl font-semibold">{{ uiText.exported(result.exportedCount) }}</p>
    <p v-if="fileName" class="wrap-anywhere">{{ uiText.saved(fileName) }}</p>
    <template v-if="result.stop">
      <p :class="{ 'text-red-700 dark:text-red-400': result.stop.error }">
        {{ describeStop(result.stop, labels) }}
      </p>
      <!-- Can be hundreds -->
      <details>
        <summary class="font-medium">
          {{ labels.missingThreads(result.stop.threads.length) }}
        </summary>
        <ul class="list-disc pl-5 wrap-anywhere">
          <li v-for="{ group, thread } in result.stop.threads" :key="thread.id">
            {{ group.title }}: {{ thread.title }}
          </li>
        </ul>
      </details>
    </template>
    <template v-if="result.unreadable.length > 0">
      <h2 class="font-medium">{{ labels.unreadable }}</h2>
      <ul class="list-disc pl-5 wrap-anywhere">
        <li v-for="(missing, index) in result.unreadable" :key="index">
          {{ describeUnreadable(missing, labels) }} ({{ missing.reason }})
        </li>
      </ul>
    </template>
    <template v-if="result.failed.length > 0">
      <h2 class="font-medium">{{ labels.failedThreads }}</h2>
      <ul class="list-disc pl-5 wrap-anywhere">
        <li v-for="{ group, thread, reason } in result.failed" :key="thread.id">
          {{ group.title }}: {{ thread.title }} ({{ reason }})
        </li>
      </ul>
    </template>
    <template v-if="result.incomplete.length > 0">
      <h2 class="font-medium">{{ labels.incompleteThreads }}</h2>
      <ul class="list-disc pl-5 wrap-anywhere">
        <li
          v-for="{ group, thread, warnings, missingImages } in result.incomplete"
          :key="thread.id"
        >
          {{ group.title }}: {{ thread.title }}
          <ul class="list-disc pl-5 text-sm">
            <li v-for="(warning, index) in warnings" :key="index">
              {{ labels.post }} {{ labels.quote(warning.excerpt) }} ({{ warning.reason }})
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
