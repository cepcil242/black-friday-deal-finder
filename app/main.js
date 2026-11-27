// DealBeacon: the router and the filters. The list lives at #/ with its
// filters in the hash (?q=&cat=&store=&min=&sort=), one deal at #/deal/<id>.
// Everything is local: the deals come from data.js, nothing is fetched.
//
// window.__shotReady is false while a page renders and true once it is on
// screen, so a screenshot script knows when to capture.

import { deals } from "./data.js";
import {
  dealCard,
  dealScore,
  detailPage,
  listPage,
  missingPage,
  pctOff,
  saveAmount,
} from "./views.js";

const app = document.getElementById("app");

const categories = [...new Set(deals.map((d) => d.category))].sort();
const stores = [...new Set(deals.map((d) => d.store))].sort();

const stats = {
  stores: stores.length,
  categories: categories.length,
  newLows: deals.filter((d) => d.signal === "new-low").length,
  bestPct: Math.max(...deals.map(pctOff)),
};

function readState() {
  const hash = location.hash.replace(/^#\/?/, "");
  const [path, query] = hash.split("?");
  const params = new URLSearchParams(query || "");
  const min = Number(params.get("min") || 0);
  return {
    path: path || "",
    q: params.get("q") || "",
    cat: params.get("cat") || "",
    store: params.get("store") || "",
    min: Number.isFinite(min) ? min : 0,
    sort: params.get("sort") || "score",
  };
}

function stateToHash(state) {
  const params = new URLSearchParams();
  if (state.q) params.set("q", state.q);
  if (state.cat) params.set("cat", state.cat);
  if (state.store) params.set("store", state.store);
  if (state.min) params.set("min", String(state.min));
  if (state.sort !== "score") params.set("sort", state.sort);
  const query = params.toString();
  return `#/${query ? "?" + query : ""}`;
}

function applyFilters(state) {
  const q = state.q.trim().toLowerCase();
  let shown = deals.filter((d) => {
    if (q && !`${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (state.cat && d.category !== state.cat) return false;
    if (state.store && d.store !== state.store) return false;
    if (pctOff(d) < state.min) return false;
    return true;
  });
  const by = {
    score: (a, b) => dealScore(b) - dealScore(a) || pctOff(b) - pctOff(a),
    discount: (a, b) => pctOff(b) - pctOff(a) || dealScore(b) - dealScore(a),
    "price-asc": (a, b) => a.price - b.price,
    "price-desc": (a, b) => b.price - a.price,
    savings: (a, b) => saveAmount(b) - saveAmount(a),
  };
  shown = [...shown].sort(by[state.sort] || by.score);
  return shown;
}

function updateResults(state) {
  const shown = applyFilters(state);
  const grid = app.querySelector(".grid");
  const count = app.querySelector(".count");
  if (grid) grid.innerHTML = shown.map((d) => dealCard(d)).join("\n");
  if (count) count.textContent = `Showing ${shown.length} of ${deals.length} deals`;
  const empty = app.querySelector(".empty");
  if (empty) empty.remove();
  if (shown.length === 0 && grid) {
    grid.insertAdjacentHTML(
      "afterend",
      `<p class="empty">No deal matches those filters. <a href="#/">Clear the filters</a>.</p>`,
    );
  }
}

function wireFilters(state) {
  const form = app.querySelector("#filters");
  if (!form) return;
  const search = form.querySelector('input[name="q"]');
  const sync = () => {
    const next = {
      q: search.value,
      cat: form.querySelector('select[name="cat"]').value,
      store: form.querySelector('select[name="store"]').value,
      min: Number(form.querySelector('select[name="min"]').value),
      sort: form.querySelector('select[name="sort"]').value,
    };
    const hash = stateToHash(next);
    if (hash !== location.hash) history.replaceState(null, "", hash);
    // Update only the results, not the form: re-rendering the form on
    // every keystroke would steal focus from the search box.
    updateResults(next);
  };
  search.addEventListener("input", sync);
  form.querySelectorAll("select").forEach((sel) => sel.addEventListener("change", sync));
}

function renderList(state) {
  const shown = applyFilters(state);
  app.innerHTML = listPage(shown, deals.length, state, categories, stores, stats);
  wireFilters(state);
}

function render() {
  window.__shotReady = false;
  const state = readState();
  const match = state.path.match(/^deal\/([^/?]+)/);
  if (match) {
    const found = deals.find((d) => d.id === decodeURIComponent(match[1]));
    document.title = `${found ? found.title : "Not found"} | DealBeacon`;
    if (found) {
      const sameStore = deals
        .filter((d) => d.store === found.store && d.id !== found.id)
        .sort((a, b) => dealScore(b) - dealScore(a))
        .slice(0, 5);
      app.innerHTML = detailPage(found, sameStore);
    } else {
      app.innerHTML = missingPage();
    }
  } else {
    document.title = "DealBeacon — Real Black Friday deals, checked today";
    renderList(state);
  }
  window.scrollTo(0, 0);
  window.__shotReady = true;
}

window.addEventListener("hashchange", render);
render();
