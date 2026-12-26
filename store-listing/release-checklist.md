# Release checklist

For the first upload to the Chrome Web Store and Mozilla. The developer accounts for both are ready.

## Before release day

- [ ] Buy the Yooco groups add-on for the demo forum before the trial ends, around 9 January 2027
- [x] Add the German and English summaries to the extension, because Chrome takes its summary from there
- [x] Remove the options for authors, dates and links from the descriptions, because the extension does not have them
- [x] Take 1 to 5 screenshots, 1280×800, in German and English. They are in `screenshots/`
- [ ] Optional: small promo image for Chrome, 440×280

## Release day: prepare

- [ ] Check the version, 3.0.0 for the first upload
- [ ] Check descriptions, permission reasons, reviewer notes and privacy policy against the finished extension
- [ ] Merge to `main`, because the extension links to the privacy policy there
- [ ] Log in to the demo forum as the reviewer and run one full export in Chrome and Firefox
- [ ] Download the three ZIP files from the last run of the "Extension" workflow on `main`. The one with the sources is
      for Mozilla

## Chrome

- [ ] Upload the ZIP file and choose the category Tools
- [ ] Add descriptions, icon and screenshots
- [ ] Fill in the privacy tab: single purpose, permission reasons, data types and policy link
- [ ] Enter the test instructions with the reviewer login
- [ ] Submit for review, which can take from a few days to a few weeks

## Mozilla

- [ ] Check what the public profile shows
- [ ] Upload the ZIP file, for desktop only, and the source code with the build instructions
- [ ] Add texts, screenshots, the categories Download Management and Social & Communication, the MIT licence and the
      support contact
- [ ] Enter the test instructions with the reviewer login and submit

## Afterwards

- [ ] Offer the Firefox file signed by Mozilla on GitHub
- [ ] Add both store links to the README
- [ ] Set up automatic uploads for later versions
- [ ] Optional: publish in Microsoft's Edge store too. Edge users can already install from the Chrome store
