"use strict";
const $ = id => document.getElementById(id);

const DEFAULT_SETTINGS = {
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

const DEFAULT_PROJECT = () => ({
  id: `RFQ-${new Date().getFullYear()}-001`,
  name: "New Rack Project",
  customer: "",
  rackQty: 10,
  loadKw: 4,
  voltage: "208",
  phase: "1",
  amps: 30,
  architecture: "A/B Redundant",
  depthMm: 1070,
  minC13: 12,
  minC19: 4,
  notes: "",
  bom: []
});

let state = {
  projects: [],
  activeProjectId: null,
  catalog: [],
  categories: [],
  settings: structuredClone(DEFAULT_SETTINGS),
  tab: "finder",
  category: "Rack PDU",
  query: "",
  resultLimit: 25
};

const project = () => state.projects.find(p => p.id === state.activeProjectId) || state.projects[0];
const fmtMoney = v => (v == null || v === "") ? "—" : "$" + Number(v).toLocaleString("en-US", { maximumFractionDigits: 0 });
const fmtVal = v => (v == null || v === "") ? "—" : String(v);
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

async function storageGet(keys) {
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) return await chrome.storage.local.get(keys);
  } catch (_e) {}
  const out = {};
  for (const k of keys) {
    try { out[k] = JSON.parse(localStorage.getItem(k)); } catch (_e) {}
  }
  return out;
}

async function storageSet(obj) {
  try {
    if (typeof chrome !== "undefined" && chrome.storage?.local) {
      await chrome.storage.local.set(obj);
      return;
    }
  } catch (_e) {}
  for (const [k, v] of Object.entries(obj)) localStorage.setItem(k, JSON.stringify(v));
}

async function loadCatalog() {
  try {
    const extUrl = path => (typeof chrome !== "undefined" && chrome.runtime?.getURL) ? chrome.runtime.getURL(path) : path;
    const m = await fetch(extUrl("catalog/manifest.json")).then(r => r.json());
    const data = await Promise.all(m.categories.map(x => fetch(extUrl(`catalog/${x.file}`)).then(r => r.json())));
    state.catalog = data.flatMap(x => x.products || []);
    state.categories = m.categories.map(x => x.label);
  } catch (_e) {
    state.catalog = [];
    state.categories = [];
  }
}

function normalizeSettings(input = {}) {
  const src = input.settings || input;
  const out = structuredClone(DEFAULT_SETTINGS);
  if (Array.isArray(src.modules)) out.modules = src.modules.map(m => ({ ...m, categories: m.categories || m.cats || [] }));
  if (Array.isArray(src.pinnedFields)) out.pinnedFields = src.pinnedFields.map(id => ({ qty: "rackQty", kw: "loadKw", arch: "architecture" }[id] || id));
  const screening = src.screening || {};
  out.screening = {
    applyRfq: screening.applyRfq ?? screening.defaultApplyRfq ?? out.screening.applyRfq,
    mismatchMode: screening.mismatchMode || out.screening.mismatchMode,
    nec80: screening.nec80 ?? screening.necDerating ?? out.screening.nec80,
    units: screening.units || out.screening.units,
    allowedManufacturers: screening.allowedManufacturers || Object.keys(screening.oems || {}).filter(k => screening.oems[k] !== false)
  };
  const cards = src.cardFields || {};
  out.cardFields = {
    coreSpecs: cards.coreSpecs ?? out.cardFields.coreSpecs,
    price: cards.price ?? cards.listPrice ?? out.cardFields.price,
    leadTime: cards.leadTime ?? out.cardFields.leadTime,
    fitReason: cards.fitReason ?? cards.matchReason ?? out.cardFields.fitReason
  };
  return out;
}

async function boot() {
  await loadCatalog();
  const saved = await storageGet(["rackindexProjects", "rackindexActiveProjectId", "rackindexSettings"]);
  state.projects = saved.rackindexProjects?.length ? saved.rackindexProjects : [DEFAULT_PROJECT()];
  state.activeProjectId = saved.rackindexActiveProjectId || state.projects[0].id;
  state.settings = normalizeSettings(saved.rackindexSettings || {});
  if (!state.settings.screening.allowedManufacturers?.length) {
    state.settings.screening.allowedManufacturers = [...new Set(state.catalog.map(p => p.manufacturer).filter(Boolean))];
  }
  renderAll();
}

