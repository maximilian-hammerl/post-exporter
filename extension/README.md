# Post Exporter browser extension

Exports groups, threads and posts of [Yooco](https://www.yooco.de) forums. How it works and why is in the
[plan](../PLAN.md).

## Development

Requires Node.js and pnpm in the versions from [package.json](package.json).

| Command              | Purpose                                                    |
| -------------------- | ---------------------------------------------------------- |
| `pnpm install`       | Installs all packages                                      |
| `pnpm dev`           | Starts Chrome with the extension and reloads it on changes |
| `pnpm dev:firefox`   | The same for Firefox                                       |
| `pnpm check`         | Checks formatting, lint rules and types, and runs tests    |
| `pnpm check:fix`     | The same, but fixes formatting and lint errors if possible |
| `pnpm build`         | Builds the extension for Chrome and Firefox in `.output/`  |
| `pnpm build:chrome`  | Only for Chrome                                            |
| `pnpm build:firefox` | Only for Firefox                                           |
| `pnpm zip`           | Creates the ZIP files for Chrome and Firefox in `.output/` |
| `pnpm zip:chrome`    | Only for Chrome                                            |
| `pnpm zip:firefox`   | Only for Firefox, with the source code Mozilla requires    |

To try a build:

- **Chrome and Edge:** open `chrome://extensions`, turn on developer mode, click "Load unpacked" and select
  `.output/chrome-mv3`
- **Firefox:** open `about:debugging#/runtime/this-firefox`, click "Load Temporary Add-on" and select `manifest.json` in
  `.output/firefox-mv3`. Firefox removes it when it is closed

## Structure

- `entrypoints/`: the parts of the extension that the browser starts
- `assets/icon.svg`: the original of the icon. The PNG files in `public/icon/` are created from it by hand.
  The one with 128 pixels has 16 transparent pixels on each side, because the Chrome Web Store asks for that.
  The letters are shapes from the font Solway, as in `../screenshots/logo.svg`
- `components/`: parts of the extension's page
- `changelog/`: what is new for users, as plain text. Every version needs a file for each language, otherwise a test fails
- `utils/`: everything else that only the extension needs. `utils/connection/` loads pages and images through the forum tab
- `core/`: everything that also works without the extension, for example in a command line program. A lint rule makes sure
  that it does not use Vue, WXT or the rest of the extension. It needs the DOM of a browser, so Node.js needs jsdom
  - `core/connection/`: limits and repeats requests, and loads images from Yooco and other websites
  - `core/scraper/`: reads groups, threads and posts from pages of the forum
  - `core/exporter/`: creates HTML, Word and TXT files, their names and those of images, and the ZIP file

Test pages in `core/scraper/fixtures/` must not contain real names, IDs or texts.
