<script setup lang="ts">
import { useTemplateRef, watchPostEffect } from 'vue';
import { uiText } from '@/utils/ui-language';

defineProps<{ title: string }>();
const isOpen = defineModel<boolean>('isOpen', { required: true });

const dialog = useTemplateRef<HTMLDialogElement>('dialog');

watchPostEffect(() => {
  if (isOpen.value) {
    dialog.value?.showModal();
  } else {
    dialog.value?.close();
  }
});
</script>

<template>
  <!-- Browsers also close it with the Escape key -->
  <dialog
    ref="dialog"
    class="m-auto max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl flex-col rounded-lg border border-neutral-300 bg-white text-neutral-900 backdrop:bg-black/50 open:flex dark:border-neutral-700 dark:bg-neutral-900 dark:text-neutral-100"
    :aria-label="title"
    @close="isOpen = false"
  >
    <div class="flex items-center justify-between gap-4 p-4">
      <h2 class="text-lg font-medium">{{ title }}</h2>
      <button v-if="!$slots.footer" type="button" class="button" @click="isOpen = false">
        {{ uiText.close }}
      </button>
    </div>
    <template v-if="isOpen">
      <div class="space-y-3 overflow-y-auto px-4 pb-4">
        <slot />
      </div>
      <!-- Always visible, even if the content has to be scrolled. Must contain a button to close the dialog -->
      <div
        v-if="$slots.footer"
        class="flex flex-wrap items-center justify-end gap-4 border-t border-neutral-300 p-4 dark:border-neutral-700"
      >
        <slot name="footer" />
      </div>
    </template>
  </dialog>
</template>