async function persist() {
  await storageSet({
    rackindexProjects: state.projects,
    rackindexActiveProjectId: state.activeProjectId,
    rackindexSettings: state.settings
  });
}

function notify(msg) {
  const el = $("toast");
  el.textContent = msg;
  el.classList.remove("hidden");
  clearTimeout(el._t);
  el._t = setTimeout(() => el.classList.add("hidden"), 1800);
}

function switchTab(tab) {
  state.tab = tab;
  document.querySelectorAll(".tab").forEach(b => b.classList.toggle("active", b.dataset.tab === tab));
  ["project", "finder", "review"].forEach(t => $(`${t}Panel`).classList.toggle("hidden", t !== tab));
  if (tab === "finder") renderFinder();
  if (tab === "review") renderReview();
}

function renderProjectSelect() {
  const p = project();
  $("projectSelect").innerHTML = state.projects.map(x => `<option value="${esc(x.id)}" ${x.id === p.id ? "selected" : ""}>${esc(x.id)} · ${esc(x.name)}</option>`).join("");
}

function renderSummary() {
  const p = project();
  const necNote = state.settings.screening.nec80 ? ` (${(p.loadKw * 0.8).toFixed(1)} usable)` : "";
  const map = {
    rackQty: ["RACKS", p.rackQty],
    loadKw: ["IT LOAD / RACK", `${Number(p.loadKw).toFixed(1)} kW${necNote}`],
    architecture: ["POWER ARCH", p.architecture],
    voltage: ["VOLTAGE", `${p.voltage}V · ${p.phase}Φ · ${p.amps}A`],
    depth: ["CABINET DEPTH", state.settings.screening.units === "imperial" ? `${(p.depthMm / 25.4).toFixed(1)} in` : `${p.depthMm} mm`],
    compliance: ["OUTLET TARGET", `${p.minC13} C13 · ${p.minC19} C19`]
  };
  const fields = (state.settings.pinnedFields || ["rackQty", "loadKw", "architecture", "voltage"]).filter(k => map[k]);
  $("summaryGrid").innerHTML = fields.map(k => `<div class="summary-tile"><small>${map[k][0]}</small><b>${esc(map[k][1])}</b></div>`).join("");
  const totalQty = p.bom.reduce((s, x) => s + (x.qty || 1), 0);
  $("reviewCount").textContent = totalQty;
}

