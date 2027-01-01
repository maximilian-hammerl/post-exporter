import { browser } from 'wxt/browser';
import { defineUnlistedScript } from 'wxt/utils/define-unlisted-script';
import { answer } from '@/utils/connection/forum-tab';
import type { LoadRequest } from '@/utils/connection/message';

/** Runs in the forum tab, because only requests from there use the login of the user */
export default defineUnlistedScript(() => {
  const scope = globalThis as { isPostExporterReady?: boolean };

  // Every click on the icon runs the script again
  if (scope.isPostExporterReady) {
    return;
  }

  scope.isPostExporterReady = true;

  browser.runtime.onMessage.addListener((request: LoadRequest, _sender, sendResponse) => {
    void answer(request).then<void>(sendResponse);

    // Tells the browser to wait for the answer
    return true;
  });
});
