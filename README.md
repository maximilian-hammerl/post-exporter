<p align="center">
  <img alt="Post Exporter Logo" width="60%" src="PostExporter/Resources/splash-screen-logo.png">
</p>

[![GitHub](https://img.shields.io/github/license/maximilian-hammerl/post-exporter)](https://choosealicense.com/licenses/mit/)
[![GitHub release (latest by date)](https://img.shields.io/github/v/release/maximilian-hammerl/post-exporter)](https://github.com/maximilian-hammerl/post-exporter/releases)
[![GitHub top language](https://img.shields.io/github/languages/top/maximilian-hammerl/post-exporter)](https://github.com/maximilian-hammerl/post-exporter/search?l=c%23)
![GitHub Downloads](https://img.shields.io/github/downloads/maximilian-hammerl/post-exporter/total)

**Yooco Post Exporter** is a Windows program to export groups, threads and posts of [Yooco](https://www.yooco.de)
forums as text, HTML or Word files. It is a .NET 10.0
[WPF](https://learn.microsoft.com/en-us/visualstudio/designers/getting-started-with-wpf) application.

## Download

Download `PostExporter.exe` from the [latest release](https://github.com/maximilian-hammerl/post-exporter/releases/latest)
and run it. It runs on 64-bit Windows and needs no installation. The [code signing policy](#code-signing-policy)
describes how releases are signed.

To remove the program, delete `PostExporter.exe`. If you let it remember your login, also delete the `PostExporter`
entry in Windows Credential Manager, or log in once without "Remember your username?" ticked.

## Screenshots

|                              Page |                                     Screenshot                                      |
|----------------------------------:|:-----------------------------------------------------------------------------------:|
|                        Login Page |  <img alt="Post Exporter Login Page" width="60%" src="screenshots/page-login.png">  |
| Groups and Threads Selecting Page | <img alt="Post Exporter Select Page" width="60%" src="screenshots/page-select.png"> |
|                    Exporting Page | <img alt="Post Exporter Export Page" width="60%" src="screenshots/page-export.png"> |

## Dependencies

- [FontAwesome 6 Svg](https://github.com/MartinTopfstedt/FontAwesome6): WPF integration of [Font Awesome](https://fontawesome.com/)
- [Html Agility Pack](https://html-agility-pack.net): Parsing HTML
- [Open XML SDK](https://github.com/OfficeDev/Open-XML-SDK): Generating Word documents
- [Html2OpenXml](https://github.com/onizet/html2openxml): Converting HTML to OpenXml components for Word documents
- [JetBrains Code Annotation Attributes](https://www.jetbrains.com/help/resharper/Code_Analysis__Code_Annotations.html)
- [Meziantou.Framework.Win32.CredentialManager](https://github.com/meziantou/Meziantou.Framework): Saving the login in
  Windows Credential Manager
- [Sentry](https://sentry.io/for/csharp/): Error and performance monitoring

## Code signing policy

Free code signing provided by [SignPath.io](https://about.signpath.io), certificate by
[SignPath Foundation](https://signpath.org)

Team roles:

- Committers and reviewers: [Maximilian Hammerl](https://github.com/maximilian-hammerl)
- Approvers: [Maximilian Hammerl](https://github.com/maximilian-hammerl)

Privacy: the program sends data to other systems only as described in the [privacy policy](PRIVACY.md). It checks
GitHub for new releases, and it reports errors to [Sentry](https://sentry.io/privacy/) only if you agree.

## Publish

Build a single executable with these settings:

```
configuration="Release"
delete_existing_files="true"
include_native_libs_for_self_extract="true"
platform="Any CPU"
produce_single_file="true"
ready_to_run="true"
runtime="win-x64"
self_contained="true"
target_folder="$PROJECT_DIR$/PATH/TO/TARGET_FOLDER"
target_framework="net10.0-windows"
```