function renderProject() {
  const p = project();
  $("projectPanel").innerHTML = `
    <div class="card">
      <div class="card-title"><b>Project Details</b><span class="badge">Local RFQ</span></div>
      <div class="field-stack">
        <label>Project / RFQ name <input id="pName" value="${esc(p.name)}" /></label>
        <label>Customer / site <input id="pCustomer" value="${esc(p.customer)}" placeholder="Colocation / Enterprise site" /></label>
        <div class="grid2">
          <label>Rack quantity <input id="pRacks" type="number" min="1" value="${p.rackQty}" /></label>
          <label>IT load / rack (kW) <input id="pLoad" type="number" step="0.5" min="0.5" value="${p.loadKw}" /></label>
          <label>Voltage
            <select id="pVoltage">${["120", "208", "230", "400", "415"].map(v => `<option value="${v}" ${String(p.voltage) === v ? "selected" : ""}>${v} V</option>`).join("")}</select>
          </label>
          <label>Phase
            <select id="pPhase"><option value="1" ${String(p.phase) === "1" ? "selected" : ""}>1Φ</option><option value="3" ${String(p.phase) === "3" ? "selected" : ""}>3Φ</option></select>
          </label>
          <label>Breaker amps <input id="pAmps" type="number" value="${p.amps}" /></label>
          <label>Cabinet depth (mm) <input id="pDepth" type="number" value="${p.depthMm}" /></label>
          <label>Min C13 outlets <input id="pC13" type="number" min="0" value="${p.minC13}" /></label>
          <label>Min C19 outlets <input id="pC19" type="number" min="0" value="${p.minC19}" /></label>
        </div>
        <label>Power architecture
          <select id="pArch">
            <option ${p.architecture === "A/B Redundant" ? "selected" : ""}>A/B Redundant</option>
            <option ${p.architecture === "Single Feed" ? "selected" : ""}>Single Feed</option>
          </select>
        </label>
        <label>Engineering notes <textarea id="pNotes">${esc(p.notes)}</textarea></label>
        <button id="saveProjectBtn" class="btn btn-primary">Save project details</button>
      </div>
    </div>
    <div class="card">
      <div class="card-title"><b>Project Data</b></div>
      <div class="footer-actions">
        <button id="exportProjectBtn" class="btn btn-small">Export JSON</button>
        <button id="importProjectBtn" class="btn btn-small">Import JSON</button>
        <button id="deleteProjectBtn" class="btn btn-small">Delete</button>
      </div>
    </div>
  `;
  $("saveProjectBtn").onclick = async () => {
    Object.assign(p, {
      name: $("pName").value,
      customer: $("pCustomer").value,
      rackQty: Math.max(1, Number($("pRacks").value) || 1),
      loadKw: Math.max(0.5, Number($("pLoad").value) || 0.5),
      voltage: $("pVoltage").value,
      phase: $("pPhase").value,
      amps: Number($("pAmps").value) || 30,
      architecture: $("pArch").value,
      depthMm: Number($("pDepth").value) || 1070,
      minC13: Number($("pC13").value) || 0,
      minC19: Number($("pC19").value) || 0,
      notes: $("pNotes").value
    });
    await persist();
    renderSummary();
    notify("Project saved locally");
  };
  $("exportProjectBtn").onclick = () => download(`${p.id}.json`, JSON.stringify(p, null, 2));
  $("importProjectBtn").onclick = () => $("importFile").click();
  $("deleteProjectBtn").onclick = async () => {
    if (state.projects.length === 1) state.projects = [DEFAULT_PROJECT()];
    else state.projects = state.projects.filter(x => x.id !== p.id);
    state.activeProjectId = state.projects[0].id;
    await persist();
    renderAll();
    notify("Project deleted");
  };
}

function evaluate(p) {
  const r = project();
  const fail = [], review = [];
  if (p.status === "Conflict" || p.status === "Partial") review.push("source needs review");
  else if (p.status === "Sample") review.push("sample record");
  if (state.settings.screening.applyRfq && p.category === "Rack PDU") {
    if (p.voltage && String(p.voltage) !== String(r.voltage)) fail.push("voltage");
    if (p.phase && String(p.phase) !== String(r.phase)) fail.push("phase");
    const ampVal = p.nominalAmps || p.amps;
    if (ampVal && ampVal < r.amps) fail.push("amps");
    const kwCap = Number(p.ratedKw || p.kw || p.estimatedKw || 0);
    if (state.settings.screening.nec80 && kwCap > 0 && r.loadKw > kwCap * 0.8) fail.push("80% NEC cap");
  }
  return {
    status: fail.length ? "Mismatch" : review.length ? "Review" : "Strong fit",
    cls: fail.length ? "fail" : review.length ? "warn" : "pass",
    reason: fail.length ? `Mismatch: ${fail.join(", ")}` : review.length ? review.join(" · ") : "Passes active RFQ criteria"
  };
}

function filteredProducts() {
  const q = state.query.trim().toLowerCase();
  return state.catalog.filter(p => {
    if (p.category !== state.category) return false;
    if (state.settings.screening.allowedManufacturers.length && !state.settings.screening.allowedManufacturers.includes(p.manufacturer)) return false;
    if (q && !`${p.sku} ${p.name} ${p.manufacturer} ${p.plug || ""} ${p.voltage || ""} ${p.pduType || ""}`.toLowerCase().includes(q)) return false;
    const ev = evaluate(p);
    if (state.settings.screening.mismatchMode === "hide" && ev.status === "Mismatch") return false;
    return true;
  }).sort((a, b) => {
    const rank = x => x === "Strong fit" ? 0 : x === "Review" ? 1 : 2;
    return rank(evaluate(a).status) - rank(evaluate(b).status);
  });
}

