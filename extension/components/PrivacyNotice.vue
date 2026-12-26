<script setup lang="ts">
import { uiText } from '@/utils/ui-language';

const emit = defineEmits<{ agree: [] }>();
</script>

<template>
  <section class="space-y-3 rounded-lg border border-neutral-300 p-4 dark:border-neutral-700">
    <h2 class="font-medium">{{ uiText.privacy.title }}</h2>
    <p>{{ uiText.privacy.data }}</p>
    <p>{{ uiText.privacy.use }}</p>
    <p>{{ uiText.privacy.images }}</p>
    <div class="flex flex-wrap items-center gap-4">
      <button type="button" class="button button-primary" @click="emit('agree')">
        {{ uiText.privacy.agree }}
      </button>
      <a :href="uiText.privacy.policyUrl" target="_blank" class="underline">
        {{ uiText.privacy.policy }}
      </a>
    </div>
  </section>
</template>
