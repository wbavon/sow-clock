// Sow Clock's page: place search, frost analysis, the planting plan and the "next two
// weeks" list. The page's own buttons and the assistant (site-actions.js and site.js)
// call the same methods on App.page, so both follow one set of rules.
//
// The maths lives in garden.js. This file owns the page state (the chosen place, its
// frost analysis and the plan) and the DOM. State stays in this browser tab.

import {
  CROPS, cropCatalog, findCrop, analyseFrost, scheduleFor, isoDate, addDays, parseIsoDate,
  monthDayText, dateInYear,
} from "./garden.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

/** Refusal: nothing changed, and the reason says what to fix. */
function refusal(reason, field) {
  return { ok: false, reason: reason, field: field };
}

function plain(text) {
  return String(text).replace(/\s+/g, " ").trim();
}

function element(tag, text, className) {
  const node = document.createElement(tag);
  if (text !== undefined) node.textContent = text;
  if (className) node.className = className;
  return node;
}

export class App {
  static crops = CROPS;

  static page = null;

  /** A fixed clock for tests, as a local date-time string, or null for the real clock. */
  static fixedNow = null;

  static now() {
    return App.fixedNow === null ? new Date() : new Date(App.fixedNow);
  }

  /** The crop catalog as plain JSON, for the assistant and the action bridge. */
  static getCatalog() {
    return cropCatalog();
  }

  /** Collapse the white space in page text, as a reader sees it. */
  static plain(text) {
    return plain(text);
  }

  static todayIso() {
    return isoDate(App.now());
  }

  constructor() {
    this.place = null;        // { name, country, admin, latitude, longitude, timezone }
    this.analysis = null;     // analyseFrost() output
    this.plan = [];           // [{ id, cropId, variety, bed }]
    this.nextId = 1;
    this.lastWeather = null;  // { dates: string[], tmin: (number|null)[] }
    this.searchResults = [];
    this.placeForm = document.querySelector("#place-form");
    this.placeQuery = document.querySelector("#place-query");
    this.placeStatus = document.querySelector("#place-status");
    this.planForm = document.querySelector("#add-crop-form");
  }

  // ---------- lifecycle ----------

  start() {
    const select = document.querySelector("#crop-select");
    if (select) {
      select.replaceChildren();
      for (const crop of App.crops) {
        const option = document.createElement("option");
        option.value = crop.id;
        option.textContent = crop.name;
        select.append(option);
      }
    }
    this.placeForm.addEventListener("submit", (event) => {
      event.preventDefault();
      this.searchPlaces(this.placeQuery.value);
    });
    this.planForm.addEventListener("submit", (event) => {
      event.preventDefault();
      const select = document.querySelector("#crop-select");
      const variety = document.querySelector("#crop-variety");
      const bed = document.querySelector("#crop-bed");
      const result = this.addCrop({ cropId: select.value, variety: variety ? variety.value : "", bed: bed ? bed.value : "" });
      this.setPlanStatus(result.ok ? `Added ${result.entry.name} to your plan.` : result.reason, !result.ok);
      if (result.ok) {
        variety.value = "";
        if (bed) bed.value = "";
      }
    });
    const clear = document.querySelector("#clear-plan");
    if (clear) clear.addEventListener("click", () => this.clearPlan());
    this.renderPlan();
    this.renderClimate();
    this.renderTodo();
  }

  setStatus(id, text, isError) {
    const node = document.querySelector(id);
    if (!node) return;
    node.textContent = text;
    if (/\.(status)\b/.test(id)) {
      node.className = isError ? "status error" : "status";
    }
  }

  setPlanStatus(text, isError) {
    this.setStatus("#plan-status", text, isError);
  }

  // ---------- place search (network) ----------

