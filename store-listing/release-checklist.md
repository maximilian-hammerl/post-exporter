# Release checklist

For the first upload to the Chrome Web Store and Mozilla. The developer accounts for both are ready.

## Before release day

- [ ] Buy the Yooco groups add-on for the demo forum before the trial ends, around 9 January 2027
- [x] Add the German and English summaries to the extension, because Chrome takes its summary from there
- [x] Remove the options for authors, dates and links from the descriptions, because the extension does not have them
- [x] Take 1 to 5 screenshots, 1280×800, in German and English. They are in `screenshots/`

## Release day: prepare

- [x] Check the version, 3.0.0 for the first upload
- [x] Check descriptions, permission reasons, reviewer notes and privacy policy against the finished extension
- [x] Merge to `main`, because the extension links to the privacy policy there
- [x] Log in to the demo forum as the reviewer and run one full export in Chrome and Firefox
- [x] Download the three ZIP files from the last run of the "Extension" workflow on `main`. The one with the sources is
      for Mozilla

## Chrome

- [x] Upload the ZIP file and choose the category Tools
- [x] Add descriptions, icon and screenshots
- [x] Fill in the privacy tab: single purpose, permission reasons, data types and policy link
- [x] Enter the test instructions with the reviewer login
- [x] Submit for review, which can take from a few days to a few weeks

## Mozilla

- [x] Check what the public profile shows
- [x] Upload the ZIP file, for desktop only, and the source code with the build instructions
- [x] Add texts, screenshots, the categories Download Management and Social & Communication, the MIT licence and
      `post-exporter-extension@hammerl.dev` as support contact
- [x] Enter the test instructions with the reviewer login and submit

## Afterwards

- [x] Publish the extension in the Chrome Web Store within 30 days of the approval
- [x] Upload `promo-tile.png` in the Chrome Web Store as small promo tile. Without it, search results show the small icon
      on a grey area
- [x] Add the link to the Chrome Web Store to the README
- [x] Add the link to Mozilla's store to the README
- [x] Upload 3.2.1 to the Chrome Web Store by hand, with the new descriptions, icon and screenshots
- [x] Set up automatic uploads to the Chrome Web Store
- [x] Set up automatic uploads to Mozilla
- [x] Upload 3.2.1 to Mozilla by hand, with the source code and the changes since 3.0.0
- [x] Update description, icon, screenshots and privacy policy at Mozilla
- [x] Announce the extension in the forums, because the desktop app does not tell its users about it
- [x] After the first automatic upload: check what arrived in both stores, and the login in the notes for reviewers
- [x] Update descriptions and screenshots at Mozilla, once 3.3.0 is public there
- [x] Before 3.4.0 is released: update descriptions, the image of the options, permission reasons and test instructions in
      the Chrome Web Store
- [x] Update descriptions, the image of the options and the privacy policies at Mozilla, once 3.4.0 is public there

## How long reviews take

On average, from submitting a new version to the approval:

- **Chrome:** about 16 hours
- **Mozilla:** about 5 minutes

The first version took up to 3 days in both stores.