function getBomQty(id) {
  const hit = project().bom.find(x => x.id === id);
  return hit ? hit.qty : 0;
}

function setBomQty(id, qty) {
  const p = project();
  const n = Math.max(0, Math.floor(Number(qty) || 0));
  if (n <= 0) {
    p.bom = p.bom.filter(x => x.id !== id);
  } else {
    const hit = p.bom.find(x => x.id === id);
    if (hit) hit.qty = n;
    else p.bom.push({ id, qty: n });
  }
  persist();
  renderSummary();
  if (state.tab === "finder") renderFinderResults();
  if (state.tab === "review") renderReview();
}

function renderFinderResults() {
  const list = filteredProducts();
  const visible = list.slice(0, state.resultLimit);
  $("finderCount").textContent = `${list.length} matches`;
  $("finderResults").innerHTML = visible.map(p => {
    const ev = evaluate(p);
    const qty = getBomQty(p.id);
    const specs = p.voltage
      ? `${p.voltage}V · ${p.phase || "—"}Φ · ${p.nominalAmps || p.amps || "—"}A · ${p.plug || "—"}${p.ratedKw ? ` · ${Number(p.ratedKw).toFixed(2)} kW` : ""}`
      : `${p.rackUnits || 0}U · ${p.mount || "Standard"}${p.ratedKw ? ` · ${Number(p.ratedKw).toFixed(2)} kW` : ""}`;
    return `
      <div class="result-card">
        <div class="result-head">
          <div>
            <div class="result-sku">${esc(p.sku)}</div>
            <div class="result-name">${esc(p.manufacturer)} · ${esc(p.name)}</div>
          </div>
          <span class="badge ${ev.cls}">${ev.status}</span>
        </div>
        ${state.settings.cardFields.coreSpecs ? `<div class="result-specs">${esc(specs)}</div>` : ""}
        <div class="result-meta">
          <span>${state.settings.cardFields.leadTime ? esc(p.leadTime || "TBD") : ""}</span>
          <strong>${state.settings.cardFields.price ? fmtMoney(p.price) : ""}</strong>
        </div>
        ${state.settings.cardFields.fitReason ? `<div class="muted">${esc(ev.reason)}</div>` : ""}
        <div class="result-actions">
          <button class="btn btn-small" data-detail="${esc(p.id)}">Details</button>
          ${qty > 0
            ? `<div class="qty-stepper" style="margin-left:auto">
                 <button data-dec="${esc(p.id)}">−</button>
                 <input type="number" min="0" value="${qty}" data-qty="${esc(p.id)}" />
                 <button data-inc="${esc(p.id)}">+</button>
               </div>`
            : `<button class="btn btn-small btn-primary" style="margin-left:auto" data-add="${esc(p.id)}">+ Add</button>`
          }
        </div>
      </div>`;
  }).join("") || `<div class="empty">No products match this filter set.</div>`;

  if (list.length > visible.length) {
    $("finderResults").innerHTML += `<button id="finderMore" class="btn" style="width:100%">Show ${Math.min(25, list.length - visible.length)} more (${list.length - visible.length} remaining)</button>`;
    $("finderMore").onclick = () => { state.resultLimit += 25; renderFinderResults(); };
  }

  $("finderResults").querySelectorAll("[data-add]").forEach(b => b.onclick = () => { setBomQty(b.dataset.add, 1); notify("Added to BOM"); });
  $("finderResults").querySelectorAll("[data-inc]").forEach(b => b.onclick = () => setBomQty(b.dataset.inc, getBomQty(b.dataset.inc) + 1));
  $("finderResults").querySelectorAll("[data-dec]").forEach(b => b.onclick = () => setBomQty(b.dataset.dec, getBomQty(b.dataset.dec) - 1));
  $("finderResults").querySelectorAll("[data-qty]").forEach(inp => inp.onchange = () => setBomQty(inp.dataset.qty, inp.value));
  $("finderResults").querySelectorAll("[data-detail]").forEach(b => b.onclick = () => showDetail(b.dataset.detail));
}

