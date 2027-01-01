# Post Exporter browser extension: plan

Post Exporter becomes a browser extension, replacing the WPF desktop app. Windows increasingly blocks the unsigned
`PostExporter.exe`, and signing it costs too much for this project. An extension also uses the login the user already
has in their browser, so Post Exporter no longer handles passwords.

## Scope

**In v1**

- Load all groups and threads of the logged-in user, and select which to export
- Export as HTML and TXT
- The most important options: HTML or TXT, images, reversed post order
- Download images hosted by the forum or Yooco. All others are not saved: HTML files load them from their original
  address, and Word and TXT files only contain the address
- Forums with the standard Yooco design and forums with a design of their own
- Save everything as one ZIP file
- Progress, cancelling, and a list of threads that failed and why
- German and English, with a switch. Follows the browser at first

**Added after v1**

- Export as DOCX, one file per thread. Off by default
- List of changes in the footer. One text file per version and language, also for the version notes at Mozilla and GitHub
- Problem report in the footer, which users can check, change and send themselves
- Save the finished threads when cancelling an export
- Leave out group and thread titles, usernames, dates, links or post numbers. File names keep the titles
- Only link images, without downloading them
- Save images from other websites. The access to all websites is only requested for this, and given back after the export

**Planned**

- Thank the helpers that the desktop app named, in the README or the footer. Ask them first whether they still want that

**Open, if users ask for it**

- Turn off folders per group or for images
- Custom templates
- Help dialog that explains the page step by step, because many users are not very technical
- Open a thread in the forum from the result of an export
- Skip other websites after 4 images in a row without an answer. Until then, each thread with such an image takes about 22
  seconds longer, which adds up in old forums
- Save SVG images. They can contain code, so it has to be removed first. Until then, they are only linked
- Keep more of the original HTML of the posts, such as embedded videos, as far as it is safe
- Sentry or other telemetry, if users prefer it over sending reports by email. It could also provide data for debugging
  and improving Post Exporter. Needs the consent of the users and changes to the privacy policies
- Microsoft's Edge store. Until then, Edge users install from the Chrome Web Store

**Not planned**

- Choosing the export folder and opening it afterwards: Firefox cannot write to a folder. The browser can ask where to
  save the ZIP file
- A separate list of the selected threads: selecting and exporting are on the same page, which shows how many threads are
  selected
- A list of all exported threads: the result shows their number and lists every thread with a problem, and the ZIP file
  contains the rest
- Accepting the licence at the start: the MIT licence allows everyone to use Post Exporter without agreeing to anything
  first
- Phones: Chrome on Android and iPhones does not support extensions, and the page is made for larger screens
- Safari: distribution normally requires Apple's paid developer programme

## Browsers

| Browser         | Support                                                           |
|-----------------|-------------------------------------------------------------------|
| Chrome, Edge    | Supported                                                         |
| Firefox         | Supported                                                         |
| Opera           | Should work from the Chrome Web Store, but is not tested          |
| Safari          | Not supported; Mac users can export with Chrome, Edge or Firefox  |

## Stack

