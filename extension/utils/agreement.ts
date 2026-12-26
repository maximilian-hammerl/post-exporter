import { storage } from 'wxt/utils/storage';

/** Whether the user agreed to the privacy notice. Chrome's rules require that before anything is read */
export const agreementStorage = storage.defineItem<boolean>('local:hasAgreed', { fallback: false });
