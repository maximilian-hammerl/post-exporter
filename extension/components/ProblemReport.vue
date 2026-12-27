<script setup lang="ts">
import { ref } from 'vue';
import { createProblemReport } from '@/utils/problem-report';
import { uiText } from '@/utils/ui-language';

const props = defineProps<{ status: Record<string, unknown> }>();

const report = ref('');
const isCopied = ref(false);

/** Only when it is opened, so that it does not change while the user edits it */
function onToggle(event: Event) {
  if ((event.target as HTMLDetailsElement).open) {
    report.value = createProblemReport(props.status);
    isCopied.value = false;
  }
}

async function copy() {
  await navigator.clipboard.writeText(report.value);
  isCopied.value = true;
}
</script>

<template>
  <details @toggle="onToggle">
    <summary>{{ uiText.problem.title }}</summary>
    <div class="space-y-3 pt-3">
      <p>{{ uiText.problem.send }}</p>
      <p>{{ uiText.problem.content }}</p>
      <textarea
        v-model="report"
        rows="12"
        spellcheck="false"
        class="block w-full rounded-md border border-neutral-400 p-2 font-mono text-xs dark:border-neutral-600"
        :aria-label="uiText.problem.report"
        @input="isCopied = false"
      />
      <div class="flex flex-wrap items-center gap-4">
        <button type="button" class="button" @click="copy">{{ uiText.problem.copy }}</button>
        <p role="status">{{ isCopied ? uiText.problem.copied : '' }}</p>
      </div>
    </div>
  </details>
</template>
