# Permission reasons

For the reviewers of the Chrome Web Store. Check them against the finished extension before uploading.

## Single purpose

Export and back up the user's own groups, threads and posts from their Yooco forum to their computer.

## `activeTab`

Yooco forums can run on their own domains, so the extension cannot list them in advance. When the user clicks the extension's icon in their forum, activeTab gives access to that tab only. The extension uses it to load the forum pages and images the user wants to export. It gives no access to other tabs or websites.

## `scripting`

After the user clicks the extension's icon, the extension injects one script, which is included in the package, into the forum tab. The script loads forum pages and images with the user's existing login and passes them to the extension's page, which creates the export. It does not change the forum page.

## `storage`

Remembers the language, the export options the user chose, such as the file format, and that they agreed to the privacy notice. Nothing else is stored, and it stays in the user's browser.

## Optional access to `https://*.yooco.de/*`

Yooco stores images uploaded to its forums on its own servers under yooco.de, which the forum page itself cannot read. The extension asks for this access only when the user exports, uses it only to download images contained in the selected threads, and removes it when the export ends.

## Optional access to `https://*/*`

Posts can contain images that are hosted on any other website, so the extension cannot list these websites in advance. The extension asks for this access only when the user chooses "Save all images" for an export. It is off by default. The extension uses the access only to download images contained in the selected threads, without cookies, and removes it when the export ends.

## Remote code

No. Everything the extension runs is included in the package.
