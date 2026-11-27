// HTML for every page of DealBeacon, built from the deal data. Every value
// from the data is escaped before it goes into the page.
//
//   list page   #/  (filters live in the hash: ?q=&cat=&store=&min=&sort=)
//   deal page   #/deal/<id>

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);

const usd = (n) =>
  `$${Number(n).toLocaleString("en-US", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  })}`;

export function pctOff(d) {
  return Math.round((1 - d.price / d.was) * 100);
}

export function saveAmount(d) {
  return d.was - d.price;
}

// Deal score: how good the cut is, 0-100. The discount does most of the
// work; a verified new low adds a bonus, a routine cut adds none.
export function dealScore(d) {
  const bonus = d.signal === "new-low" ? 12 : d.signal === "strong" ? 6 : 0;
  return Math.min(100, pctOff(d) + bonus);
}

const SIGNAL_LABEL = {
  "new-low": "New low",
  strong: "Strong price",
  routine: "Routine deal",
};

export function signalLabel(d) {
  return SIGNAL_LABEL[d.signal] || "Deal";
}

const checkedLabel = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "UTC",
  }) + " UTC";

function signalChip(d) {
  return `<span class="chip chip-${escape(d.signal)}">${escape(signalLabel(d))} · score ${dealScore(d)}</span>`;
}

export function dealCard(d) {
  return `<article class="card">
  <div class="card-top">
    <span class="store">${escape(d.store)}</span>
    <span class="cat">${escape(d.category)}</span>
  </div>
  <h2><a href="#/deal/${encodeURIComponent(d.id)}">${escape(d.title)}</a></h2>
  <p class="prices"><strong class="now">${usd(d.price)}</strong> <s>${usd(d.was)}</s>
  <span class="off">−${pctOff(d)}%</span></p>
  <p class="save">You save ${usd(saveAmount(d))}</p>
  <p>${signalChip(d)}</p>
  <p class="meta">Checked ${checkedLabel(d.checked)} · ${escape(d.source)}</p>
  <p class="actions"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} ↗</a>
  <a class="btn btn-ghost" href="#/deal/${encodeURIComponent(d.id)}">Details</a></p>
</article>`;
}

function optionList(values, current, allLabel) {
  const opts = [`<option value="">${escape(allLabel)}</option>`].concat(
    values.map(
      (v) =>
        `<option value="${escape(v)}"${v === current ? " selected" : ""}>${escape(v)}</option>`,
    ),
  );
  return opts.join("");
}

export function filterBar(state, categories, stores) {
  return `<form class="filters" id="filters">
  <label class="search">Search
    <input type="search" name="q" value="${escape(state.q)}" placeholder="Product, store, category…">
  </label>
  <label>Category
    <select name="cat">${optionList(categories, state.cat, "All categories")}</select>
  </label>
  <label>Store
    <select name="store">${optionList(stores, state.store, "All stores")}</select>
  </label>
  <label>Min. discount
    <select name="min">
      <option value="0"${state.min === 0 ? " selected" : ""}>Any discount</option>
      <option value="20"${state.min === 20 ? " selected" : ""}>20% off or more</option>
      <option value="30"${state.min === 30 ? " selected" : ""}>30% off or more</option>
      <option value="40"${state.min === 40 ? " selected" : ""}>40% off or more</option>
      <option value="50"${state.min === 50 ? " selected" : ""}>50% off or more</option>
    </select>
  </label>
  <label>Sort by
    <select name="sort">
      <option value="score"${state.sort === "score" ? " selected" : ""}>Best deal score</option>
      <option value="discount"${state.sort === "discount" ? " selected" : ""}>Biggest discount</option>
      <option value="price-asc"${state.sort === "price-asc" ? " selected" : ""}>Price: low to high</option>
      <option value="price-desc"${state.sort === "price-desc" ? " selected" : ""}>Price: high to low</option>
      <option value="savings"${state.sort === "savings" ? " selected" : ""}>Biggest saving ($)</option>
    </select>
  </label>
</form>`;
}

export function listPage(shown, total, state, categories, stores, stats) {
  const cards = shown.map(dealCard).join("\n");
  const empty =
    shown.length === 0
      ? `<p class="empty">No deal matches those filters. <a href="#/">Clear the filters</a>.</p>`
      : "";
  return `<section class="hero">
  <h1>Real Black Friday deals, checked today.</h1>
  <p>${total} deals from ${stats.stores} stores, each price read on Friday 27 November 2026 and marked with an honest verdict: a new low, a strong price, or just a routine cut.</p>
</section>
<section class="stats" aria-label="Board totals">
  <div><strong>${total}</strong><span>deals live</span></div>
  <div><strong>${stats.stores}</strong><span>stores</span></div>
  <div><strong>${stats.categories}</strong><span>categories</span></div>
  <div><strong>${stats.newLows}</strong><span>new lows</span></div>
  <div><strong>−${stats.bestPct}%</strong><span>deepest cut</span></div>
</section>
${filterBar(state, categories, stores)}
<p class="count" role="status">Showing ${shown.length} of ${total} deals</p>
<div class="grid">${cards}</div>
${empty}`;
}

export function detailPage(d, sameStore) {
  const others =
    sameStore.length > 0
      ? `<h2>More at ${escape(d.store)}</h2>
<ul class="more">${sameStore
        .map(
          (o) =>
            `<li><a href="#/deal/${encodeURIComponent(o.id)}">${escape(o.title)}</a> — ${usd(o.price)} <s>${usd(o.was)}</s> (−${pctOff(o)}%)</li>`,
        )
        .join("")}</ul>`
      : "";
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <div class="card-top">
    <span class="store">${escape(d.store)}</span>
    <span class="cat">${escape(d.category)}</span>
  </div>
  <h1>${escape(d.title)}</h1>
  <p class="prices big"><strong class="now">${usd(d.price)}</strong> <s>${usd(d.was)}</s>
  <span class="off">−${pctOff(d)}%</span></p>
  <p class="save">You save ${usd(saveAmount(d))} off the usual price.</p>
  <p>${signalChip(d)}</p>
  <h2>Is it really a deal?</h2>
  <p class="evidence">${escape(d.evidence)}</p>
  <dl class="facts">
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${pctOff(d)}% off (save ${usd(saveAmount(d))})</dd>
    <dt>Price checked</dt><dd>${checkedLabel(d.checked)}</dd>
    <dt>Price read in</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p class="actions"><a class="btn" href="${escape(d.url)}" rel="noopener" target="_blank">View it at ${escape(d.store)} ↗</a></p>
  <p class="note">Prices move during Black Friday. Check the price at checkout before you buy — the price above is the one the source showed when it was read.</p>
</article>
${others}`;
}

export function missingPage() {
  return `<h1>Deal not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
