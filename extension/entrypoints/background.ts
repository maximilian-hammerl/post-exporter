import { browser } from 'wxt/browser';
import { defineBackground } from 'wxt/utils/define-background';

export default defineBackground(() => {
  // oxlint-disable-next-line typescript/no-misused-promises -- The browser shows errors in the console of the extension
  browser.action.onClicked.addListener(async (tab) => {
    if (tab.id === undefined) {
      return;
    }

    try {
      await browser.scripting.executeScript<[], void>({
        target: { tabId: tab.id },
        files: ['/forum.js'],
        // Otherwise, nothing would happen until the page has finished loading
        injectImmediately: true,
      });
    } catch (error) {
      // Happens on pages of the browser itself. Our page then reports it
      console.warn('Cannot access the tab', error);
    }

    const parameters = new URLSearchParams({ tab: String(tab.id), url: tab.url ?? '' });

    await browser.tabs.create({
      url: `${browser.runtime.getURL('/export.html')}?${parameters}`,
      index: tab.index + 1,
    });
  });
});
