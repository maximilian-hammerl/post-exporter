<script setup lang="ts">
import { computed, ref, watch } from 'vue';
import PageDialog from '@/components/PageDialog.vue';
import { createProblemReport, type ProblemStatus } from '@/utils/problem-report';
import { uiText } from '@/utils/ui-language';

const props = defineProps<{ status: ProblemStatus }>();
const isOpen = defineModel<boolean>('isOpen', { required: true });

const editedReport = ref<string>();
const copiedReport = ref<string>();

/** Contains new problems until the user edits it */
const report = computed<string>({
  get: () => editedReport.value ?? createProblemReport(props.status),
  set: (value) => {
    editedReport.value = value;
  },
});

// Starts over whenever it is opened
watch<boolean>(isOpen, () => {
  editedReport.value = undefined;
  copiedReport.value = undefined;
});

async function copy(): Promise<void> {
  const text = report.value;
  await navigator.clipboard.writeText(text);
  copiedReport.value = text;
}
</script>

<template>
  <PageDialog v-model:is-open="isOpen" :title="uiText.problem.title">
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
  </PageDialog>
</template>
