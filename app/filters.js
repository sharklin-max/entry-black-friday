// Deal maths and filtering: one clear job — turn raw deals into verdicts and
// filtered, sorted lists. No DOM here, so the rules are testable on their own.

export const CHECK_DATE = "Nov 27, 2026";

// Verdict bands, from the discount alone. "low" (all-time low) is never
// computed here: it is only set where the check source states it, in deals.js.
export function verdictOf(deal) {
  if (deal.low) return "low";
  const off = discountPct(deal);
  if (off >= 40) return "big";
  if (off >= 25) return "solid";
  if (off >= 15) return "small";
  return "thin";
}

export const VERDICT_LABEL = {
  low: "★ All-time low",
  big: "Big drop",
  solid: "Solid deal",
  small: "Small saving",
  thin: "Thin deal — check first",
};

export function discountPct(deal) {
  if (!deal.was || deal.was <= deal.price) return 0;
  return Math.round((1 - deal.price / deal.was) * 100);
}

export function savingUsd(deal) {
  return Math.max(0, Math.round((deal.was - deal.price) * 100) / 100);
}

export function money(n) {
  return "$" + n.toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
}

// State comes from the toolbar; every field is optional.
export function applyFilters(deals, state) {
  const q = (state.q || "").trim().toLowerCase();
  const out = deals.filter((d) => {
    if (q) {
      const hay = (d.name + " " + d.store + " " + d.category).toLowerCase();
      if (!q.split(/\s+/).every((w) => hay.includes(w))) return false;
    }
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (state.minOff && discountPct(d) < state.minOff) return false;
    if (state.verdict && verdictOf(d) !== state.verdict) return false;
    return true;
  });
  return sortDeals(out, state.sort || "off");
}

export function sortDeals(deals, sort) {
  const list = deals.slice();
  if (sort === "save") list.sort((a, b) => savingUsd(b) - savingUsd(a));
  else if (sort === "price") list.sort((a, b) => a.price - b.price);
  else if (sort === "name") list.sort((a, b) => a.name.localeCompare(b.name));
  else list.sort((a, b) => discountPct(b) - discountPct(a) || savingUsd(b) - savingUsd(a));
  return list;
}

// Cross-store groups: same product listed at 2+ stores. Returns groups whose
// deals are all present, cheapest first, for the compare strip.
export function crossStoreGroups(deals) {
  const byGroup = new Map();
  for (const d of deals) {
    if (!d.group) continue;
    if (!byGroup.has(d.group)) byGroup.set(d.group, []);
    byGroup.get(d.group).push(d);
  }
  const groups = [];
  for (const [name, members] of byGroup) {
    if (members.length < 2) continue;
    const sorted = members.slice().sort((a, b) => a.price - b.price);
    groups.push({ name, members: sorted, best: sorted[0] });
  }
  groups.sort((a, b) => savingUsd(b.best) - savingUsd(a.best));
  return groups;
}

export function uniqueValues(deals, key) {
  return [...new Set(deals.map((d) => d[key]))].sort((a, b) => a.localeCompare(b));
}

export function counts(deals) {
  return {
    deals: deals.length,
    stores: new Set(deals.map((d) => d.store)).size,
    categories: new Set(deals.map((d) => d.category)).size,
    allTimeLows: deals.filter((d) => d.low).length,
    totalSaving: Math.round(deals.reduce((s, d) => s + savingUsd(d), 0)),
  };
}
