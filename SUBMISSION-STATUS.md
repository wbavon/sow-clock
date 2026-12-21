# Submission status — Sow Clock (Cognizant Open Agentic Web Challenge)

_Updated 2026-12-22 03:45 HKT._

## Done

- Live site: https://wbavon.github.io/sow-clock/ (GitHub Pages, HTTPS, CORS on the JSON files)
- Repo: https://github.com/wbavon/sow-clock (public, MIT-style example runtime licence)
- Agent network: https://wbavon.github.io/sow-clock/sow_clock.network.json
- Manifest: https://wbavon.github.io/sow-clock/agent-manifest.json
- Stage 1 conformance check against the live URL: **PASS** (scripted model)
- Network: **two agents** — `sow_clock_assistant` (front) and `planting_advisor`
  (specialist for frost dates and crop dates; reads the page state itself). Verified live:
  the execution log shows `AGENT planting_advisor` after the front agent's hand-off.
  Screenshot: screenshot-assistant-two-agents.png
- Node test suite: 13 tests, 13 pass (includes the two-agent contract and the action bridge) (`node --test "tests/*.test.mjs"`)
- Accessibility: axe-core 4.10 runs on the answered page with the developer trace open return **0 violations**
  (tabbable + labelled chat log, named input, named agent/trace landmarks, table header labels).
- Real model check: the assistant answers correctly through a TokenHub BYOK key
  (DeepSeek-V4.1-Flash); screenshot-assistant.png is that real answer.
- Screenshots: screenshot-frost-dates.png, screenshot-plan.png, screenshot-assistant.png,
  screenshot-assistant-two-agents.png, screenshot-full.png
- Screencast: media/sow-clock-demo.mp4 — 72 s of real browser capture on the two-agent
  build, captions only, **no spoken narration** (cannot be the final demo video: rules require the entrant to
  explain the project, not AI generated).
- Official list PR: https://github.com/cognizant-ai-labs/agentic-web/pull/304 (OPEN, MERGEABLE)
- Devpost copy: devpost-submission.md
- Video script to read aloud: devpost-video-script.md

## Submitted

**SUBMITTED 2026-12-22 03:35 HKT** — https://devpost.com/software/sow-clock-plant-by-your-last-frost

Devpost project 1357827; the submissions list shows **SUBMITTED  — Sow Clock — Plant by your last frost**.
Five steps done: overview (title + tagline), details (story, tags, demo URL
https://wbavon.github.io/sow-clock/ , 3 screenshots with captions, YouTube video), additional info
(public site URL, PR link, extra-tool description), finalization (terms accepted).

- Video: https://youtu.be/2O_IPilqqMg — public, 72 s captioned screen recording (voice narration
  was **not** added; the entrant can still replace it before the deadline).
- The accepted YouTube upload is a re-encode of the same recording with an added silent AAC track
  (media/sow-clock-demo.mp4 → yuv420p, ffmpeg), because YouTube Studio rejected the original file
  (yuvj420p, no audio) with “something went wrong”.

## Old blockers (resolved)

Reading from 2026-12-21, kept for the record:

## Blocked — needs the human

1. **Screen is locked.** macOS reports `CGSSessionScreenIsLocked=Yes` since about 02:24.
   CUA returns SESSION_LOCKED and the keychain is unavailable, so Chrome restarted without
   the Devpost login cookies and its Cloudflare challenge cannot be passed. Every browser
   tab is `document.visibilityState = hidden`.
2. After unlock: sign in to Devpost (wangyunbo), open
   https://devpost.com/submit-to/32026-open-agentic-web-challenge/manage/submissions ,
   Start project → fill the draft fields → upload screenshots → paste the YouTube link →
   Submit.
3. **Record the narration.** Read devpost-video-script.md (~1 min 50 s) over the live
   site or cut it over media/sow-clock-demo.mp4. The entrant's own voice is required and
   the rules say "not AI generated". Upload to YouTube as public, copy the link.
   The screencast is silent; add the voice track and re-export or just screen-record the
   second pass. Below 2 minutes.

## Devpost form quick copy

- Project name: Sow Clock — Plant by your last frost
- Tagline: Tell it where you garden. It reads ten years of real daily minimum temperatures
  and turns the last frost into dates for 19 crops — and the assistant can edit your plan.
- Live site: https://wbavon.github.io/sow-clock/
- Repo: https://github.com/wbavon/sow-clock
- Plain English description: the "How it is grounded" … "Built With" sections of
  devpost-submission.md.