function renderFinder() {
  const mods = state.settings.modules.filter(m => m.visible);
  const cats = [...new Set(mods.flatMap(m => m.categories))].filter(c => state.categories.includes(c));
  if (!cats.includes(state.category)) state.category = cats[0] || state.categories[0] || "Rack PDU";
  $("finderPanel").innerHTML = `
    <div class="card">
      <div class="card-title"><b>Catalog Quick Finder</b><span id="finderCount" class="badge">${state.catalog.length} records</span></div>
      <div class="field-stack">
        <label>Equipment category
          <select id="finderCategory">${cats.map(c => `<option value="${esc(c)}" ${c === state.category ? "selected" : ""}>${esc(c)}</option>`).join("")}</select>
        </label>
        <label>Search SKU or specifications
          <input id="finderQuery" value="${esc(state.query)}" placeholder="e.g. AP8841, 208V, L6-30P, R760" />
        </label>
        <label class="check-row">
          <input id="applyRfq" type="checkbox" ${state.settings.screening.applyRfq ? "checked" : ""} />
          Apply current project requirements
        </label>
      </div>
    </div>
    <div id="finderResults" class="field-stack"></div>
  `;
  $("finderCategory").onchange = e => { state.category = e.target.value; state.resultLimit = 25; renderFinderResults(); };
  $("finderQuery").oninput = e => { state.query = e.target.value; state.resultLimit = 25; renderFinderResults(); };
  $("applyRfq").onchange = e => { state.settings.screening.applyRfq = e.target.checked; renderFinderResults(); persist(); };
  renderFinderResults();
}

function renderReview() {
  const p = project();
  const rows = p.bom.map(i => ({ ...i, product: state.catalog.find(x => x.id === i.id) })).filter(x => x.product);
  const total = rows.reduce((s, x) => s + (x.product.price || 0) * x.qty, 0);
  $("reviewPanel").innerHTML = `
    <div class="card">
      <div class="card-title"><b>Project BOM</b><span class="badge">${rows.length} lines</span></div>
      ${rows.length ? rows.map(x => `
        <div class="bom-row">
          <div style="min-width:0;flex:1">
            <b>${esc(x.product.sku)}</b>
            <div class="muted" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(x.product.category)} · ${esc(x.product.manufacturer)}</div>
          </div>
          <div class="qty-stepper">
            <button data-rdec="${esc(x.id)}">−</button>
            <input type="number" min="0" value="${x.qty}" data-rqty="${esc(x.id)}" />
            <button data-rinc="${esc(x.id)}">+</button>
          </div>
          <div style="text-align:right;min-width:58px">
            <b>${fmtMoney((x.product.price || 0) * x.qty)}</b>
          </div>
        </div>`).join("") : `<div class="empty">Nothing in the BOM yet. Use Quick Finder to add hardware.</div>`}
      <div class="total-line"><span>Estimated BOM value</span><span>${fmtMoney(total)}</span></div>
    </div>
    <div class="footer-actions">
      <button id="printBomBtn" class="btn btn-primary btn-small">Print / PDF</button>
      <button id="exportBomBtn" class="btn btn-small">CSV</button>
      <button id="exportBomJsonBtn" class="btn btn-small">JSON</button>
      <button id="clearBomBtn" class="btn btn-small">Clear</button>
    </div>
  `;
  $("reviewPanel").querySelectorAll("[data-rinc]").forEach(b => b.onclick = () => setBomQty(b.dataset.rinc, getBomQty(b.dataset.rinc) + 1));
  $("reviewPanel").querySelectorAll("[data-rdec]").forEach(b => b.onclick = () => setBomQty(b.dataset.rdec, getBomQty(b.dataset.rdec) - 1));
  $("reviewPanel").querySelectorAll("[data-rqty]").forEach(inp => inp.onchange = () => setBomQty(inp.dataset.rqty, inp.value));
  $("printBomBtn").onclick = () => window.print();
  $("exportBomBtn").onclick = () => {
    const csv = [["SKU", "Category", "Manufacturer", "Qty", "Unit Price USD", "Extended Price USD"], ...rows.map(x => [x.product.sku, x.product.category, x.product.manufacturer, x.qty, x.product.price ?? "", (x.product.price || 0) * x.qty])]
      .map(r => r.map(v => `"${String(v).replace(/"/g, '""')}"`).join(",")).join("\r\n");
    download(`${p.id}-BOM.csv`, csv, "text/csv");
  };
  $("exportBomJsonBtn").onclick = () => download(`${p.id}-BOM.json`, JSON.stringify({ project: p, bom: rows }, null, 2));
  $("clearBomBtn").onclick = async () => { p.bom = []; await persist(); renderSummary(); renderReview(); };
}

