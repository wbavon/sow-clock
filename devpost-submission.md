# Devpost submission draft — Cognizant Open Agentic Web Challenge

## Project name

Sow Clock — Plant by your last frost

## Tagline

Tell it where you garden. It reads ten years of real daily minimum temperatures and turns
the last frost into dates for 19 crops — and the assistant can edit your plan.

## Links

- Live site: https://wbavon.github.io/sow-clock/
- Agent network file: https://wbavon.github.io/sow-clock/sow_clock.network.json
- Manifest: https://wbavon.github.io/sow-clock/agent-manifest.json
- Code: https://github.com/wbavon/sow-clock
- List PR: https://github.com/cognizant-ai-labs/agentic-web/pull/304

## Inspiration

Every seed packet says "after last frost", but what is the last frost where you live, and
how sure is that date? Frost-date websites are hard to use with an assistant, and the
numbers usually come without their range or method. I wanted a page whose assistant can
read the same weather evidence the page shows, and then act on the visitor's plan —
without the page having a server or its own key.

## What it does

Pick a town: Sow Clock calls the Open-Meteo geocoding API, then pulls ten complete years
of daily minimum temperature (ERA5 archive) for the chosen place. For each year it finds
the last spring frost and the first autumn frost, reports the median, the 10th–90th
percentile range and the frost-free days, and lists the year-by-year table.

From the median last frost it builds a planting calendar for 19 common crops (tomato,
pepper, basil, cucumber, corn, lettuce, carrot, pea, kale, and more): start indoors,
plant out, direct sow, harvest from. You can add a crop with variety and bed, see the
steps that fall in the next two weeks, and remove crops.

The page is an Open Agentic Web site (MVP Profile 0.3): a two-agent network. The front
agent `sow_clock_assistant` talks to the visitor and edits the plan; for frost dates and
crop dates it hands off to `planting_advisor`, which reads the page state and answers
from the same steps the page shows. Seven site actions offered as `website_*` tools
(`get_site_state`, `get_crop_catalog`, `search_places`, `choose_place`, `add_crop`,
`remove_crop`, `clear_plan`), and an action bridge sharing the read-only crop catalog
with any site. `clear_plan` is marked irreversible, so the browser opens a confirmation
dialog listing the crops that would be cleared. The assistant runs in the visitor's
browser on their own model key, through the Otari router by default.

## How it is grounded

Every number the assistant talks about comes from a tool result: the page state and the
crop catalog are built from the same objects the page renders. The instructions forbid
inventing a date, saying a tool ran that did not, or making a promise the page cannot
keep. A visitor can ask "what is my last spring frost?" or "add tomato Sungold in the
south bed" and the assistant answers with the page's own median and range.

## How I built it

Plain HTML, CSS and ES modules, no build step and no server. `garden.js` holds the
frost-date statistics and the 19-crop catalog as pure functions; `script.js` is the page
and the action implementations; `site-actions.js` exposes them to the runtime;
`sow_clock.hocon` is the source of the network, compiled with the official
`build_network.mjs` from the Cognizant agentic-web repository; `runtime/` is the
repository's reference browser runtime unchanged. Tests (Node's test runner, a stub
DOM and a scripted model) cover the maths, actions, dialog and the network. The site
passed the Stage 1 conformance check (scripted model) against the live URL.

## Challenges

Frost is not one date: the 10th percentile is what makes a plan useful. I report the
range rather than pretending the median is a guarantee. Making the assistant grounded in
that range rather than in a plausible-sounding date was the main design constraint. Also
keeping a static page's actions honest: reads require no dialog, writes happen after a
tool call, and the one action that can throw away work (clearing the whole plan) must stop
and ask.

## What I learned

A small set of well-described site actions, each with a clear effect, gave the model
enough to be useful without a large prompt. The site's plain Page object was the single
source for the DOM and for the tool results.

## What's next

More crops and a per-crop user override for the frost date; saving a plan in the browser
(not done: plans live in page memory only). The action bridge is read-only and shares
only public data.

## Built With

html, css, javascript, open-meteo, open-agentic-web, otari, web crypto, node.js
