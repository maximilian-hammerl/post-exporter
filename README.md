<p align="center">
  <img alt="Post Exporter" width="60%" src="screenshots/logo.svg">
</p>

[![Chrome Web Store](https://img.shields.io/chrome-web-store/v/pcfinjdjamkhcllodocmhenbdjncgemd?label=Chrome%20Web%20Store)](https://chromewebstore.google.com/detail/post-exporter/pcfinjdjamkhcllodocmhenbdjncgemd)
[![Firefox Add-ons](https://img.shields.io/amo/v/post-exporter?label=Firefox%20Add-ons)](https://addons.mozilla.org/firefox/addon/post-exporter/)
[![Build](https://img.shields.io/github/actions/workflow/status/maximilian-hammerl/post-exporter/extension.yml?branch=main&label=Build)](https://github.com/maximilian-hammerl/post-exporter/actions/workflows/extension.yml)
[![License](https://img.shields.io/github/license/maximilian-hammerl/post-exporter?label=License)](LICENSE.md)

**Post Exporter** is a browser extension that saves groups, threads and posts of your [Yooco](https://www.yooco.de) forum
on your computer. You can then read them at any time, even without the forum.

<p align="center">
  <img alt="Selecting groups and threads in the Post Exporter" width="80%" src="screenshots/selection.png">
</p>

## Installation

- **Chrome and Edge:** Install it from the
  [Chrome Web Store](https://chromewebstore.google.com/detail/post-exporter/pcfinjdjamkhcllodocmhenbdjncgemd).
- **Firefox:** Install it from [Firefox Add-ons](https://addons.mozilla.org/firefox/addon/post-exporter/).

Phones and Safari are not supported.

## How to use it

1. Log in to your forum as usual.
2. Click the icon of the Post Exporter.
3. Select the groups and threads that you want to export.
4. Start the export. Keep the tab with your forum open, and do not use it until the export is finished. You can keep using
   other tabs.

You get a ZIP file. Extract it, and open the HTML files in your browser or the Word files in Word.

## Good to know

- **Formats:** HTML and Word files, which keep the formatting of posts, and plain text files. Word files contain their
  images.
- **Images:** Those of the forum and of Yooco are downloaded, and those of other websites are linked. You can also
  choose to save all images, to only link them, or to leave them out.
- **Missing content:** If something could not be exported, the ZIP file contains a list of it.
- **Limits:** You can only export what you can see in your forum yourself. Exports cannot be imported into a forum.
- **Languages:** The extension speaks English and German, and supports forums in both languages.

## Privacy

The extension uses your existing login and never asks for your password. Your posts are only saved on your computer.
There are no ads and no tracking. Details are in the privacy policy, in [English](PRIVACY.md) and
[German](PRIVACY.de.md).

## Desktop app

The extension replaces the Windows program `PostExporter.exe`, which is no longer maintained. Its
[last version](https://github.com/maximilian-hammerl/post-exporter/releases/tag/v2.27) stays available.

To remove the program, delete `PostExporter.exe`. If you let it remember your login, also delete the `PostExporter`
entry in Windows Credential Manager.

## Development

The code and all commands are in [extension/](extension/README.md), and the next steps are in the [plan](PLAN.md).

Post Exporter is a free hobby project under the [MIT License](LICENSE.md). It is not a product of Yooco.
