import { storage } from 'wxt/utils/storage';
import type { ExportOptions } from './exporter/option';

/** The options that users can change */
export type ChosenOptions = Pick<ExportOptions, 'html' | 'txt' | 'images' | 'newestFirst'>;

/** Remembers the options for the next export */
export const optionStorage = storage.defineItem<ChosenOptions>('local:options', {
  fallback: { html: true, txt: false, images: true, newestFirst: false },
});
