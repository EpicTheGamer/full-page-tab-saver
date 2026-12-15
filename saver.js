"use strict";

const scopeInput = document.getElementById("scope");
const delayInput = document.getElementById("delay");
const saveButton = document.getElementById("save");
const status = document.getElementById("status");
const params = new URLSearchParams(location.search);
scopeInput.value = params.get("scope") === "all" ? "all" : "current";
delayInput.value = ["250", "750", "1500"].includes(params.get("delay"))
  ? params.get("delay") : "750";

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));
const pad = n => String(n).padStart(2, "0");
function timestamp() {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}`;
}
function safeFilename(text, fallback) {
  return (String(text || fallback)
    .replace(/[\\/:*?"<>|\x00-\x1f]/g, "-")
    .replace(/\s+/g, " ")
    .replace(/[. ]+$/g, "")
    .trim()
    .slice(0, 110) || fallback);
}
function canAccessTab(tab) {
  if (!tab.url || !/^https?:\/\//i.test(tab.url)) return false;
  return true;
}
function pageSnapshot() {
  const clone = document.documentElement.cloneNode(true);
  const base = document.createElement("base");
  base.href = location.href;
  let head = clone.querySelector("head");
  if (!head) {
    head = document.createElement("head");
    clone.insertBefore(head, clone.firstChild);
  }
  head.insertBefore(base, head.firstChild);
  return "<!doctype html>\n" + clone.outerHTML;
}
async function captureHtml(tabId) {
  try {
    const result = await chrome.scripting.executeScript({target: {tabId}, func: pageSnapshot});
    return {html: result?.[0]?.result || "", reason: ""};
  } catch (err) {
    return {html: "", reason: String(err?.message || err)};
  }
}
async function writeText(directory, name, text) {
  const handle = await directory.getFileHandle(name, {create: true});
  const writable = await handle.createWritable();
  try {
    await writable.write(new Blob([text], {type: "text/html;charset=utf-8"}));
    await writable.close();
  } catch (err) {
    await writable.abort().catch(() => {});
    throw err;
  }
}
async function uniqueBatchDirectory(parent, stamp) {
  // All batch names are reserved before writing; never reuse a pre-existing run.
  for (let n = 0; n < 100; n++) {
    const name = n ? `${stamp} (${n + 1})` : stamp;
    try {
      await parent.getDirectoryHandle(name, {create: false});
    } catch (err) {
      if (err.name === "NotFoundError") return parent.getDirectoryHandle(name, {create: true});
      throw err;
    }
  }
  throw new Error("Could not find a free batch folder name.");
}
async function saveDirectToFolder() {
  if (typeof window.showDirectoryPicker !== "function") {
    status.textContent = "This browser does not expose the File System Access API here. Use Chrome/Edge on desktop, or try the legacy download mode.";
    return;
  }

  // Request picker *directly* in the click-handler path (user gesture required).
  let selected;
  try {
    selected = await window.showDirectoryPicker({id: "full-page-tab-saver", mode: "readwrite", startIn: "downloads"});
  } catch (err) {
    status.textContent = err?.name === "AbortError"
      ? "Folder selection cancelled. Nothing saved."
      : `Could not select a folder: ${String(err?.message || err)}. Try a different folder or the legacy option.`;
    return;
  }
  saveButton.disabled = true;
  scopeInput.disabled = true;
  delayInput.disabled = true;
  let saved = 0;
  let skipped = 0;
  const skipNotes = [];
  let runDir;
  try {
    const allTabs = await chrome.tabs.query(scopeInput.value === "current" ? {currentWindow: true} : {});
    const saveable = allTabs.filter(canAccessTab)
      .sort((a, b) => a.windowId - b.windowId || a.index - b.index);
    skipped = allTabs.length - saveable.length;
    const savedTabsDir = await selected.getDirectoryHandle("Saved Tabs", {create: true});
    runDir = await uniqueBatchDirectory(savedTabsDir, timestamp());
    status.textContent = `Saving ${saveable.length} available tabs...`;
    for (let i = 0; i < saveable.length; i++) {
      const tab = saveable[i];
      status.textContent = `Saving ${i + 1} of ${saveable.length}...\n${tab.title || tab.url}`;
      const snapshot = await captureHtml(tab.id);
      if (!snapshot.html) {
        skipped++;
        skipNotes.push(`${tab.title || tab.url}: ${snapshot.reason || "No HTML returned"}`);
        continue;
      }
      const filename = `${String(saved + 1).padStart(3, "0")} - ${safeFilename(tab.title, `tab-${tab.id}`)}.html`;
      try {
        await writeText(runDir, filename, snapshot.html);
        saved++;
      } catch (err) {
        skipped++;
        skipNotes.push(`${tab.title || tab.url}: Failed to write ${filename}: ${String(err?.message || err)}`);
      }
      await sleep(Number(delayInput.value));
    }
    const lines = [
      `Saved ${saved} pages.`,
      `Skipped ${skipped} tabs.`,
      "",
      "Files contain captured loaded HTML/DOM. External images, CSS and scripts may still require the original site.",
      "Chrome-owned error pages, restricted tabs, and pages blocking extension injection cannot be captured."
    ];
    if (skipNotes.length) lines.push("", "Skipped tab details:", ...skipNotes);
    await writeText(runDir, "000 - Summary.html",
      `<!doctype html><meta charset="utf-8"><title>Save Summary</title><pre>${lines.join("\n").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;")}</pre>`);
    status.textContent = `Done. Saved ${saved}. Skipped ${skipped}.\nFolder: ${selected.name}/Saved Tabs/${runDir.name}` +
      (skipNotes.length ? `\n\n${skipNotes.slice(0, 12).join("\n")}` : "");
  } catch (err) {
    status.textContent = `Error after saving ${saved} pages: ${String(err?.message || err)}.\nPartial files, if any, remain in ${selected.name}/Saved Tabs.`;
  } finally {
    saveButton.disabled = false;
    scopeInput.disabled = false;
    delayInput.disabled = false;
  }
}

saveButton.addEventListener("click", saveDirectToFolder);
