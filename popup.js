function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function pad(n) {
  return String(n).padStart(2, "0");
}

function timestamp() {
  const d = new Date();
  return [
    d.getFullYear(),
    pad(d.getMonth() + 1),
    pad(d.getDate())
  ].join("-") + "_" + [
    pad(d.getHours()),
    pad(d.getMinutes()),
    pad(d.getSeconds())
  ].join("-");
}

function safeFilename(text, fallback) {
  const cleaned = String(text || fallback)
    .replace(/[\\/:*?"<>|]+/g, "-")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 120);

  return cleaned || fallback;
}

function canAccessTab(tab) {
  if (!tab.url) return false;

  const blockedStarts = [
    "chrome://",
    "chrome-untrusted://",
    "chrome-search://",
    "edge://",
    "edge-extension://",
    "brave://",
    "about:",
    "devtools://",
    "chrome-extension://",
    "file://",
    "view-source:"
  ];

  return !blockedStarts.some(prefix => tab.url.startsWith(prefix));
}

function pageSnapshot() {
  const base = document.createElement("base");
  base.href = location.href;

  const clone = document.documentElement.cloneNode(true);
  const head = clone.querySelector("head") ||
    clone.insertBefore(document.createElement("head"), clone.firstChild);

  head.insertBefore(base, head.firstChild);

  return "<!doctype html>\n" + clone.outerHTML;
}

async function captureHtml(tabId) {
  try {
    const result = await chrome.scripting.executeScript({
      target: { tabId },
      func: pageSnapshot
    });

    return {
      html: result?.[0]?.result || "",
      reason: ""
    };
  } catch (err) {
    const message = String(err?.message || err || "Unknown capture error");

    // Chrome does not allow script injection into its own generated error pages,
    // Safe Browsing/interstitial pages, restricted pages, or some destroyed frames.
    // These are expected "skip this tab" conditions, not extension crashes.
    return {
      html: "",
      reason: message
    };
  }
}

function filenameBase(path) {
  return String(path).split("/").pop();
}

const pendingDownloadNames = new Map();

chrome.downloads.onDeterminingFilename.addListener((item, suggest) => {
  const desired =
    pendingDownloadNames.get(item.url) ||
    pendingDownloadNames.get(item.finalUrl);

  if (desired) {
    pendingDownloadNames.delete(item.url);
    pendingDownloadNames.delete(item.finalUrl);

    suggest({
      filename: desired,
      conflictAction: "uniquify"
    });
    return;
  }

  suggest();
});

async function downloadTextFile(content, filename, mime = "text/html") {
  const blob = new Blob([content], { type: `${mime};charset=utf-8` });
  const url = URL.createObjectURL(blob);

  // Keep a single filename listener for the life of the popup. This avoids
  // Chrome's "one onDeterminingFilename listener per extension" restriction.
  pendingDownloadNames.set(url, filename);

  try {
    const downloadId = await chrome.downloads.download({
      url,
      filename,
      saveAs: false,
      conflictAction: "uniquify"
    });

    // Give Chrome a moment to finalize the target path, then verify it.
    await sleep(75);

    const [item] = await chrome.downloads.search({ id: downloadId });
    const actualBase = item?.filename ? filenameBase(item.filename) : "";
    const expectedBase = filenameBase(filename);
    const expectedStem = expectedBase.replace(/(\.[^.]+)$/, "");

    return {
      downloadId,
      filenameOk:
        !actualBase ||
        actualBase === expectedBase ||
        actualBase.startsWith(`${expectedStem} (`),
      actualFilename: item?.filename || ""
    };
  } finally {
    pendingDownloadNames.delete(url);
    setTimeout(() => URL.revokeObjectURL(url), 60_000);
  }
}

function escapeHtml(s) {
  return String(s)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;");
}

async function saveFullPages() {
  const saveButton = document.getElementById("save");
  const status = document.getElementById("status");
  const scope = document.getElementById("scope").value;
  const delayMs = Number(document.getElementById("delay").value);

  saveButton.disabled = true;
  status.textContent = "Finding tabs...";

  try {
    const query = scope === "current" ? { currentWindow: true } : {};
    const tabs = await chrome.tabs.query(query);

    const saveableTabs = tabs
      .filter(canAccessTab)
      .sort((a, b) => a.windowId - b.windowId || a.index - b.index);

    const batch = timestamp();

    let saved = 0;
    let skipped = tabs.length - saveableTabs.length;
    let renamedWrong = 0;
    const skipNotes = [];

    for (const tab of saveableTabs) {
      status.textContent =
        `Saving ${saved + 1} of ${saveableTabs.length}...\n${tab.title || tab.url}`;

      const capture = await captureHtml(tab.id);

      if (!capture.html) {
        skipped += 1;
        skipNotes.push(`${tab.title || tab.url}: ${capture.reason || "No HTML returned"}`);
        continue;
      }

      const title = safeFilename(tab.title, `tab-${tab.id}`);
      const filename =
        `Saved Tabs/${batch}/${String(saved + 1).padStart(3, "0")} - ${title}.html`;

      try {
        const result = await downloadTextFile(capture.html, filename);

        if (!result.filenameOk) {
          renamedWrong += 1;
        }

        saved += 1;
        await sleep(delayMs);
      } catch (err) {
        skipped += 1;
        skipNotes.push(`${tab.title || tab.url}: ${String(err?.message || err)}`);
      }
    }

    const summaryLines = [
      `Saved ${saved} pages.`,
      `Skipped ${skipped} tabs.`
    ];

    if (renamedWrong) {
      summaryLines.push(
        "",
        `Warning: ${renamedWrong} download(s) were renamed after this extension supplied a filename.`,
        "That normally means another installed extension is overriding Chrome download filenames."
      );
    }

    if (skipNotes.length) {
      summaryLines.push(
        "",
        "Skipped-tab details:",
        ...skipNotes.slice(0, 25)
      );

      if (skipNotes.length > 25) {
        summaryLines.push(`...and ${skipNotes.length - 25} more.`);
      }
    }

    summaryLines.push(
      "",
      "Chrome-generated error/interstitial pages and other restricted browser pages cannot be captured."
    );

    const summary = summaryLines.join("\n");

    await downloadTextFile(
      `<!doctype html><meta charset="utf-8"><pre>${escapeHtml(summary)}</pre>`,
      `Saved Tabs/${batch}/000 - Summary.html`
    );

    status.textContent =
      `Done.\nSaved ${saved}. Skipped ${skipped}.` +
      (renamedWrong ? `\nFilename conflicts: ${renamedWrong}.` : "");
  } catch (err) {
    status.textContent = "Error: " + String(err?.message || err);
  } finally {
    saveButton.disabled = false;
  }
}

document.getElementById("save").addEventListener("click", () => {
  saveFullPages();
});

// Recommended mode: avoid chrome.downloads entirely, so no other extension's
// onDeterminingFilename handler can override the requested filenames.
document.getElementById("folder").addEventListener("click", async () => {
  const folderButton = document.getElementById("folder");
  folderButton.disabled = true;
  const scope = document.getElementById("scope").value;
  const delay = document.getElementById("delay").value;
  try {
    await chrome.tabs.create({
      url: chrome.runtime.getURL(`saver.html?scope=${encodeURIComponent(scope)}&delay=${encodeURIComponent(delay)}`)
    });
  } catch (err) {
    document.getElementById("status").textContent = String(err?.message || err);
  } finally {
    folderButton.disabled = false;
  }
});


document.getElementById("album").addEventListener("click", async () => {
  try {
    const [tab] = await chrome.tabs.query({active:true,currentWindow:true});
    const url = new URL(tab?.url || "");
    if (url.hostname !== "genius.com" || !url.pathname.startsWith("/albums/")) throw new Error("Open a Genius album page first, then click this button again.");
    await chrome.tabs.create({url:chrome.runtime.getURL(`album.html?tab=${tab.id}`)});
  } catch (err) { document.getElementById("status").textContent = err.message; }
});
