# Version 1.2.0 — Album Link Studio direct handoff

Replace the files in your unpacked extension folder, then reload it at `chrome://extensions` or `edge://extensions`. Alternatively load the new folder unpacked and disable the old copy. Use with Album Link Studio 1.3.0. The existing manual album capture and generic tab-saving modes still work.

Paste a Genius album URL in Studio and click Prepare album. Studio opens a temporary local handoff page in your default browser. The extension opens a review tab, discovers the tracklist from a normal Genius tab, and waits for your confirmation. Click **Capture and return to Studio**. Captured pages and the manifest are sent only to Studio's temporary authenticated loopback service; no folder picker needed. The extension stops at access challenges, navigation errors or timeouts. Cancel in Studio to end the session; the browser checks the session before opening more song tabs. If using a different browser, copy the temporary local link from Studio's log to that browser. Do not share this URL. Raw captures stay locally in the chosen Studio output folder.

The new content script matches localhost only and acts only on the specific handoff path with a session token. It opens a fixed extension review page. It does not access Genius via a hidden API or bypass verification. Offline Chromium DOM tests and mocked extension-page orchestration tests pass. A real unpacked extension launch test timed out in the test environment; actual Chrome/Edge and Genius compatibility still needs a local test. No live external site requests were made by the test.

# Full Page Tab Saver v1.0.3

This release adds **Choose folder and save** (recommended) to avoid the recurring UUID-style `.htm` download-filename bug. The new mode uses Chrome's File System Access API instead of `chrome.downloads`; download managers and extensions that rename downloaded files cannot interfere with filenames written this way. It keeps the legacy download mode for comparison or fallback.

## Installation

1. Extract the ZIP. Keep the extracted folder intact.
2. In Chrome, visit `chrome://extensions`, enable **Developer mode**, and disable/remove the old Full Page Tab Saver.
3. Click **Load unpacked** and choose the extracted **full-page-tab-saver-v1.0.3** folder.
4. Click the extension icon, choose window scope and capture delay, then **Choose folder and save (recommended)**.
5. In the newly opened saver tab, click **Choose destination folder and save**. Choose the parent folder (for example, Downloads).
6. The extension creates `Saved Tabs/YYYY-MM-DD_HH-MM-SS/` underneath that location containing titled `.html` files and `000 - Summary.html`.

Chrome may ask for folder read/write permission. Permission is needed only for the chosen folder, not your whole computer. A new batch folder is created each time. Do not close the saver tab until you see `Done`.

## What's happening with `.htm` files?

The old build downloads each captured page through a temporary `blob:` URL. When the intended filename is overridden or not applied, Chromium may derive a UUID-style `.htm` name from that URL. Since the user-provided sample `.htm` is actual HTML and its summary reports a filename conflict, **capture appears to work; naming is the problem**. This may be caused by another download-renaming extension or our legacy filename override not matching the download event.

To confirm third-party interference, temporarily disable download-manager and download-renaming extensions and run one test with **Legacy: Save via Chrome downloads**. The recommended direct-to-folder method avoids this entire conflict.

## Important limitations

- Snapshots contain the DOM/HTML at capture time. They are **not** the same as Chrome's "Webpage, Complete" mode: external assets may require the original site.
- `chrome://`, browser-generated error/interstitial pages, browser extension pages and other restricted tabs cannot be injected into and are skipped.
- Some websites may contain private account data in the captured HTML; store saved pages carefully.
- File System Access is browser-dependent. This build is designed for desktop Chrome/Edge; direct-to-folder functionality has been statically checked but not executed in a live Chrome extension during creation. If the picker is unavailable or fails, the legacy option is still there.

## Version 1.1.0 — Genius album capture

1. Extract this release into a folder. If you already use the unpacked extension,
   replace its files with these files and reload it on chrome://extensions (or
   edge://extensions). Alternatively load this new folder unpacked and disable
   the old copy. Do not keep duplicate versions enabled.
2. Open the desired album page on Genius (genius.com/albums/...). Click the
   extension, then **Save Genius album lyrics**. Review the ordered track links
   and album/artist metadata. You can edit titles, reorder, remove unrelated
   links, add an actual missing song URL or uncheck tracks. The fallback list
   is explicitly marked unverified. Confirm the tracklist before saving.
3. Choose an output parent folder. A new artist - album subfolder is created.
   The extension opens one normal tab at a time and captures its rendered
   lyrics HTML, checking the expected URL and a nonempty lyrics container.
   Successful capture tabs are closed; failed tabs stay open. On a challenge,
   failed navigation, timeout or cancellation, capture stops, and the manifest
   retains the status of each track. No challenge bypass or automated retry.
4. Open Album Link Studio 1.2.0, click **Import Genius album...**, select the
   saved genius_album.json, and click Prepare album. No audio download, YouTube
   link, or LRCLIB lookup is required. Markdown hard breaks and Sprawl title
   case are applied by Studio. Keep the manifest and its numbered HTML files
   together. Unselected or missing tracks appear in the exported lyrics sheet.

Existing generic tab saving is unchanged. Captures are locally saved HTML;
external scripts and assets are not bundled. Only capture content you have
permission to save. Site layout changes or access restrictions may prevent
capture, and the tracklist still requires human review. The offline browser
fixture test does not establish compatibility with the current live Genius site.
