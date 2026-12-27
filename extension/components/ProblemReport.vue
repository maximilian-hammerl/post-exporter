<script setup lang="ts">
import { computed, ref } from 'vue';
import { createProblemReport } from '@/utils/problem-report';
import { uiText } from '@/utils/ui-language';

const props = defineProps<{ status: Record<string, unknown> }>();

const isOpen = ref(false);
const editedReport = ref<string>();
const copiedReport = ref<string>();

/** Contains new problems until the user edits it. Opening it again starts over */
const report = computed({
  get: () => editedReport.value ?? createProblemReport(props.status),
  set: (value) => {
    editedReport.value = value;
  },
});

function onToggle(event: Event) {
  isOpen.value = (event.target as HTMLDetailsElement).open;
  editedReport.value = undefined;
}

async function copy() {
  const text = report.value;
  await navigator.clipboard.writeText(text);
  copiedReport.value = text;
}
</script>

<template>
  <details @toggle="onToggle">
    <summary>{{ uiText.problem.title }}</summary>
    <div v-if="isOpen" class="space-y-3 pt-3">
      <p>{{ uiText.problem.send }}</p>
      <p>{{ uiText.problem.content }}</p>
      <textarea
        v-model="report"
        rows="12"
        spellcheck="false"
        class="block w-full rounded-md border border-neutral-400 p-2 font-mono text-xs dark:border-neutral-600"
        :aria-label="uiText.problem.report"
      />
      <div class="flex flex-wrap items-center gap-4">
        <button type="button" class="button" @click="copy">{{ uiText.problem.copy }}</button>
        <p role="status">{{ copiedReport === report ? uiText.problem.copied : '' }}</p>
      </div>
    </div>
  </details>
</template>