function showDetail(id) {
  const p = state.catalog.find(x => x.id === id);
  if (!p) return;
  const ev = evaluate(p);
  const qty = getBomQty(id);
  const row = (lbl, val) => (val == null || val === "") ? "" : `<div class="detail-line"><span>${lbl}</span><b>${esc(val)}</b></div>`;
  $("detailOverlay").innerHTML = `
    <div class="detail-box">
      <div class="detail-head">
        <div>
          <h3>${esc(p.sku)}</h3>
          <div class="detail-sub">${esc(p.manufacturer)} · ${esc(p.name)}</div>
        </div>
        <button id="detailClose" class="icon-btn" aria-label="Close">×</button>
      </div>
      <div class="detail-scroll">
        <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:10px">
          <span class="badge ${ev.cls}">${ev.status}</span>
          <span class="badge">${esc(p.category)}</span>
          ${p.status ? `<span class="badge">${esc(p.status)}</span>` : ""}
        </div>
        <div class="detail-kpi">
          <div><small>Electrical</small><b>${p.voltage ? `${p.voltage}V · ${p.phase || "—"}Φ · ${p.nominalAmps || p.amps || "—"}A` : "—"}</b></div>
          <div><small>Capacity</small><b>${p.ratedKw ? `${Number(p.ratedKw).toFixed(2)} kW` : (p.kw ? `${Number(p.kw).toFixed(2)} kW` : "—")}</b></div>
          <div><small>List Price</small><b>${fmtMoney(p.price)}</b></div>
          <div><small>Lead Time</small><b>${esc(p.leadTime || "Confirm")}</b></div>
        </div>

        <div class="detail-sec-title">Electrical &amp; Power</div>
        ${row("PDU / Product Type", p.pduType)}
        ${row("Wiring Topology", p.topology)}
        ${row("Input Plug", p.plug)}
        ${row("Nominal Amps", p.nominalAmps != null ? `${p.nominalAmps} A` : (p.amps != null ? `${p.amps} A` : null))}
        ${row("Continuous Amps", p.continuousAmps != null ? `${p.continuousAmps} A` : null)}
        ${row("Rated kW", p.ratedKw != null ? `${p.ratedKw} kW` : null)}
        ${row("Estimated kW / kVA", p.kva != null ? `${p.kva} kVA (PF ${p.pf ?? 1})` : null)}
        ${row("Outlets", (p.c13 || p.c19 || p.combo || p.totalOutlets) ? `C13: ${p.c13 || 0} · C19: ${p.c19 || 0} · Combo: ${p.combo || 0}${p.totalOutlets ? ` (Total ${p.totalOutlets})` : ""}` : null)}
        ${row("Metering / Switching", (p.meter || p.switching) ? `Input: ${p.meter || "—"} · Outlet: ${p.outletMeter || "—"} · Switch: ${p.switching || "—"}` : null)}
        ${row("Circuit Protection", p.protection)}

        <div class="detail-sec-title">Physical &amp; Mounting</div>
        ${row("Mount Type", p.mount)}
        ${row("Rack Units", p.rackUnits != null ? `${p.rackUnits} U` : null)}
        ${row("Dimensions (H×W×D)", (p.heightMm || p.widthMm || p.depthMm) ? `${fmtVal(p.heightMm)} × ${fmtVal(p.widthMm)} × ${fmtVal(p.depthMm)} mm` : null)}
        ${row("Cord Length", p.cordLengthM != null ? `${p.cordLengthM} m` : null)}
        ${row("Max Ambient Temp", p.ambientC != null ? `${p.ambientC} °C` : null)}

        <div class="detail-sec-title">Compliance &amp; Commercial</div>
        ${row("Approvals", p.approvals)}
        ${row("Price Basis", p.priceType ? `${p.priceType}${p.priceDate ? ` (${p.priceDate})` : ""}` : null)}
        ${row("Last Verified", p.verifiedDate)}

        <div class="detail-sec-title">Notes &amp; Documentation</div>
        <div class="muted" style="line-height:1.5;margin-bottom:8px">${esc(ev.reason)}. ${esc(p.notes || "")}</div>
        <div style="display:flex;gap:8px;flex-wrap:wrap">
          ${p.productUrl ? `<a href="${esc(p.productUrl)}" target="_blank" rel="noopener" class="btn btn-small">Product Page ↗</a>` : ""}
          ${p.datasheetUrl ? `<a href="${esc(p.datasheetUrl)}" target="_blank" rel="noopener" class="btn btn-small">Datasheet PDF ↗</a>` : ""}
          ${p.drawingUrl ? `<a href="${esc(p.drawingUrl)}" target="_blank" rel="noopener" class="btn btn-small">Drawing ↗</a>` : ""}
        </div>
      </div>
      <div class="detail-foot">
        <div class="qty-stepper">
          <button id="dDec">−</button>
          <input id="dQty" type="number" min="1" value="${Math.max(1, qty)}" />
          <button id="dInc">+</button>
        </div>
        <button id="detailAdd" class="btn btn-primary" style="flex:1">${qty > 0 ? "Update BOM Qty" : "+ Add to BOM"}</button>
      </div>
    </div>
  `;
  $("detailOverlay").classList.remove("hidden");
  $("detailClose").onclick = closeDetail;
  $("detailOverlay").onclick = e => { if (e.target === $("detailOverlay")) closeDetail(); };
  $("dInc").onclick = () => { $("dQty").value = Number($("dQty").value || 1) + 1; };
  $("dDec").onclick = () => { $("dQty").value = Math.max(1, Number($("dQty").value || 1) - 1); };
  $("detailAdd").onclick = () => { setBomQty(id, Number($("dQty").value || 1)); closeDetail(); notify("BOM updated"); };
}

