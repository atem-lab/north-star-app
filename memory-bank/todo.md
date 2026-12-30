# To do

Everything still open, one line each: `T-xxx · what is left · who (user: try, decide or pay; us: code) · source`.
Auto-loaded. Smaller and later items are in [todo-later.md](todo-later.md) (read on demand). A finished item is
deleted here (its record goes to state-history.md); a new one takes the next free T-number, never a used one.
Private work (security, the refactor's plan, the backoffice) is only pointed to: docs/system-map/ is git-ignored and
the repo is public, so never copy its contents here.

_Last checked against the code and git: 2026-12-27._

## In progress
- T-001 · Bundles as data: phases 4–5 (phase 3 pushed 2026-12-30; phase 4 planned in five steps, steps 1–2 pushed 2026-12-30, step 3's rules deployed and pushed; step 4 in five parts (founder-bundle.md §8), 4.1–4.3 pushed (4.3b: the six's words and look change in Bundles, fields after 4.5); 4.4 (a competitor's matches on the row, `ours`) built, its rules wait for a deploy before the push; next 4.5; then step 5 the move;  the moved skills on a real model wait in T-025) · us · D-538, founder-bundle.md §8
- T-003 · Media's test in the real app, part 7: a viewer, Safari, a real phone, offline · user · media.md "Found testing"
- T-004 · After media's test: comments as one capability, first · us · comments.md §5
- T-005 · After media's test: a recording's `part` clearer; a crop that makes a piece taller must not cover its neighbour; a private item's menu says `comment (share it first)` · us · media.md §8e
- T-006 · After media's test: `go on` with a recording left behind, way A · us · media.md §8d
- T-007 · Security: what comes next and the backoffice, logs and alerts plan (its §6 waits for the user's answers) · us + user · private: docs/system-map/security-todo.md, backoffice-plan.md
- T-008 · Security audit leftovers P3b, P4–P6, after onboarding · us · private: docs/system-map/security-review-2026-12-25.md
- T-009 · The refactor: D16 (the user's, later), §4's three safety items, the letters after D · user decides, us build · D-469, private: docs/system-map/REFACTOR-PLAN.md

## Next (not started; ask the user which first)
- T-010 · The agent's looks pass, in its own session; its own inner screen (five directions parked) · us, the user picks · D-535, agent-live.md §7, agent-inside.md
- T-011 · The phone pass, planned with the user first: the workspace's pages, panels, focus, consoles, the agent's column, windows full screen everywhere, the toast under the foot bar, the settings dot, North Star's place, the sound player under the orb; new phone code in a phone-only part · us + user · D-511, memory mobile-view-todo.md
- T-012 · A type's pane in Bundles and the change-type window: a clear UI refactor; renaming a choice's value (`signed` → `won`) without losing it · us + user · D-499, D-531
- T-013 · The agent suggests a bundle (and a use case) when a workspace needs one, evals first · us · D-522, D-530
- T-014 · atem-lab.com's product page: words about card types (not only founders), English and German · us, atem-lab.github.io's session · D-522
- T-015 · Sign-in by Microsoft: the user's console steps first · user, then us · D-474, sign-in.md §6
- T-016 · Loads, with the user: what the fill shows while it comes, the curtain's 0.9 s minimum, failure words, the agent's code as a part, a matrix's cells one document a row, which parts are fetched ahead, the workspaces page's ~200 KB unused · user decides, us build · D-458, loads.md §7
- T-017 · Loads step 5: the board, the workspaces page's listeners per card, a first screen without JavaScript · us · D-458, loads.md §4
- T-018 · Talk, Tasks and Docs: flows for the three pages; the agent as the page; the comment lesson's `cards` page still plays the old threads scene · us · D-459
- T-019 · The agent's lessons and demos, and its answers drawn by the shared Markdown renderer, after its looks pass · us · D-312, D-411, D-424
- T-020 · The Google Cloud trial ends 2027-02-22: an upload cap and a spending stop first, then the paid account; remind the user from late January · us, then user · memory google-trial-ends.md
- T-021 · The agent on the server (paused): the user's four steps to switch it on (Token Creator + IAM Credentials API, `admins/{uid}` by hand, a separate OpenAI project with a hard limit and its key in the backoffice, a try); then the privacy paragraph (§11), KMS, the audit log bucket, evals ≈ $12; code: OpenAI's own figure beside ours (P6), a person's own calls in Settings · user, then us · D-434, agent-server.md
- T-022 · Orrery's waitlist: a way to write to it when Orrery is ready (each entry's `lang`) · us + user · D-429

## Waiting on money or keys
- T-023 · A new OpenAI key in Settings → agent (the saved one is revoked); then a recording's write-out (D-521) and the workspace key (D-427) with a real key · user (key), then try · media part 4
- T-024 · Media part 6, the agent and media (never takes a picture, opens a site live or starts a write-out by itself, ignores a page's instructions), on a Claude key · user pays · D-518
- T-025 · Agent evals on OpenAI credit (≈ $16): Test an idea's eight skills now a bundle's (D-538 phase 3: its guide line, the web off), routed on skills, plan-strong, terra single, the map at 3000; then P3 routing in the app (a cheap and a strong model, a job's cost, a budget per chat) and the map's default · user pays, us · D-341, agent-pipeline.md §7
- T-026 · Agent runs on real models: `/restructure`; organising (look/structure, D-327); big jobs' evals (D-328); deletes edit-10/14 (D-333); edit-17 (bug 43), bug 44 measured; the web and `/research` on a real key, its search count, page age of a source (D-360, D-362); the job driver's pause (D-388); D-499's types on an OpenAI model, if wanted · user pays · agent-bugs.md
- T-027 · Catalyst: `/business-model www.axelspringer.com/en/` on a Claude and an OpenAI model, then `/business-ideas`; a timed run on two other sites · user pays · D-502, catalyst-demo.md
- T-028 · Plans, payments and what each plan holds; file space by plan waits for it · user decides · Q-047

## To try in the real app (the user; dark and light, touch, a phone, a tablet unless said)
- T-029 · The spine (D-496, the back arrow D-507) and a piece's spine (D-500 step 8, D-503, D-513): 25 % and 400 %, an old stuck piece
- T-030 · Side panels and pages (D-516, D-524, D-527), the island (D-534); a real model's plan not listed twice (D-520)
- T-031 · Card types phases 5–11 (D-517, D-522, D-523, D-525), holders (D-531), cards that contain and count (D-536; seed in tests/flows/card-depth.flow.mjs), bundles and use cases (D-530); card types' test list items 1–3 and 41
- T-032 · Media: `take its picture` on a link (D-526); recording on Safari, Firefox and a phone's microphone (D-519); your own Figma link
- T-033 · Google's sign-in in the same tab on Chrome, Safari, a phone (D-493); the sign-in link with an Outlook address (D-504)
- T-034 · The workspaces page with real data (D-480, D-481, D-506, D-510, D-511); read the greeting lines and add or remove some (D-484)
- T-035 · Looks: the mascot in light (D-501); "Çizgi" buttons and the landing (D-477); the backdrop at any page zoom (D-475); loading as one set (D-466); light's dark ground (D-421); Settings (D-491); the finder, the guide and the lesson chip (D-495, D-497); squircle corners in Safari and Firefox (D-380); the few-cards fill numbers (D-363)
- T-036 · Older, never seen: a console at 25 % and 400 %; the sheet with a pane beside, touch (D-387, D-395); a pinch and Talk on a phone (D-435); a `.zip` import live; Settings' name line and people here's `+N`; two setups in two panes and deleting a document from its window (D-392); a timeline's filter with people from many decks (D-364); Docs with real data and touch (D-459)
- T-037 · Loads with real data (D-458, only measured on the emulators); a write past 500 documents and the 10 MiB limit on a throwaway workspace (D-369)
- T-038 · Two people at once: writing a document together (D-374, D-460), the agent beside its panels (D-535); `cleanUpWorkspaceAi` on others' private `agentChats` (never run)
