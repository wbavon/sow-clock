// Registers Sow Clock's page operations with the assistant runtime.
// agent-manifest.json loads this module through "actions.module". Only the names in
// "actions.agentTools" become model tools, called website_<name>.
//
// Each action wraps a method on App.page, the page object script.js exports, so the
// assistant and the page's own buttons share one set of rules. This module imports
// script.js by the same URL index.html loads it from, so both use the same page state.
import { App } from "./script.js";
import { CROPS } from "./garden.js";

/**
 * Describes Sow Clock's operations as actions the agents can call. The runtime checks
 * arguments against inputSchema before execute runs, and asks the visitor to confirm
 * "irreversible" actions first. Operations refuse bad input by returning
 * {ok: false, reason, field} and change nothing then.
 */
class SiteActions {
  static registerActions(actions) {
    actions.register(SiteActions.readStateAction());
    actions.register(SiteActions.cropCatalogAction());
    actions.register(SiteActions.searchPlacesAction());
    actions.register(SiteActions.choosePlaceAction());
    actions.register(SiteActions.addCropAction());
    actions.register(SiteActions.removeCropAction());
    actions.register(SiteActions.clearPlanAction());
  }

  /** The page's whole state: catalog, place, frost summary and plan. */
  static readStateAction() {
    return {
      name: "get_site_state",
      description: "Read the Sow Clock page's current state: today's date, the crop catalog with its planting windows, the latest place search results, the chosen place, its frost summary from ten years of weather (median last spring frost and first autumn frost with 10th–90th percentile ranges, frost-free days, and each year's dates), the plan with each crop's dates, the next-two-weeks list, and the page's method facts. Changes nothing. Call it before answering about any of these, and again in each turn that needs it: the visitor can also use the page.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.readState,
    };
  }

  static readState() {
    return App.page.getState();
  }

  /** The crop catalog, also shared with other agent sites through the bridge. */
  static cropCatalogAction() {
    return {
      name: "get_crop_catalog",
      description: "Read the full Sow Clock crop catalog without the page state: 19 common crops, each with the family, frost hardiness kind, weeks before the last frost to start indoors, weeks after it to plant out or direct-sow, days to first harvest, and a growing note. Changes nothing. Call it when asked what crops Sow Clock covers or about a crop's general timetable.",
      effect: "read",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.cropCatalog,
    };
  }

  static cropCatalog() {
    return { catalog: App.getCatalog(), today: App.todayIso() };
  }

  /** Search Open-Meteo for places, updating the page's candidate list. */
  static searchPlacesAction() {
    return {
      name: "search_places",
      description: "Search for a town, city or postcode with Open-Meteo's geocoding API and put up to five matching places in the page's latest search results (returned with their ids, coordinates and time zones). Does not choose a place. Use it when the visitor names a place that is not already in the latest search results, then pick the intended result with website_choose_place.",
      effect: "read",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["query"],
        properties: {
          query: { type: "string", minLength: 2, maxLength: 80, description: "A place name or postcode to search for, such as \"Brooklyn\" or \"Girona\"." },
        },
      },
      execute: SiteActions.searchPlaces,
    };
  }

  static searchPlaces(args) {
    return App.page.searchPlaces(args.query);
  }

  /** Choose a place from the latest search results and fetch ten years of weather. */
  static choosePlaceAction() {
    return {
      name: "choose_place",
      description: "Choose one of the places in website_get_site_state's latest searchResults by its numeric id, then fetch ten complete years of daily minimum temperature from the Open-Meteo archive and replace the page's chosen place and frost summary. Takes a few seconds. Other crops in the plan keep their entries and get dates for the new place. Call website_get_site_state first to get the id, or website_search_places. This is a change the visitor can undo by choosing another place.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["placeId"],
        properties: {
          placeId: { type: "integer", description: "The id of a place in the latest search results from website_get_site_state, or from the website_search_places result." },
        },
      },
      execute: SiteActions.choosePlace,
    };
  }

  static choosePlace(args) {
    return App.page.choosePlace(args.placeId);
  }

  /** Add one crop to the plan. */
  static addCropAction() {
    return {
      name: "add_crop",
      description: "Add one crop to the visitor's planting plan. Use a cropId from website_get_site_state's crops list. variety and bed are optional labels. Returns the new entry. Dates appear in the state's plan once a place is chosen; without a place the crop is still added. Does not plant anything and cannot be undone by the assistant except with website_remove_crop.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["cropId"],
        properties: {
          cropId: { type: "string", enum: CROPS.map((crop) => crop.id), description: "A crop id from website_get_site_state's crops list." },
          variety: { type: "string", maxLength: 60, description: "Optional variety name the visitor gave, such as \"Sungold\". Omit when none." },
          bed: { type: "string", maxLength: 60, description: "Optional bed or spot the visitor gave. Omit when none." },
        },
      },
      execute: SiteActions.addCrop,
    };
  }

  static addCrop(args) {
    return App.page.addCrop(args);
  }

  /** Remove a crop entry by its plan id. */
  static removeCropAction() {
    return {
      name: "remove_crop",
      description: "Remove one entry from the planting plan by its id (the p1-style id in website_get_site_state's plan). Returns the removed entry. Read the state in the same turn first, because the visitor can change the plan on the page.",
      effect: "write",
      inputSchema: {
        type: "object",
        additionalProperties: false,
        required: ["id"],
        properties: {
          id: { type: "string", minLength: 1, maxLength: 20, description: "The plan entry id from website_get_site_state's plan, such as p1." },
        },
      },
      execute: SiteActions.removeCrop,
    };
  }

  static removeCrop(args) {
    return App.page.removeCrop(args.id);
  }

  /** Remove every crop from the plan. Irreversible: the browser asks first. */
  static clearPlanAction() {
    return {
      name: "clear_plan",
      description: "Remove every crop from the visitor's planting plan. This cannot be undone. The browser asks the visitor to confirm before it runs. Use it only when the visitor clearly asks to clear or start again with the whole plan; to remove one entry use website_remove_crop. Returns the count removed.",
      effect: "irreversible",
      inputSchema: { type: "object", properties: {}, additionalProperties: false },
      execute: SiteActions.clearPlan,
    };
  }

  static clearPlan() {
    const count = App.page.plan.length;
    const result = App.page.clearPlan();
    return { ...result, cleared: count };
  }
}

// The runtime calls the module's registerActions export.
export const registerActions = SiteActions.registerActions;
