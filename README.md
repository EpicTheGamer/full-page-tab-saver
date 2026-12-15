# Full Page Tab Saver

A desktop Chromium extension for collecting loaded web pages into organized local HTML snapshots. Designed to reduce repetitive saving and filename cleanup when gathering research or reference material.

**Version 1.2.0** · Manifest V3 · JavaScript · Chrome / Edge (desktop)

## The problem

I originally built this to collect source pages for album analysis. Saving them one at a time was repetitive, and a download manager sometimes replaced the descriptive filenames with random-looking IDs. The pages were captured correctly; keeping them organized was the problem.

## The design decision

Instead of trying to win competing browser download events, I chose a different file-writing path: use the File System Access API to write to a folder the user selects. The legacy downloads mode remains available as a fallback. The tool gives each batch a separate directory, orders the captured pages, and records a summary of saved and skipped tabs.

The project reflects my interest in workflow analysis, choosing the right integration boundary, and testing practical solutions. Development was AI-assisted; my contribution included identifying workflow friction, defining requirements, diagnosing the filename conflict from browser evidence, and evaluating the resulting behavior.

## Try it

1. Download or clone this repository. Open `chrome://extensions` (or `edge://extensions`) and enable Developer mode.
2. Choose **Load unpacked** and select the directory containing `manifest.json`. Disable older copies to avoid conflicts.
3. For a safe local demo, run `python -m http.server 8000 --bind 127.0.0.1 --directory examples` from this directory. Open `http://127.0.0.1:8000/project-notes.html` and `http://127.0.0.1:8000/research-notes.html` in a dedicated browser window.
4. Click the extension icon, select **Current window only**, and click **Choose folder and save (recommended)**. In the saver tab choose a destination.
5. Inspect `Saved Tabs/<timestamp>/`. Expect numbered, descriptive `.html` files and `000 - Summary.html` for the captured tabs.

## Optional album capture

On supported Genius album pages, review and confirm the tracks before capture. The extension reports what was saved and stops at access challenges rather than bypassing them. It can also send album captures to Album Link Studio, a separate desktop app that isn’t included or needed for ordinary tab saving. The full handoff hasn’t been verified.

## Implementation and verification

| Component | Responsibility |
| --- | --- |
| `popup.js` | Scope selection, legacy downloads and navigation to saver/review pages |
| `saver.js` | DOM snapshots, direct folder writes and batch summaries |
| `album-dom.js`, `album.js` | Track discovery, human confirmation, capture and status tracking |
| `bridge-content.js`, `bridge-worker.js` | Local handoff validation and opening the review page |

In Windows Chromium, the unpacked v1.2.0 extension saved both fictional demo pages twice, with the expected filenames and summaries in two separate folders. This headless test used browser-managed storage instead of the native Windows folder picker. All six JavaScript syntax checks and both bundled offline test suites also passed. See [VERIFICATION.md](VERIFICATION.md) for test details and limits.

## Privacy and limitations

- This is an HTML/DOM snapshot tool, not a complete offline web archive. External assets may still load from their original sites. Saved HTML can contain active scripts or private account data; do not share sensitive captures, and treat saved pages as untrusted content.
- Browser-internal and other restricted pages may be skipped. Direct folder writes require supported browser APIs and explicit folder selection.
- The extension requests broad host access to support saving arbitrary web tabs. Review its permissions before installation. This is a development/demo build, not a store-reviewed release.
- The optional album workflow is for content the operator has permission to save; no captured lyrics, real browsing history, or private manifests are included in this repository.
- No formal time-savings benchmark was collected. The native folder picker in desktop Chrome and Edge, live external site compatibility, and the optional desktop handoff remain unverified.

See [release history](docs/RELEASE_HISTORY.md) for the original version notes. No open-source license is asserted by this portfolio preparation; review licensing before public distribution.
