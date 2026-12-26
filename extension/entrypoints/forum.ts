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
    if (request.type !== 'load') {
      return undefined;
    }

    void answer(request).then(sendResponse);

    // Tells the browser to wait for the answer
    return true;
  });
});
