<script setup lang="ts">
import PageDialog from '@/components/PageDialog.vue';
import { findChanges } from '@/utils/changelog';
import { language, uiText } from '@/utils/ui-language';

const isOpen = defineModel<boolean>('isOpen', { required: true });
</script>

<template>
  <PageDialog v-model:is-open="isOpen" :title="uiText.changelog">
    <div v-for="changes in findChanges(language)" :key="changes.version">
      <h3 class="font-medium">{{ uiText.version(changes.version) }}</h3>
      <p class="whitespace-pre-line">{{ changes.text }}</p>
    </div>
  </PageDialog>
</template>
