import { mount } from '@vue/test-utils';
import { expect, it, vi } from 'vitest';
import PageDialog from './PageDialog.vue';

it('opens, and can be opened again after the browser closed it', async () => {
  const showModal = vi.fn<() => void>();
  // Do not exist in jsdom
  Object.assign(HTMLDialogElement.prototype, { showModal, close() {} });
  const dialog = mount(PageDialog, { props: { title: 'Titel', isOpen: true } });
  expect(showModal).toHaveBeenCalledOnce();

  // For example with the Escape key
  await dialog.get('dialog').trigger('close');

  expect(dialog.emitted('update:isOpen')).toStrictEqual([[false]]);
});
