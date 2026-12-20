# Sow Clock — plant by your last frost

**Live site:** https://wbavon.github.io/sow-clock/
**Agent network URL:** https://wbavon.github.io/sow-clock/sow_clock
**Submitted to:** [Cognizant Open Agentic Web Challenge](https://cognizant-agenticweb.devpost.com/) (until 2027-01-11 16:00 UTC)

Sow Clock is an open agentic website for gardeners. Pick a place; it reads ten years of
daily minimum temperatures from the Open-Meteo historical archive (ERA5), finds the last
spring frost and first autumn frost for each year, and turns the medians into a planting
calendar for 19 common crops. You can ask the assistant about the numbers or edit the plan
in plain language.

Everything is static: plain HTML, CSS and JavaScript modules, no build step, no server,
no dependencies. The page's own weather calls go straight from the visitor's browser to
Open-Meteo. The assistant runs in the browser on the visitor's own LLM key (or the
default Otari router in the manifest).

## What is inside

| File | Role |
| --- | --- |
| `index.html`, `styles.css`, `favicon.svg` | The page |
| `garden.js` | Pure maths: the crop catalog, frost-date statistics, planting schedules |
| `script.js` | The page object `App`, its DOM, Open-Meteo place search and archive fetch |
| `site-actions.js` | The page's operations as assistant tools (`website_*`) |
| `bridge/bridge-actions.js` | The read shared with other agent sites: `get_crop_catalog` |
| `sow_clock.hocon` | Source of the network's instructions and tool list |
| `sow_clock.network.json` | Built network file (do not edit by hand) |
| `agent-manifest.json`, `links.json`, `agent-mcp.json`, `.well-known/` | Public manifest, links and discovery files |
| `site.js`, `chat-follow.js`, `runtime/` | The reference browser runtime and the assistant mount |
| `tests/` | Node tests (no key, no network) |
| `_headers` | CORS and sandbox-worker headers for the static host |

## Screenshots

- [Frost dates](screenshot-frost-dates.png)
- [Planting plan](screenshot-plan.png)
- [Assistant with a real model answer](screenshot-assistant.png)
- [Two agents with the execution log: front agent → planting_advisor → site state](screenshot-assistant-two-agents.png)
- [Whole page](screenshot-full.png)
- [Demo screencast (72 s, captions only, no narration)](media/sow-clock-demo.mp4)

## The network

Two agents. The front agent `sow_clock_assistant` takes the conversation, searches for
places and edits the plan. It hands frost-date and planting-date questions to the second
agent, `planting_advisor`, which reads the page state and answers from the same schedule
dates the page shows. Both share seven local site actions:

| Action | Effect | What it does |
| --- | --- | --- |
| `get_site_state` | read | Today, the crop catalog, search results, the chosen place, its frost summary and the plan |
| `get_crop_catalog` | read | The 19-crop catalog, also shared through the action bridge |
| `search_places` | read | Open-Meteo geocoding; fills up to 5 candidates |
| `choose_place` | write | Fetches ten years of weather for a candidate and recalculates |
| `add_crop` | write | Adds a crop (optional variety and bed) to the plan |
| `remove_crop` | write | Removes one plan entry |
| `clear_plan` | irreversible | Empties the plan — the browser asks the visitor first |

Other agent sites can read `get_crop_catalog` through the action bridge
(`callerOrigins: ["*"]`, public data only). They cannot see a visitor's plan, place or
weather.

## Checks

- `node --test "tests/*.test.mjs"` — 13 Node tests: the frost maths, the catalog, the
  two-agent network contract, every site action, the clear-plan dialog and the action
  bridge. No key and no network needed.
- Official Stage 1 conformance check on the live URL: **PASS** (scripted model).
- axe-core 4.10 accessibility audit on the page with an assistant answer and the developer
  trace open: **0 violations** (tabbable, labelled chat log; labelled input; named agent
  and trace landmarks; table header labels).
- Mobile check at 390 x 844: no horizontal overflow.

## Run locally

```shell
node ../agentic-web/skills/agentify-website/scripts/serve_site.mjs . --port 8091
# then open http://127.0.0.1:8091/
```

Rebuild the network after editing `sow_clock.hocon`:

```shell
node ../agentic-web/skills/agentify-website/scripts/build_network.mjs sow_clock.hocon --manifest agent-manifest.json
node --test "tests/*.test.mjs"
node ../agentic-web/conformance/check_site.mjs http://127.0.0.1:8091/ --local-site --scripted-only
```

The conformance checker is the challenge's Stage 1 check. It needs Node 22+ and Chrome.
These tests use a scripted model, so they do not call an LLM provider and need no key.

## Try the assistant

Open the site, scroll to **Ask the Sow Clock assistant**, open **⚙ AI model settings**,
paste your own API key and save. Then try, for example:

- "Search for Beijing, China and use that place to work out my frost dates."
- "What is my last spring frost, and should I start tomatoes indoors this week?"
- "Add tomato Sungold in the south bed to my plan."
- "Which of my crops need starting indoors in the next two weeks?"

Your messages and the page data the assistant reads go to the LLM provider you choose.
Afterwards delete the saved setup and close the tab: the tab keeps using the key until it
is closed.

## Limits

- Frost dates are medians of ten complete calendar years; ranges are the 10th–90th
  percentiles. They are a planning guide, not a guarantee.
- Planting windows follow common Northern-hemisphere guidance, anchored on the median
  last spring frost. The southern hemisphere is handled in the frost maths.
- The plan lives in page memory only: a page refresh clears it.
- Weather covers the ten complete calendar years before this year, for one place at a
  time. There is no seed shop, price or quantity planning.
- A static site cannot hide a key: inference is BYOK, running in the visitor's browser.
