// Rendering: builds the stats bar, the compare strip and the deal cards.
// Keeps every fact a card shows next to the deal it came from, so a card can
// never show another deal's price.

import {
  CHECK_DATE,
  VERDICT_LABEL,
  crossStoreGroups,
  discountPct,
  money,
  savingUsd,
  verdictOf,
} from "./filters.js";

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

export function renderStats(el, c) {
  el.innerHTML =
    stat(c.deals, "verified deals") +
    stat(c.stores, "stores") +
    stat(c.categories, "categories") +
    stat(c.allTimeLows, "all-time lows") +
    stat(money(c.totalSaving), "total savings");
  function stat(value, label) {
    return `<div class="stat"><b>${esc(value)}</b><span>${esc(label)}</span></div>`;
  }
}

export function renderCompare(el, deals) {
  const groups = crossStoreGroups(deals);
  if (!groups.length) {
    el.innerHTML = "";
    return;
  }
  const cards = groups
    .map((g) => {
      const rows = g.members
        .map((d, i) => {
          const best = i === 0 ? `<span class="best-tag">BEST PRICE</span>` : "";
          return `<div class="compare-row"><span class="store">${esc(d.store)}${best}</span>` +
            `<span><span class="price">${money(d.price)}</span>` +
            `<span class="was">${money(d.was)}</span></span></div>`;
        })
        .join("");
      const spread = money(g.members[g.members.length - 1].price - g.best.price);
      return `<article class="compare-card"><h3>${esc(g.name)}</h3>${rows}` +
        `<p class="checked">Same product, ${g.members.length} stores — best price saves ${spread} vs the priciest.</p></article>`;
    })
    .join("");
  el.innerHTML =
    `<div class="compare"><h2>Same product, compared across stores</h2>` +
    `<p class="sub">We checked the same item at two or more stores, so you can see who is actually cheapest — a “deal” at one store is often the everyday price at another.</p>` +
    `<div class="compare-grid">${cards}</div></div>`;
}

export function dealCard(d) {
  const off = discountPct(d);
  const verdict = verdictOf(d);
  const save = savingUsd(d);
  const source = d.source ? ` · Source: ${esc(d.source)}` : "";
  return `<article class="card">
    <div class="card-top"><span class="store">${esc(d.store)}</span><span>${esc(d.category)}</span></div>
    <h3>${esc(d.name)}</h3>
    <div class="price-row">
      <span class="price">${money(d.price)}</span>
      <span class="was">${money(d.was)}</span>
      <span class="off">−${off}%</span>
    </div>
    <span class="verdict ${verdict}">${esc(VERDICT_LABEL[verdict])}</span>
    <span class="save">You save ${money(save)} vs the usual price</span>
    <span class="checked">Checked <b>${esc(d.checked || CHECK_DATE)}</b>${source}</span>
    <a class="shop" href="${esc(d.url)}" target="_blank" rel="noopener">View at ${esc(d.store)} →</a>
  </article>`;
}

export function renderGrid(el, deals) {
  el.innerHTML = deals.map(dealCard).join("");
}

export function renderChips(el, categories, active, onPick) {
  const all = ["All", ...categories];
  el.innerHTML = all
    .map((c) => {
      const pressed = (active || "All") === c ? "true" : "false";
      return `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${pressed}">${esc(c)}</button>`;
    })
    .join("");
  el.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => onPick(btn.dataset.cat === "All" ? "" : btn.dataset.cat));
  });
}
