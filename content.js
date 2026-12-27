(() => {
  "use strict";

  const STATE_KEY = "__RACKINDEX_EXT_STATE_V07__";
  if (window[STATE_KEY]?.installed) return;

  const PANEL_ID = "rackindex-docked-panel";
  const DOT_WRAP_ID = "rackindex-floating-dot-wrap";
  const STYLE_ID = "rackindex-injected-styles";
  const EXTENSION_ORIGIN = new URL(chrome.runtime.getURL("/")).origin;
  const PANEL_WIDTH = 420;

  const state = {
    installed: true,
    isOpen: false,
    dismissed: false
  };
  window[STATE_KEY] = state;

  injectStyles();
  mountFloatingDot();

  chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
    if (!msg?.type) return false;
    if (msg.type === "RACKINDEX_TOGGLE_PANEL") {
      if (state.isOpen) minimizePanel();
      else openPanel();
      sendResponse({ ok: true, isOpen: state.isOpen });
      return false;
    }
    if (msg.type === "RACKINDEX_OPEN_PANEL") {
      openPanel();
      sendResponse({ ok: true, isOpen: true });
      return false;
    }
    if (msg.type === "RACKINDEX_MINIMIZE_PANEL") {
      minimizePanel();
      sendResponse({ ok: true, isOpen: false });
      return false;
    }
    return false;
  });

  window.addEventListener("message", (event) => {
    if (event.origin !== EXTENSION_ORIGIN) return;
    const msg = event.data;
    if (!msg?.type) return;
    if (msg.type === "RACKINDEX_MINIMIZE_PANEL") minimizePanel();
    if (msg.type === "RACKINDEX_DISMISS_DOT") dismissDot();
  });

  function injectStyles() {
    if (document.getElementById(STYLE_ID)) return;
    const style = document.createElement("style");
    style.id = STYLE_ID;
    style.textContent = `
      #${DOT_WRAP_ID} {
        position: fixed;
        right: 14px;
        top: 46%;
        transform: translateY(-50%);
        z-index: 2147483646;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 6px;
        transition: transform 160ms ease, opacity 160ms ease;
      }
      #${DOT_WRAP_ID}.ri-hidden {
        opacity: 0;
        pointer-events: none;
        transform: translateY(-50%) scale(0.82);
      }
      #${DOT_WRAP_ID} .ri-dot-btn {
        width: 44px;
        height: 44px;
        border-radius: 999px;
        background: #111317;
        color: #ffffff;
        border: 1px solid #344054;
        box-shadow: 0 6px 20px rgba(17, 19, 23, 0.28);
        display: grid;
        place-items: center;
        cursor: pointer;
        position: relative;
        font: 700 12px/1 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
        letter-spacing: 0.4px;
        transition: transform 150ms ease, background-color 150ms ease, box-shadow 150ms ease;
      }
      #${DOT_WRAP_ID}:hover .ri-dot-btn {
        transform: scale(1.06);
        background: #1d222b;
        box-shadow: 0 8px 24px rgba(17, 19, 23, 0.36);
      }
      #${DOT_WRAP_ID} .ri-dot-status {
        position: absolute;
        right: 2px;
        bottom: 2px;
        width: 9px;
        height: 9px;
        border-radius: 999px;
        background: #10b981;
        border: 2px solid #111317;
      }
      #${DOT_WRAP_ID} .ri-dot-close {
        position: absolute;
        top: 0px;
        left: 0px;
        width: 18px;
        height: 18px;
        border-radius: 999px;
        background: #ffffff;
        color: #111317;
        border: 1px solid #98a2b3;
        box-shadow: 0 2px 6px rgba(0, 0, 0, 0.22);
        display: grid;
        place-items: center;
        font: 700 11px/1 system-ui, -apple-system, sans-serif;
        cursor: pointer;
        opacity: 0;
        transform: scale(0.75);
        pointer-events: none;
        transition: opacity 140ms ease, transform 140ms ease, background-color 120ms ease;
        z-index: 2;
      }
      #${DOT_WRAP_ID}:hover .ri-dot-close,
      #${DOT_WRAP_ID}:focus-within .ri-dot-close {
        opacity: 1;
        transform: scale(1);
        pointer-events: auto;
      }
      #${DOT_WRAP_ID} .ri-dot-close:hover {
        background: #111317;
        color: #ffffff;
        border-color: #111317;
      }
      #${PANEL_ID} {
        position: fixed;
        top: 0;
        right: 0;
        width: ${PANEL_WIDTH}px;
        max-width: 100vw;
        height: 100vh;
        z-index: 2147483647;
        background: #f2f3f5;
        border-left: 1px solid #d0d5dd;
        box-shadow: -12px 0 36px rgba(17, 19, 23, 0.18);
        transform: translateX(0);
        transition: transform 200ms cubic-bezier(0.22, 1, 0.36, 1), opacity 180ms ease;
        opacity: 1;
        overflow: hidden;
      }
      #${PANEL_ID}.ri-collapsed {
        transform: translateX(100%);
        opacity: 0;
        pointer-events: none;
      }
      #${PANEL_ID} iframe {
        width: 100%;
        height: 100%;
        border: 0;
        display: block;
        background: #f2f3f5;
      }
    `;
    (document.head || document.documentElement).appendChild(style);
  }

  function mountFloatingDot() {
    if (document.getElementById(DOT_WRAP_ID)) return;
    const wrap = document.createElement("div");
    wrap.id = DOT_WRAP_ID;

    const closeBtn = document.createElement("button");
    closeBtn.type = "button";
    closeBtn.className = "ri-dot-close";
    closeBtn.title = "Hide RackIndex dot on this page";
    closeBtn.setAttribute("aria-label", "Remove RackIndex floating dot");
    closeBtn.textContent = "×";
    closeBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      dismissDot();
    });

    const dotBtn = document.createElement("button");
    dotBtn.type = "button";
    dotBtn.className = "ri-dot-btn";
    dotBtn.title = "Open RackIndex Quick Finder";
    dotBtn.setAttribute("aria-label", "Open RackIndex Quick Finder");
    dotBtn.innerHTML = 'RI<span class="ri-dot-status"></span>';
    dotBtn.addEventListener("click", () => openPanel());

    wrap.appendChild(closeBtn);
    wrap.appendChild(dotBtn);
    (document.body || document.documentElement).appendChild(wrap);
  }

  function openPanel() {
    state.dismissed = false;
    state.isOpen = true;
    let host = document.getElementById(PANEL_ID);
    if (!host) {
      host = document.createElement("aside");
      host.id = PANEL_ID;
      const frame = document.createElement("iframe");
      frame.src = chrome.runtime.getURL("sidepanel.html?mode=docked");
      frame.title = "RackIndex Quick Finder";
      frame.allow = "clipboard-write";
      host.appendChild(frame);
      (document.body || document.documentElement).appendChild(host);
    } else {
      host.classList.remove("ri-collapsed");
    }
    const dot = document.getElementById(DOT_WRAP_ID);
    if (dot) dot.classList.add("ri-hidden");
  }

  function minimizePanel() {
    state.isOpen = false;
    const host = document.getElementById(PANEL_ID);
    if (host) host.classList.add("ri-collapsed");
    mountFloatingDot();
    const dot = document.getElementById(DOT_WRAP_ID);
    if (dot && !state.dismissed) dot.classList.remove("ri-hidden");
  }

  function dismissDot() {
    state.dismissed = true;
    state.isOpen = false;
    const host = document.getElementById(PANEL_ID);
    if (host) host.classList.add("ri-collapsed");
    const dot = document.getElementById(DOT_WRAP_ID);
    if (dot) dot.classList.add("ri-hidden");
  }
})();
