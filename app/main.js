// Wiring: toolbar state, URL presets (so a link can open a filtered view),
// and the first render. Search and filters run locally over deals.js —
// nothing is fetched from the network after the page loads.

import { DEALS, META } from "./deals.js";
import { applyFilters, counts, uniqueValues } from "./filters.js";
import { renderChips, renderCompare, renderGrid, renderStats } from "./render.js";

const $ = (id) => document.getElementById(id);
const els = {
  q: $("q"),
  cat: $("cat"),
  store: $("store"),
  off: $("off"),
  verdict: $("verdict"),
  sort: $("sort"),
  chips: $("chips"),
  resultline: $("resultline"),
  grid: $("grid"),
  empty: $("empty"),
  compare: $("compare"),
  stats: $("stats"),
  footcount: $("footcount"),
};

// A shared link can preset the view: ?q=tv&cat=TVs&store=Amazon&off=30&verdict=low&sort=save
function readPreset() {
  const p = new URLSearchParams(location.search);
  return {
    q: p.get("q") || "",
    cat: p.get("cat") || "",
    store: p.get("store") || "",
    minOff: Number(p.get("off") || 0),
    verdict: p.get("verdict") || "",
    sort: p.get("sort") || "off",
  };
}

function fillSelect(el, values, allLabel) {
  el.innerHTML =
    `<option value="">${allLabel}</option>` +
    values.map((v) => `<option value="${v}">${v}</option>`).join("");
}

function state() {
  return {
    q: els.q.value,
    cat: els.cat.value,
    store: els.store.value,
    minOff: Number(els.off.value),
    verdict: els.verdict.value,
    sort: els.sort.value,
  };
}

function render() {
  const s = state();
  const shown = applyFilters(DEALS, s);
  renderCompare(els.compare, shown);
  renderGrid(els.grid, shown);
  els.empty.hidden = shown.length > 0;
  const c = counts(DEALS);
  els.resultline.innerHTML =
    `Showing <b>${shown.length}</b> of <b>${c.deals}</b> verified deals` +
    (s.q ? ` matching “${s.q.replaceAll("<", "&lt;")}”` : "") +
    ` · checked ${META.checkedDay} · prices in USD.`;
  renderChips(els.chips, uniqueValues(DEALS, "category"), s.cat || "All", (cat) => {
    els.cat.value = cat;
    render();
  });
}

function init() {
  const preset = readPreset();
  fillSelect(els.cat, uniqueValues(DEALS, "category"), "All categories");
  fillSelect(els.store, uniqueValues(DEALS, "store"), "All stores");
  els.q.value = preset.q;
  els.cat.value = preset.cat;
  els.store.value = preset.store;
  els.off.value = String(preset.minOff);
  els.verdict.value = preset.verdict;
  els.sort.value = preset.sort;
  const c = counts(DEALS);
  renderStats(els.stats, c);
  els.footcount.textContent =
    `${c.deals} deals · ${c.stores} stores · ${c.categories} categories · ${c.allTimeLows} all-time lows`;
  for (const el of [els.q, els.cat, els.store, els.off, els.verdict, els.sort]) {
    el.addEventListener("input", render);
    el.addEventListener("change", render);
  }
  render();
}

init();