- TypeScript, [WXT](https://wxt.dev) and Vue
- [Tailwind CSS](https://tailwindcss.com) with the browser's own controls. No component library, because the UI is small.
  Single components of [shadcn-vue](https://www.shadcn-vue.com) can be added later
- pnpm as package manager. No npm, no Yarn
- Vite with Rolldown (Vite 8, which WXT supports), Vitest, Oxlint and Oxfmt. No ESLint, no Prettier
- `vue-tsc` for type checking, including Vue templates, which Oxlint does not cover
- Manifest V3 in all browsers, including Firefox, so there is one permission model

## How it works

1. The user logs in to their forum as usual and clicks the extension icon.
2. The extension injects a script into the forum tab and opens its own page in a new tab.
3. The first time, the user has to agree to a privacy notice there. Chrome's rules require this before anything is read.
   Then they select groups and threads. All options are in a dialog that opens before every export, so that nobody
   overlooks them, and so that each one can be explained.
4. The forum tab fetches pages and images from the forum. The extension tab parses them, fetches images from Yooco,
   builds the files and saves the ZIP.

| Part           | Responsibility                                                               |
|----------------|------------------------------------------------------------------------------|
| Background     | Handles the icon click, injects the script, opens the extension tab          |
| Forum tab      | Fetches forum pages and images with the user's session. No parsing, no UI    |
| Extension tab  | UI, scraper, exporters, ZIP. Fetches images from Yooco and other websites    |

Scraper and exporters are plain TypeScript without browser extension APIs, so they can be tested on their own. They are in
`extension/core/`, and a lint rule keeps it independent of the extension.

### Decisions

| Decision                          | Reason                                                                        |
|-----------------------------------|-------------------------------------------------------------------------------|
| `activeTab` and `scripting`       | No access to all websites, and forums on custom domains work without a list   |
| `storage`                         | Remembers the options, the language and the agreement to the privacy notice    |
| Optional access to `*.yooco.de` | Uploaded images are on this domain, which blocks access from the forum. Requested when exporting and given back afterwards, like the access to all websites. All tabs share the access, so only the last running export gives it back |
| Optional access to all websites | Posts link to images from any website. Only requested for "Save all images", and given back after the export. Chrome then allows it again without asking, Firefox asks before every export. Other websites get 10 seconds to answer, one retry, and 10 requests at once (5 per website), because many no longer exist |
| Fetch from the forum tab          | Requests are same-origin and use the existing login                           |
| Full tab instead of a popup       | Popups are small and close when they lose focus                               |
| One ZIP file                      | Works in every supported browser; writing to a folder does not work in Firefox |
| `docx` for Word files             | Converts the HTML that is created anyway, and downloads nothing itself. Its part for HTML is new, so test updates with real posts. |
| Few parallel requests             | The desktop app starts all threads at once; this is kinder to the forum       |

The forum tab must stay open and on the forum during an export. The UI has to say so and handle it being closed.

### Forum designs

Some forums, such as Rollenspielhimmel, have a design of their own. Its scripts load the original Yooco page and
display it differently. The original address is in the `u` parameter:

`/gruppenforum?u=%2Fforum%2Ftest-1-t.html` shows `/forum/test-1-t.html`

The extension always fetches the original pages (`/groups/mygroups.html`, `/forum/…`), so it needs only one scraper.
Checked on Rollenspielhimmel: groups, thread lists and posts still have the structure the desktop app expects.

### Differences from the desktop app

The C# code (Git tag `v2.27`) is the reference for behaviour, except where it has gaps. The extension closes all of them:

- An image placed directly in a post, not nested in another element, is not found. It is neither downloaded nor
  removed when images are turned off
- An image whose URL has no file extension is not downloaded. The extension uses the content type of the response
- Image paths are not encoded in HTML files, so images break if a title contains, for example, `#`
- Images that are not downloaded keep their original address. If it is relative, it does not work in the exported
  file. The extension makes it absolute

These changes are intended:

- **Safety:** only known formatting is copied to HTML files, so scripts, forms and unusual styles are left out. Text
  that is moved over an image appears below it
- **Videos and other embedded files** become links
- **Smileys** become text in TXT files, and in HTML files without images
- **TXT:** formatted text stays on one line, empty lines are kept, links show their address, quotes start with `>`, and
  dividing lines and list numbers are kept
- **Missing information:** files say how many posts could not be read, and unknown authors are called "Unknown"
- **File names:** forbidden characters become spaces, dots are kept, titles are cut after 60 characters, and names that
  only differ in upper and lower case get an ID
- **Images:** each is saved once per thread, numbers start at 1, and descriptions are cut after 30 characters. SVG images
  are not saved, because they can contain code. Neither are addresses of Yooco's pages and actions, such as `/logout.do`
- **Last line:** every file says when and with which version it was exported
- **Word:** images that Word cannot show, such as WebP, become PNG. Images that were not downloaded become links, instead of
  stopping the export of the thread. Posts have headings, so that Word's navigation lists them, but no frames. If all
  details of posts are left out, lines separate them.
  Tables with more than 63 columns, which Word does not support, become lines of text
- **Details:** five options for group, thread and posts together, all on by default. The desktop app had eleven, and names,
  dates, links and post numbers were off by default
- **Cancelling** asks first whether to save the finished threads or discard the export. The desktop app always kept them

Exported HTML contains posts written by other people. The extension page must never render it as live HTML.

## Repository

```
extension/              browser extension
store-listing/          texts and screenshots for the stores, and the release checklist
screenshots/            images for the README
PRIVACY.md              privacy policy, also in German
PLAN.md                 this plan
```

The code of the desktop app is in the Git tag `v2.27`.

## Milestones

Milestones 1 to 4 are finished. For milestone 5, the extension is in the Chrome Web Store and on Firefox Add-ons.
The beta with 5 testers is over, and versions 3.0.1 to 3.1.0 contain the changes from their feedback. What is left is in
the [release checklist](store-listing/release-checklist.md).

### 1. Prototype

Export one thread with images to a ZIP on a real forum. No UI beyond a button and a log.

It has to answer:

- Does `activeTab` give enough access, including on a custom domain?
- Do requests from the forum tab use the login in Chrome and Firefox?
- Can images be passed between the tabs reliably? Messages are limited in size, and binary data may need encoding
- Does fetching continue while the forum tab is in the background?
- Which images are blocked because they are hosted elsewhere?

Results so far, from a local test forum in Chrome 159 and Firefox Developer Edition 163:

- `activeTab` is enough for the forum itself, and requests use the login
- A 20 MB image passes between the tabs without problems
- Fetching continues in the background. Milestone 4 confirmed it for 7 minutes
- Images on `static2.yooco.de` cannot be fetched from the forum tab. The extension tab can, with permission for
  `*.yooco.de`. Old pages link to them with `http`, which has to become `https`

On Rollenspielhimmel, a thread with two posts and an image was exported correctly from both browsers, with identical
files.

A real thread with 24 posts on three pages was loaded completely in Chrome.

On a test forum with the standard Yooco design and in English, all groups, threads and posts were read. English forums use
other labels and dates such as `12/26/2026 05:49 PM`. Other languages of Yooco are not supported.

**Done when** the ZIP opens correctly from both Chrome and Firefox, and this plan is updated with the answers.

### 2. Scraper

Port `Scraper.cs`, tested against saved forum pages. Names and content in these pages are anonymised before they are
committed, because the repository is public.

Forums can be set to show the newest posts first, so posts are sorted by their ID.

**Done when** tests cover groups, threads, posts, pagination, sticky and new threads, being logged out, and pages
with an unexpected structure.

### 3. Exporters

Port the HTML and TXT export, file naming and folder layout.

**Done when** the output matches the desktop app for the same threads, apart from the differences listed above.

### 4. UI

Selection, options, progress, errors, German and English. Texts with numbers need singular and plural, for example
"1 group" and "2 groups".

Results with a made-up forum on a local server, in headless browsers. All ZIP files were complete:

| Export                                              | Chrome        | Edge          | Firefox       |
|-----------------------------------------------------|---------------|---------------|---------------|
| 1,000 threads, 52,950 posts, 500 images, 1 GB       | 79 s, 0.8 GB  | 81 s, 1.0 GB  | 55 s, 2.3 GB  |
| 800 threads, 40,000 posts, 0.1 s per page, 100 MB   | 442 s, 0.6 GB | 443 s, 0.7 GB | 440 s, 1.2 GB |

The memory is the highest use of the whole browser. It depends on the images of a single thread, not on the size of the
ZIP file, so one ZIP file is enough.

An export of the English test forum was complete, including an image from Yooco's servers.

An export from a real forum with 7 threads and 1,021 posts, 599 of them in one thread, matched the forum. In the
beta, it was also tested with accounts with more groups, threads and posts.

**Done when** a complete export of a large forum account works in Chrome, Edge and Firefox.

### 5. Release

The licences of all packages that the extension contains are in its `licenses/` folder. The build creates them.

Build workflow, store listings, privacy policy, links to the stores in the README, and a small beta with a few users.

- **Chrome, Edge, Opera:** Chrome Web Store
- **Firefox:** Mozilla's add-on store. Mozilla signs the extension, so no certificate is needed. The signed file is not
  on GitHub, because Mozilla only signs it after the release there is published
- **GitHub:** the "Extension" workflow releases every new version on `main` automatically, with the files for Chrome and
  Firefox and the list of changes. Published releases cannot be changed (immutable releases), so the version number is
  set last
- **Uploads to the stores:** the same workflow submits every new version to the Chrome Web Store and Firefox Add-ons. Texts
  and images are still changed by hand. If an upload fails, check the dashboard of the store first:
  - The new version is not there: use "Re-run failed jobs". "Re-run all jobs" would find the finished release and upload
    nothing
  - The new version is there: finish it in the dashboard, because stores do not accept the same version twice. Mozilla
    also needs the ZIP file with the sources
- **Desktop app:** marked as no longer maintained, its workflows are removed. Existing downloads stay available
- **Versions:** the extension starts with 3.0.0, because the desktop app ended with 2.27. Tags have to look like `v3.0.0`:
  the desktop app reads the latest release on GitHub when it starts, and does not get past its second page if it cannot
  read the version. Other tags, such as `v4.0.0-beta`, have to be pre-releases, which the desktop app ignores
- **Users of the desktop app:** it does not tell them about the extension, because it only offers versions with a higher
  second number, and 3.0 is not higher than 2.27 there. Announce the extension in the forums

**Done when** the extension is available for Chrome, Edge and Firefox, and the README points to it.

## Risks

| Risk                                               | Response                                                       |
|----------------------------------------------------|----------------------------------------------------------------|
| Large exports use too much memory                  | Measured in milestone 4: 1 GB works, so there is one ZIP file  |
| Yooco changes its HTML                             | Report clearly what could not be read; tests show what changed |
| Forums look different from each other              | Test with several forums and custom domains                    |
| Store reviewers cannot test without a login        | Provide a demo forum account                                   |
