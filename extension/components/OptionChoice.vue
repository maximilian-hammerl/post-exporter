<script setup lang="ts">
defineProps<{
  type: 'checkbox' | 'radio';
  /** Only one choice of a group can be selected */
  group?: string;
  /** What selecting this choice of a group means */
  value?: boolean;
  label: string;
  description?: string;
  disabled?: boolean;
}>();
const model = defineModel<boolean>({ required: true });
</script>

<template>
  <label class="flex items-start gap-2 has-disabled:opacity-50">
    <input
      v-model="model"
      :type="type"
      :name="group"
      :value="value"
      :disabled="disabled"
      class="mt-1 size-4 shrink-0 accent-turquoise"
    />
    <span>
      {{ label }}
      <span v-if="description" class="block text-sm text-neutral-600 dark:text-neutral-400">
        {{ description }}
      </span>
    </span>
  </label>
</template>
