# Verification — v1.2.0 portfolio copy

Reviewed the supplied v1.2.0 ZIP. Runtime JavaScript, HTML, CSS, manifest and existing test scripts are unchanged. Portfolio documentation and two synthetic demo pages were added.

## Executed checks

- ZIP integrity (`unzip -t`): passed.
- JavaScript syntax: all six `.js` files passed `node --check`.
- `python test_album_browser.py /usr/bin/chromium`: passed. Offline fixture assertions cover ordered track discovery, unverified fallback links, ready capture, mismatched URL, empty lyrics and challenge detection.
- `python test_bridge_flow.py /usr/bin/chromium`: passed. Mocked Chrome and fetch APIs exercise claim, confirmation, capture, checkpoint, finish and blocked-page behavior without uploading that page. External network requests blocked by the tests.

Playwright's default bundled browser was missing; both tests were rerun successfully using the installed system Chromium. These are offline fixture/orchestration checks, not a real extension installation test.

## Historical evidence

The v1.0.3 filename workaround was reported working on the user's Chrome after a competing Free Download Manager filename handler was identified. This is historical user feedback, not a new live test of v1.2.0.

## Before external publication

- Run the README's two-page synthetic demo in the actual unpacked extension on desktop Chrome/Edge. Confirm named files, summaries and a second independent batch.
- If the optional Studio integration is advertised as working, verify it end to end with the corresponding Studio release and authorized content. The original release notes report a timed-out real extension launch test.
- Review host permissions, handling of saved active HTML, third-party licensing, and the full repository history. Do not include private captures, account HTML, local settings, session tokens or real manifests.

No live-site requests, desktop handoff, timing benchmark, or browser-store review were performed in this check.

## Standalone browser smoke test (December 15, 2026)

- **Passed in unpacked Chromium 145 on Windows.** Opened only the two included fictional pages in a disposable browser profile. The extension's popup opened the saver; current-window mode captured the two pages and skipped the two extension UI tabs.
- Ran twice with the same timestamp. Each batch contained the two correctly ordered and titled HTML snapshots plus `000 - Summary.html`. Each saved body matched its source; the inserted base URLs and summary counts were correct. The second batch had a ` (2)` suffix and did not overwrite the first.
- The headless run supplied the directory handle from Chromium's origin-private filesystem in place of the native dialog. The unpacked extension's capture and File System Access API writes ran for real. The visible Windows folder picker, branded Chrome/Edge, legacy download naming, live Genius, and the Album Link Studio handoff are **not verified** by this test.
- Re-ran both bundled offline tests in Windows Chromium; both passed. The revised README and runtime source are unchanged. The earlier pending-browser item above applies specifically to the remaining native-picker check.

## Portfolio privacy and licensing review

- The manifest requests `tabs`, `downloads`, `scripting`, and `<all_urls>`. The standalone saver writes locally. No telemetry or external upload endpoint was found in the reviewed source; the optional handoff communicates with a local service on `127.0.0.1` and is not required for standalone use.
- Snapshots retain the loaded HTML, including the source URL and potentially scripts, external resources, or private page contents. Treat captures as sensitive and untrusted. Neither captures nor browser profiles, credentials, private manifests, or real lyrics are packaged; the demo pages and test lyrics are fictional. The Lyric Sheet Builder is not included.
- No project license or vendored third-party runtime package was found. Playwright is a separately installed test dependency, not bundled. No license was added. Confirm ownership, applicable permissions, and a license choice before any public release.