function closeDetail() { $("detailOverlay").classList.add("hidden"); }

function download(name, text, mime = "application/json") {
  const a = document.createElement("a");
  const url = URL.createObjectURL(new Blob([text], { type: mime }));
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 800);
}

function renderAll() {
  renderProjectSelect();
  renderSummary();
  renderProject();
  switchTab(state.tab);
}

$("projectSelect").onchange = async e => { state.activeProjectId = e.target.value; await persist(); renderAll(); };
$("newProjectBtn").onclick = async () => {
  const p = DEFAULT_PROJECT();
  p.id = `RFQ-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 900) + 100)}`;
  state.projects.push(p);
  state.activeProjectId = p.id;
  await persist();
  renderAll();
  notify("New project created");
};
document.querySelectorAll(".tab").forEach(b => b.onclick = () => switchTab(b.dataset.tab));
document.addEventListener("keydown", e => { if (e.key === "Escape") closeDetail(); });

// Jobright.ai-style minimize: tells parent content.js to collapse to floating dot
$("minimizeBtn").onclick = () => {
  if (window.parent && window.parent !== window) {
    window.parent.postMessage({ type: "RACKINDEX_MINIMIZE_PANEL" }, "*");
  } else {
    notify("Minimize collapses the panel to the right-edge dot when docked on a webpage.");
  }
};

$("settingsBtn").onclick = () => {
  if (typeof chrome !== "undefined" && chrome.runtime?.sendMessage) {
    chrome.runtime.sendMessage({ type: "RACKINDEX_OPEN_OPTIONS" });
  } else {
    window.open("options.html", "_blank");
  }
};

$("importFile").onchange = async e => {
  const f = e.target.files[0];
  if (!f) return;
  try {
    const data = JSON.parse(await f.text());
    const p = data.project || data;
    if (!p.id) p.id = `RFQ-${Date.now()}`;
    if (!Array.isArray(p.bom)) p.bom = [];
    state.projects.push(p);
    state.activeProjectId = p.id;
    await persist();
    renderAll();
    notify("Project imported");
  } catch (_err) {
    notify("Invalid project JSON");
  }
};

boot();
