// The action this site shares with other agent sites, through its action bridge.
// bridge/agent-manifest.json loads this module in the bridge frame, which has no page.
// It shares only the public crop catalog: no visitor's plan, place or weather is here.
import { cropCatalog, isoDate } from "../garden.js";

/**
 * Shares Sow Clock's crop catalog with other agent sites. A caller's agent can look up
 * the 19 crops and their general planting windows; it cannot see this page's plan.
 */
class BridgeActions {
  /**
   * The sites allowed to call this read. The catalog is public page content, so any
   * site on the web may read it ("*"). It returns no visitor data and changes nothing.
   */
  static EVERY_SITE = ["*"];

  /**
   * Register the shared read with the bridge's registry.
   *
   * @param actions  The runtime registry facade with a register(definition) method.
   */
  static registerActions(actions) {
    actions.register(BridgeActions.cropCatalogAction());
  }

  /** Describe the shared read of the crop catalog. */
  static cropCatalogAction() {
    return {
      name: "get_crop_catalog",
      description: "Read Sow Clock's public crop catalog: 19 common vegetables, herbs and flowers, each with id, name, family, frost hardiness kind, weeks before the median last spring frost to start indoors, weeks after it to plant out or direct-sow, days to first harvest, and a growing note. Changes nothing. This is the whole public catalog; it does not include any visitor's plan or place.",
      effect: "read",
      availability: "bridge",
      callerOrigins: BridgeActions.EVERY_SITE,
      inputSchema: {
        type: "object",
        properties: {},
        additionalProperties: false,
      },
      execute: BridgeActions.cropCatalog,
    };
  }

  /** The public catalog and today's date. */
  static cropCatalog() {
    return { catalog: cropCatalog(), today: isoDate(new Date()) };
  }
}

export const registerActions = BridgeActions.registerActions;
