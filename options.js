"use strict";
const DEFAULT = {
  modules: [
    { id: "cabinet", name: "Rack Cabinet", visible: true, mode: "required", categories: ["Rack Cabinet"] },
    { id: "pdu", name: "Rack PDU", visible: true, mode: "required", categories: ["Rack PDU"] },
    { id: "ats", name: "ATS / Transfer", visible: true, mode: "optional", categories: ["ATS"] },
    { id: "ups", name: "UPS / Battery", visible: true, mode: "optional", categories: ["UPS", "Battery Module"] },
    { id: "server", name: "Servers", visible: true, mode: "optional", categories: ["Server"] },
    { id: "network", name: "Network switches", visible: true, mode: "optional", categories: ["Network Switch"] },
    { id: "sensors", name: "Sensors", visible: true, mode: "optional", categories: ["Sensor"] },
    { id: "cooling", name: "Cooling / RDHx", visible: true, mode: "optional", categories: ["Cooling / RDHx"] },
    { id: "cable", name: "Cable management", visible: true, mode: "optional", categories: ["Cable Management"] }
  ],
  pinnedFields: ["rackQty", "loadKw", "voltage", "architecture"],
  screening: { applyRfq: true, mismatchMode: "show", nec80: false, units: "metric", allowedManufacturers: [] },
  cardFields: { coreSpecs: true, price: true, leadTime: true, fitReason: true }
};

let settings = structuredClone(DEFAULT);

function normalizeSettings(input = {}) {
  const src = input.settings || input;
  const out = structuredClone(DEFAULT);
  if (Array.isArray(src.modules)) out.modules = src.modules;
  if (src.screening) out.screening = { ...out.screening, ...src.screening };
  if (src.cardFields) out.cardFields = { ...out.cardFields, ...src.cardFields };
  return out;
}

async function load() {
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      const x = await chrome.storage.local.get("rackindexSettings");
      return x.rackindexSettings || settings;
    }
  } catch (_e) {}
  try { return JSON.parse(localStorage.getItem("rackindexSettings")) || settings; } catch (_e) { return settings; }
}

async function save() {
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) await chrome.storage.local.set({ rackindexSettings: settings });
    else localStorage.setItem("rackindexSettings", JSON.stringify(settings));
  } catch (_e) {}
  render();
}

function render() {
  document.getElementById("modules").innerHTML = settings.modules.map(m => `
    <div class="mod-row">
      <label class="check-row" style="margin:0"><input type="checkbox" data-mod="${m.id}" ${m.visible ? "checked" : ""} /> <strong>${m.name}</strong></label>
      <span class="badge">${m.mode}</span>
    </div>`).join("");
  document.querySelectorAll("[data-mod]").forEach(b => b.onchange = () => {
    settings.modules.find(m => m.id === b.dataset.mod).visible = b.checked;
    save();
  });
  document.getElementById("applyRfq").checked = !!settings.screening.applyRfq;
  document.getElementById("nec80").checked = !!settings.screening.nec80;
  document.getElementById("mismatchMode").value = settings.screening.mismatchMode || "show";
}

document.getElementById("applyRfq").onchange = e => { settings.screening.applyRfq = e.target.checked; save(); };
document.getElementById("nec80").onchange = e => { settings.screening.nec80 = e.target.checked; save(); };
document.getElementById("mismatchMode").onchange = e => { settings.screening.mismatchMode = e.target.value; save(); };
document.getElementById("exportSettingsBtn").onclick = () => {
  const a = document.createElement("a");
  const u = URL.createObjectURL(new Blob([JSON.stringify({ schemaVersion: "1.1.0", settings }, null, 2)], { type: "application/json" }));
  a.href = u; a.download = "rackindex-quick-finder-settings.json"; a.click();
  setTimeout(() => URL.revokeObjectURL(u), 800);
};
document.getElementById("importSettingsBtn").onclick = () => document.getElementById("settingsFile").click();
document.getElementById("settingsFile").onchange = async e => {
  try { settings = normalizeSettings(JSON.parse(await e.target.files[0].text())); await save(); }
  catch (_err) { alert("Invalid settings JSON"); }
};
document.getElementById("resetSettingsBtn").onclick = async () => { settings = structuredClone(DEFAULT); await save(); };

load().then(x => { settings = normalizeSettings(x); render(); });
