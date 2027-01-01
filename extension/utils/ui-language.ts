import { computed, ref } from 'vue';
import { storage } from 'wxt/utils/storage';
import { type Labels, LABELS } from '../core/exporter/label';
import type { Language } from '../core/language';
import { UI_TEXTS, type UiText } from './ui-text';

/** Follows the browser until the user chooses a language */
export const languageStorage = storage.defineItem<Language>('local:language', {
  fallback: navigator.language.startsWith('de') ? 'de' : 'en',
});

/** Language of the page and of exported files */
export const language = ref<Language>(languageStorage.fallback);
export const uiText = computed<UiText>(() => UI_TEXTS[language.value]);
export const labels = computed<Labels>(() => LABELS[language.value]);