  /**
   * Ask Open-Meteo's geocoding API for places matching the text. Keeps up to 5 results
   * and shows them as buttons. Nothing is chosen until the visitor or the assistant
   * picks one.
   *
   * @param {string} query  A town, city or postcode.
   * @return {Promise<object>} {ok:true, results:[...]} or {ok:false, reason}.
   */
  async searchPlaces(query) {
    const text = plain(query ?? "");
    if (text.length < 2) {
      const result = refusal("Type at least two characters of a place name.", "query");
      this.setStatus("#place-status", result.reason, true);
      return result;
    }
    if (text.length > 80) {
      const result = refusal("Keep the place name under 80 characters.", "query");
      this.setStatus("#place-status", result.reason, true);
      return result;
    }
    this.placeStatus.textContent = `Searching for "${text}"…`;
    const url = `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(text)}&count=5&language=en&format=json`;
    let data;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
      data = await response.json();
    } catch (error) {
      const result = { ok: false, reason: "The place search could not be reached. Check your connection and try again.", field: "query" };
      this.setStatus("#place-status", result.reason, true);
      return result;
    }
    const results = (Array.isArray(data.results) ? data.results : []).slice(0, 5).map((item) => ({
      id: item.id,
      name: item.name,
      country: item.country || "",
      countryCode: item.country_code || "",
      admin: item.admin1 || "",
      latitude: item.latitude,
      longitude: item.longitude,
      timezone: item.timezone || "auto",
    }));
    this.searchResults = results;
    this.renderResults(results, text);
    if (!results.length) {
      this.setStatus("#place-status", "No place matched. Try a fuller name, such as \"Beijing, China\".", false);
      return { ok: false, reason: "No place matched that search.", field: "query" };
    }
    this.setStatus("#place-status", `Found ${results.length} place${results.length === 1 ? "" : "s"}. Choose the one you mean.`, false);
    return { ok: true, results: results };
  }

  renderResults(results, text) {
    const list = document.querySelector("#place-results");
    if (!list) return;
    const nodes = [];
    for (const item of results) {
      const li = element("li");
      const meta = [item.admin, item.country].filter(Boolean).join(", ") || "unknown region";
      const label = element("span");
      label.append(element("strong", item.name), element("span", ` · ${meta}`, "place-meta"));
      const button = element("button", "Use this place", "secondary");
      button.type = "button";
      button.setAttribute("aria-label", `Use ${item.name}, ${meta}`);
      button.addEventListener("click", () => { this.loadPlace(item); });
      li.append(label, button);
      nodes.push(li);
    }
    list.replaceChildren(...nodes);
  }

  // ---------- choosing a place and fetching its weather ----------

  /** Find one search result by its numeric id. */
  searchResultById(id) {
    return this.searchResults.find((item) => Number(item.id) === Number(id)) || null;
  }

  /**
   * Choose a place from the latest search results and load its weather.
   *
   * @param {number} id  The Open-Meteo geocoding id from website_get_site_state.
   * @return {Promise<object>} The updated state when ok, or a refusal.
   */
  async choosePlace(id) {
    const item = this.searchResultById(id);
    if (item === null) {
      return refusal("That place is not in the current search results. Search again or use a result id from website_get_site_state.", "placeId");
    }
    return this.loadPlace(item);
  }

  /**
   * Choose a place by coordinates from the latest search results. Used by the page's
   * own buttons and by the assistant after it has searched.
   *
   * @param {object} item  A search result.
   * @return {Promise<object>} The updated state when ok, or a refusal.
   */
  async loadPlace(item) {
    const now = App.now();
    const endYear = now.getFullYear() - 1;
    const startYear = endYear - 9;
    const start = `${startYear}-01-01`;
    const end = `${endYear}-12-31`;
    const latitude = Number(item.latitude);
    const longitude = Number(item.longitude);
    if (!Number.isFinite(latitude) || !Number.isFinite(longitude)) {
      return refusal("That place has no usable coordinates.", "placeId");
    }
    this.setStatus("#place-status", `Loading ten years of minimum temperatures for ${item.name}…`, false);
    let data;
    const url = `https://archive-api.open-meteo.com/v1/archive?latitude=${latitude}&longitude=${longitude}&start_date=${start}&end_date=${end}&daily=temperature_2m_min&timezone=auto&models=era5`;
    try {
      const response = await fetch(url);
      if (!response.ok) throw new Error(`Open-Meteo answered ${response.status}`);
      data = await response.json();
    } catch (error) {
      const result = { ok: false, reason: "The weather archive could not be reached. Check your connection and try again.", field: "placeId" };
      this.setStatus("#place-status", result.reason, true);
      return result;
    }
    const dates = data?.daily?.time;
    const tmin = data?.daily?.temperature_2m_min;
    if (!Array.isArray(dates) || !Array.isArray(tmin) || !dates.length) {
      const result = { ok: false, reason: "Open-Meteo had no daily minimum temperatures for that place.", field: "placeId" };
      this.setStatus("#place-status", result.reason, true);
      return result;
    }
    this.place = { ...item };
    this.lastWeather = { dates: dates, tmin: tmin, startDate: start, endDate: end };
    this.analysis = analyseFrost(dates, tmin, latitude);
    this.setStatus("#place-status", `${item.name}: loaded ${dates.length} days of daily minimum temperatures, ${start} to ${end}.`, false);
    this.renderClimate();
    this.renderPlan();
    this.renderTodo();
    return { ok: true, state: this.getState() };
  }

  // ---------- growing plan ----------

  /**
   * Add one crop to the plan. Variety and bed are optional labels.
   *
   * @param {object} args  {cropId, variety, bed}
   * @return {object} {ok:true, entry} or a refusal.
   */
  addCrop(args) {
    const cropId = String(args?.cropId ?? "");
    const crop = findCrop(cropId);
    if (crop === null) {
      return refusal("Choose a crop from the list: " + App.crops.map((c) => c.id).join(", ") + ".", "cropId");
    }
    const variety = plain(args?.variety ?? "");
    const bed = plain(args?.bed ?? "");
    if (variety.length > 60) return refusal("Keep the variety under 60 characters.", "variety");
    if (bed.length > 60) return refusal("Keep the bed or spot under 60 characters.", "bed");
    const duplicate = this.plan.find((p) => p.cropId === cropId && p.variety.toLowerCase() === variety.toLowerCase() && p.bed.toLowerCase() === bed.toLowerCase());
    if (duplicate) {
      return refusal(`${crop.name}${variety ? " " + variety : ""} is already in the plan for that bed. Remove it first, or give a different variety or bed.`, "cropId");
    }
    if (this.plan.length >= 40) {
      return refusal("The plan is full at 40 crops. Remove one before adding another.", "cropId");
    }
    const entry = { id: `p${this.nextId}`, cropId: cropId, variety: variety, bed: bed };
    this.nextId += 1;
    this.plan.push(entry);
    this.renderPlan();
    this.renderTodo();
    return { ok: true, entry: { ...entry, name: crop.name } };
  }

  /** Remove one plan entry by id. */
  removeCrop(id) {
    const index = this.plan.findIndex((p) => p.id === id);
    if (index < 0) {
      return refusal("That crop is not in the plan. Call website_get_site_state for the current plan ids.", "id");
    }
    const crop = findCrop(this.plan[index].cropId);
    const [removed] = this.plan.splice(index, 1);
    this.renderPlan();
    this.renderTodo();
    return { ok: true, removed: { ...removed, name: crop.name } };
  }

  /** Empty the plan. */
  clearPlan() {
    this.plan = [];
    this.renderPlan();
    this.renderTodo();
    return { ok: true };
  }

  // ---------- reading state ----------

  stateFacts() {
    return {
      period: this.lastWeather ? { start: this.lastWeather.startDate, end: this.lastWeather.endDate } : null,
      days: this.lastWeather ? this.lastWeather.dates.length : 0,
    };
  }

  /**
   * The year whose planting calendar is still ahead: this year while its median last
   * frost is still to come, otherwise next year. On 21 December 2026 a Beijing gardener
   * sees the 2027 season.
   */
  seasonYear() {
    const now = App.now();
    const year = now.getFullYear();
    if (!this.analysis || !this.analysis.lastFrost.median) return year;
    const base = dateInYear(year, this.analysis.lastFrost.median.month, this.analysis.lastFrost.median.day);
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return base >= today ? year : year + 1;
  }

  /**
   * The whole page state for the assistant: the crop catalog, the chosen place, the
   * frost summary (no raw weather series), the plan with dates and the to-do list.
   */
  getState() {
    const crops = cropCatalog();
    const plan = [];
    for (const entry of this.plan) {
      const crop = findCrop(entry.cropId);
      const schedule = this.analysis ? scheduleFor(crop, this.analysis.lastFrost, this.seasonYear()).steps : null;
      plan.push({ ...entry, name: crop.name, schedule: schedule });
    }
    return {
      today: App.todayIso(),
      crops: crops,
      searchResults: this.searchResults.map((item) => ({ ...item })),
      place: this.place,
      climate: this.analysis ? {
        hemisphere: this.analysis.hemisphere,
        period: this.analysis.period,
        lastFrost: this.analysis.lastFrost,
        firstFrost: this.analysis.firstFrost,
        frostFreeDays: this.analysis.frostFreeDays,
        rows: this.analysis.rows,
      } : null,
      seasonYear: this.seasonYear(),
      plan: plan,
      todo: this.todoList(),
      pageFacts: {
        method: App.plain(document.querySelector("#method")?.textContent ?? ""),
      },
    };
  }

  // ---------- rendering ----------

  renderClimate() {
    const empty = document.querySelector("#climate-empty");
    const content = document.querySelector("#climate-content");
    if (!this.analysis) {
      if (empty) empty.hidden = false;
      if (content) content.hidden = true;
      return;
    }
    if (empty) empty.hidden = true;
    if (content) content.hidden = false;
    const a = this.analysis;
    const placeLabel = [this.place?.name, this.place?.admin, this.place?.country].filter(Boolean).join(", ");
    document.querySelector("#place-label").textContent = placeLabel;
    document.querySelector("#last-frost").textContent = a.lastFrost.median ? a.lastFrost.median.text : "–";
    document.querySelector("#first-frost").textContent = a.firstFrost.median ? a.firstFrost.median.text : "–";
    const ff = a.frostFreeDays;
    document.querySelector("#frost-free").textContent = ff ? String(ff.median) : "–";
    const rangeText = (f) => f.p10 && f.p90 ? `10th–90th percentile: ${f.p10.text} – ${f.p90.text} · ${f.years} years` : "Not enough frost years to estimate.";
    document.querySelector("#last-frost-range").textContent = rangeText(a.lastFrost);
    document.querySelector("#first-frost-range").textContent = rangeText(a.firstFrost);
    document.querySelector("#frost-free-range").textContent = ff ? `min ${ff.min}, max ${ff.max} · ${ff.years} paired years` : "";
    document.querySelector("#climate-note").textContent = `Daily minimum temperature, ${a.period.start} to ${a.period.end} (ERA5 via Open-Meteo). A frost day is a day whose minimum is at or below 0 °C.`;
    document.querySelector("#climate-caption").textContent = `Each year's frost dates for ${placeLabel}. A dash means no frost day of that kind was found in that year's record.`;
    const tbody = document.querySelector("#year-table");
    if (tbody) {
      const nodes = [];
      for (const row of [...a.rows].sort((x, y) => y.year - x.year)) {
        const tr = element("tr");
        tr.append(element("td", String(row.year)), element("td", row.lastFrost || "–"), element("td", row.firstFrost || "–"));
        nodes.push(tr);
      }
      tbody.replaceChildren(...nodes);
    }
  }

  renderPlan() {
    const list = document.querySelector("#plan-list");
    const empty = document.querySelector("#plan-empty");
    if (!list) return;
    if (empty) empty.hidden = this.plan.length > 0;
    const nodes = [];
    const year = this.seasonYear();
    for (const entry of this.plan) {
      const crop = findCrop(entry.cropId);
      const li = element("li", undefined, "plan-item");
      const head = element("div", undefined, "plan-head");
      const title = element("span", [crop.name, entry.variety].filter(Boolean).join(" · "), "plan-title");
      const meta = element("span", entry.bed || "no bed set", "plan-meta");
      head.append(title, meta);
      li.append(head);
      if (this.analysis) {
        const steps = element("ul", undefined, "plan-steps");
        for (const step of scheduleFor(crop, this.analysis.lastFrost, year).steps) {
          const row = element("li");
          row.append(element("span", step.step, "step-name"), element("span", step.text, "step-text"));
          steps.append(row);
        }
        li.append(steps);
      } else {
        li.append(element("p", "Choose a place to see dates for this crop.", "plan-meta"));
      }
      const remove = element("button", "Remove", "quiet plan-remove");
      remove.type = "button";
      remove.setAttribute("aria-label", `Remove ${crop.name}${entry.variety ? " " + entry.variety : ""} from the plan`);
      remove.addEventListener("click", () => { this.removeCrop(entry.id); });
      li.append(remove);
      nodes.push(li);
    }
    list.replaceChildren(...nodes);
    const clear = document.querySelector("#clear-plan");
    if (clear) clear.hidden = this.plan.length === 0;
  }

  /**
   * The things to do in the next two weeks: today or a date within 14 days must fall
   * inside a step's range. One row per step in the plan.
   */
  todoList() {
    if (!this.analysis) return [];
    const now = App.now();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const horizon = addDays(today, 14);
    const year = this.seasonYear();
    const rows = [];
    for (const entry of this.plan) {
      const crop = findCrop(entry.cropId);
      for (const step of scheduleFor(crop, this.analysis.lastFrost, year).steps) {
        if (step.step === "Harvest from") continue;
        const from = parseIsoDate(step.from);
        const to = parseIsoDate(step.to);
        if (to < today || from > horizon) continue;
        const starts = from >= today && from <= horizon;
        rows.push({
          crop: crop.name,
          variety: entry.variety || "",
          bed: entry.bed || "",
          step: step.step,
          from: step.from,
          to: step.to,
          text: step.text,
          status: starts ? (from <= today && today <= to ? "now" : "starts soon") : "underway",
        });
      }
    }
    return rows;
  }

  renderTodo() {
    const list = document.querySelector("#todo-list");
    const empty = document.querySelector("#todo-empty");
    if (!list) return;
    const rows = this.todoList();
    if (empty) {
      empty.hidden = rows.length > 0;
      if (!this.analysis) empty.textContent = "Choose a place to see what to do now and soon.";
      else if (!this.plan.length) empty.textContent = "Add a crop above to see what to do now and soon.";
      else empty.textContent = "No planting step is due in the next two weeks. Look at a crop's dates above.";
    }
    const nodes = [];
    for (const row of rows) {
      const li = element("li");
      const who = [row.crop, row.variety].filter(Boolean).join(" · ") + (row.bed ? ` (${row.bed})` : "");
      li.append(element("span", `${row.step} · ${who} · `, "todo-when"), element("span", `${row.text} — ${row.status}`));
      nodes.push(li);
    }
    list.replaceChildren(...nodes);
  }
}

// Start only on the site's page. The action bridge (bridge/bridge-actions.js) imports
// garden.js for the pure calculations, in a frame that has no page elements.
if (typeof document !== "undefined" && document.querySelector("#place-form")) {
  App.page = new App();
  App.page.start();
}
