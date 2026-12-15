# Full Page Tab Saver

A desktop Chromium extension for collecting loaded web pages into organized local HTML snapshots. Designed to reduce repetitive saving and filename cleanup when gathering research or reference material.

**Version 1.2.0** · Manifest V3 · JavaScript · Chrome / Edge (desktop)

## The problem

I originally needed a more efficient way to collect lyrics from web pages for album analysis. I already had a separate Lyric Sheet Builder for converting collected material into readable lyric sheets, but collecting the source pages was still repetitive. Full Page Tab Saver addresses that collection step and works independently as a general-purpose page-saving tool. It does not convert pages into lyric sheets.

Saving multiple tabs individually is repetitive. An earlier release also produced UUID-style filenames when a separate download-manager extension overrode the requested filename. The pages had been captured; the naming mechanism was the problem.

## The design decision

Instead of trying to win competing browser download events, I chose a different file-writing path: use the File System Access API to write to a folder the user selects. The legacy downloads mode remains available as a fallback. The tool gives each batch a separate directory, orders the captured pages, and records a summary of saved and skipped tabs.

The project reflects my interest in workflow analysis, choosing the right integration boundary, and testing practical solutions. Development was AI-assisted; my contribution included identifying workflow friction, defining requirements, diagnosing the filename conflict from browser evidence, and evaluating the resulting behavior.

## Try it

1. Download or clone this repository. Open `chrome://extensions` (or `edge://extensions`) and enable Developer mode.
2. Choose **Load unpacked** and select the directory containing `manifest.json`. Disable older copies to avoid conflicts.
3. For a safe local demo, run `python -m http.server 8000 --bind 127.0.0.1 --directory examples` from this directory. Open `http://127.0.0.1:8000/project-notes.html` and `http://127.0.0.1:8000/research-notes.html` in a dedicated browser window.
4. Click the extension icon, select **Current window only**, and click **Choose folder and save (recommended)**. In the saver tab choose a destination.
5. Inspect `Saved Tabs/<timestamp>/`. Expect numbered, descriptive `.html` files and `000 - Summary.html` for the captured tabs. This is a proposed manual acceptance test; see the verification notes for tests actually executed.

## Additional workflow: album capture

The album feature lets an operator review discovered track links, edit the selection and confirm before capture. It records individual capture statuses and stops at access challenges, wrong pages, errors, cancellation or timeouts rather than bypassing them. Version 1.2.0 also implements a token-based loopback handoff to a separate local application, Album Link Studio 1.3.0. That application is not included here. The generic saver does not depend on it. The optional album workflow, including discovery on supported Genius pages, grew out of the original music-analysis use case. Neither Album Link Studio nor the separate, pre-existing Lyric Sheet Builder is required for ordinary tab saving; lyric-sheet conversion is outside this extension’s scope. Live integration compatibility remains unverified.

## Implementation and verification

| Component | Responsibility |
| --- | --- |
| `popup.js` | Scope selection, legacy downloads and navigation to saver/review pages |
| `saver.js` | DOM snapshots, direct folder writes and batch summaries |
| `album-dom.js`, `album.js` | Track discovery, human confirmation, capture and status tracking |
| `bridge-content.js`, `bridge-worker.js` | Local handoff validation and opening the review page |

The earlier v1.0.3 direct-folder workaround was reported working in the user's Chrome. For this v1.2.0 package, all JavaScript files passed syntax checks and both bundled offline Chromium test suites passed. The tests exercise fixture-based discovery, page inspection, and mocked handoff behavior, not the actual unpacked extension or live external sites. See [VERIFICATION.md](VERIFICATION.md) for the commands and scope.

## Privacy and limitations

- This is an HTML/DOM snapshot tool, not a complete offline web archive. External assets may still load from their original sites. Saved HTML can contain active scripts or private account data; do not share sensitive captures, and treat saved pages as untrusted content.
- Browser-internal and other restricted pages may be skipped. Direct folder writes require supported browser APIs and explicit folder selection.
- The extension requests broad host access to support saving arbitrary web tabs. Review its permissions before installation. This is a development/demo build, not a store-reviewed release.
- The optional album workflow is for content the operator has permission to save; no captured lyrics, real browsing history, or private manifests are included in this repository.
- No formal time-savings benchmark was collected. Current live Chrome/Edge, external site compatibility and the full desktop handoff still require local validation.

See [release history](docs/RELEASE_HISTORY.md) for the original version notes. No open-source license is asserted by this portfolio preparation; review licensing before public distribution.
