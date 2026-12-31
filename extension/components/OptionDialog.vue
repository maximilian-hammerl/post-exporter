<script setup lang="ts">
import { computed } from 'vue';
import OptionChoice from '@/components/OptionChoice.vue';
import PageDialog from '@/components/PageDialog.vue';
import type { ChosenOptions } from '@/utils/chosen-option';
import { createSubtitle } from '@/utils/exporter/subtitle';
import { labels, uiText } from '@/utils/ui-language';

defineProps<{ title: string }>();
const emit = defineEmits<{ start: [] }>();
const isOpen = defineModel<boolean>('isOpen', { required: true });
const options = defineModel<ChosenOptions>('options', { required: true });

const EXAMPLE = { author: 'Anna', postedAt: '2026-08-18T16:03' };

const hasNoFormat = computed<boolean>(
  () =>
    !options.value.createHtmlFiles &&
    !options.value.createDocxFiles &&
    !options.value.createTxtFiles,
);
const example = computed<string | undefined>(() =>
  createSubtitle(
    EXAMPLE,
    options.value,
    labels.value,
    options.value.includeNumbersAbovePosts ? '(1/12)' : undefined,
  ),
);
</script>

<template>
  <PageDialog v-model:is-open="isOpen" :title="title">
    <div class="space-y-6">
      <fieldset class="space-y-2">
        <legend class="font-medium">{{ uiText.formats.question }}</legend>
        <p class="text-sm text-neutral-600 dark:text-neutral-400">{{ uiText.formats.hint }}</p>
        <OptionChoice
          v-for="(text, option) in uiText.formats.choices"
          :key="option"
          v-model="options[option]"
          type="checkbox"
          v-bind="text"
        />
      </fieldset>
      <fieldset class="space-y-2">
        <legend class="font-medium">{{ uiText.images.question }}</legend>
        <OptionChoice
          v-model="options.includeImages"
          type="radio"
          group="images"
          :value="false"
          v-bind="uiText.images.skip"
        />
        <OptionChoice
          v-model="options.includeImages"
          type="radio"
          group="images"
          :value="true"
          v-bind="uiText.images.save"
        />
      </fieldset>
      <fieldset class="space-y-2">
        <legend class="font-medium">{{ uiText.details.question }}</legend>
        <div class="flex flex-wrap gap-x-6 gap-y-2">
          <!-- The links belong to the titles -->
          <OptionChoice
            v-for="(label, option) in uiText.details.choices"
            :key="option"
            v-model="options[option]"
            type="checkbox"
            :label="label"
            :disabled="
              option === 'includeGroupAndThreadLinks' && !options.includeGroupAndThreadTitles
            "
          />
        </div>
        <p class="text-sm text-neutral-600 dark:text-neutral-400">
          {{ uiText.details.example(example) }}
        </p>
      </fieldset>
      <fieldset class="space-y-2">
        <legend class="font-medium">{{ uiText.order.question }}</legend>
        <div class="flex flex-wrap gap-x-6 gap-y-2">
          <OptionChoice
            v-model="options.showNewestPostsFirst"
            type="radio"
            group="order"
            :value="false"
            :label="uiText.order.oldestToNewest"
          />
          <OptionChoice
            v-model="options.showNewestPostsFirst"
            type="radio"
            group="order"
            :value="true"
            :label="uiText.order.newestToOldest"
          />
        </div>
      </fieldset>
    </div>
    <template #footer>
      <p class="grow" role="status">{{ hasNoFormat ? uiText.missingFormat : '' }}</p>
      <!-- The dialog can open below the mouse, so these ignore the second click of a double click -->
      <button type="button" class="button" @click="$event.detail > 1 || (isOpen = false)">
        {{ uiText.back }}
      </button>
      <button
        type="button"
        class="button button-primary"
        :disabled="hasNoFormat"
        @click="$event.detail > 1 || emit('start')"
      >
        {{ uiText.startExport }}
      </button>
    </template>
  </PageDialog>
</template>
