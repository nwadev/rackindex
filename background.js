"use strict";

chrome.runtime.onInstalled.addListener(async () => {
  try {
    await chrome.action.setBadgeText({ text: "" });
    await chrome.action.setTitle({ title: "Toggle RackIndex Quick Finder" });
  } catch (_e) {}
});

chrome.action.onClicked.addListener(async (tab) => {
  if (!tab?.id || !/^https?:\/\//i.test(tab.url || "")) {
    // Fallback: open sidepanel in a new tab on restricted pages (chrome://, etc.)
    chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel.html?mode=standalone") });
    return;
  }
  try {
    await chrome.tabs.sendMessage(tab.id, { type: "RACKINDEX_TOGGLE_PANEL" });
  } catch (_err) {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: tab.id, allFrames: false },
        files: ["content.js"]
      });
      setTimeout(() => {
        chrome.tabs.sendMessage(tab.id, { type: "RACKINDEX_OPEN_PANEL" }).catch(() => {});
      }, 120);
    } catch (_e2) {
      chrome.tabs.create({ url: chrome.runtime.getURL("sidepanel.html?mode=standalone") });
    }
  }
});

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (msg?.type === "RACKINDEX_OPEN_OPTIONS") {
    chrome.runtime.openOptionsPage();
    sendResponse({ ok: true });
    return false;
  }
  if (msg?.type === "RACKINDEX_OPEN_URL" && msg.url) {
    chrome.tabs.create({ url: String(msg.url) });
    sendResponse({ ok: true });
    return false;
  }
  return false;
});
