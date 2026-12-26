import { computed, ref } from 'vue';
import { storage } from 'wxt/utils/storage';
import { LABELS } from './exporter/label';
import type { Language } from './language';
import { UI_TEXTS } from './ui-text';

/** Follows the browser until the user chooses a language */
export const languageStorage = storage.defineItem<Language>('local:language', {
  fallback: navigator.language.startsWith('de') ? 'de' : 'en',
});

/** Language of the page and of exported files */
export const language = ref(languageStorage.fallback);
export const uiText = computed(() => UI_TEXTS[language.value]);
export const labels = computed(() => LABELS[language.value]);
