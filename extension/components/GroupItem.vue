<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import { isFatalError } from '@/utils/connection/error';
import { describeError } from '@/utils/describe-error';
import { createSubtitle } from '@/utils/exporter/subtitle';
import type { Thread } from '@/utils/scraper/thread';
import type { GroupEntry } from '@/utils/thread-list';
import { labels, uiText } from '@/utils/ui-language';

const props = defineProps<{
  /** While searching, only contains the threads that were found */
  entry: GroupEntry;
  selectedIds: ReadonlySet<number>;
  isSearching: boolean;
}>();

const emit = defineEmits<{ select: [threads: Thread[], isSelected: boolean] }>();

const isOpen = ref<boolean>(props.isSearching);
const selectedCount = computed<number>(
  () => props.entry.threads.filter(({ id }) => props.selectedIds.has(id)).length,
);
const isComplete = computed<boolean>(
  () => selectedCount.value > 0 && selectedCount.value === props.entry.threads.length,
);

// Shows what was found right away
watch<boolean>(
  () => props.isSearching,
  (isSearching) => {
    isOpen.value = isSearching;
  },
);

function isChecked(event: Event): boolean {
  return (event.target as HTMLInputElement).checked;
}
</script>

<template>
  <li class="border-b border-neutral-200 last:border-b-0 dark:border-neutral-700">
    <!-- Shows that a click anywhere on the button opens the group -->
    <div
      class="flex items-center gap-3 px-4 has-[button:hover]:bg-neutral-100 dark:has-[button:hover]:bg-neutral-800"
    >
      <input
        type="checkbox"
        class="size-4 shrink-0 accent-turquoise"
        :aria-label="entry.group.title"
        :checked="isComplete"
        :indeterminate="selectedCount > 0 && !isComplete"
        :disabled="entry.threads.length === 0"
        @change="emit('select', entry.threads, isChecked($event))"
      />
      <button
        type="button"
        class="flex min-w-0 grow items-center gap-3 py-2 text-left"
        :aria-expanded="isOpen"
        @click="isOpen = !isOpen"
      >
        <span
          aria-hidden="true"
          class="w-3 shrink-0 pb-1 text-center text-2xl leading-none transition-transform"
          :class="{ 'rotate-90': isOpen }"
          >›</span
        >
        <span class="min-w-0 wrap-anywhere">
          <span class="font-medium">{{ entry.group.title }}</span>
          <span class="block text-sm text-neutral-600 dark:text-neutral-400">
            <template v-if="entry.isLoading">{{ uiText.loading }}</template>
            <template v-else-if="entry.threads.length > 0">
              {{ uiText.selectedInGroup(selectedCount, entry.threads.length) }}
            </template>
            <template v-else-if="!entry.error && entry.warnings.length === 0">
              {{ uiText.noThreads }}
            </template>
          </span>
        </span>
      </button>
      <a
        :href="entry.group.url.href"
        target="_blank"
        class="icon-link"
        rel="noreferrer"
        :title="uiText.openInForum"
        :aria-label="`${entry.group.title}: ${uiText.openInForum}`"
        >↗</a
      >
    </div>
    <p v-if="entry.error" class="pr-4 pb-3 pl-17 text-sm text-red-700 dark:text-red-400">
      {{ uiText.failedGroup }}
      <!-- Otherwise, the page already explains it at the top -->
      <template v-if="!isFatalError(entry.error)"
        >({{ describeError(entry.error, labels) }})</template
      >
    </p>
    <details
      v-if="entry.warnings.length > 0"
      class="pr-4 pb-3 pl-17 text-sm text-red-700 dark:text-red-400"
    >
      <summary>{{ uiText.unreadableThreads(entry.warnings.length) }}</summary>
      <ul class="list-disc pl-5">
        <li v-for="(warning, index) in entry.warnings" :key="index">
          {{ warning.excerpt }} ({{ warning.reason }})
        </li>
      </ul>
    </details>
    <ul v-if="isOpen && entry.threads.length > 0" class="pb-3">
      <!-- Browsers skip rows outside the visible area, because a group can have thousands of threads -->
      <li
        v-for="thread in entry.threads"
        :key="thread.id"
        class="flex items-center gap-3 pr-4 pl-17 [contain-intrinsic-size:auto_3rem] [content-visibility:auto]"
      >
        <label class="flex min-w-0 grow items-center gap-3 py-1">
          <input
            type="checkbox"
            class="size-4 shrink-0 accent-turquoise"
            :checked="selectedIds.has(thread.id)"
            @change="emit('select', [thread], isChecked($event))"
          />
          <span class="min-w-0 wrap-anywhere">
            {{ thread.title }}
            <span class="block text-sm text-neutral-600 dark:text-neutral-400">
              {{ createSubtitle(thread, { includeUsernames: true, includeDates: true }, labels) }}
            </span>
          </span>
        </label>
        <a
          :href="thread.url.href"
          target="_blank"
          class="icon-link"
          rel="noreferrer"
          :title="uiText.openInForum"
          :aria-label="`${thread.title}: ${uiText.openInForum}`"
          >↗</a
        >
      </li>
    </ul>
  </li>
</template>
