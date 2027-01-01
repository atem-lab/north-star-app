# State History

What was done and verified, session by session, moved out of state.md on 2026-10-18 (verbatim). Not auto-loaded.
Append a `## Done (<topic>, <date>)` section here when work finishes; state.md keeps only the current snapshot.

## Done
- **Phase 0**: specs, memory bank, scaffold, ASCII design language, GitHub Pages workflow (commit `e114f34`)
- Backend: Firebase project `north-star-db` (Google auth, Firestore, RTDB europe-west1); `.env.local` filled; rules deployed
- **Rules verified**: `tests/rules.test.mjs`, 33 checks on the emulators (membership, invite-code join, roles, presence)
- **Emulator dev mode** (`npm run dev:emu`) with test users Alice/Bob/Carol (D-020)
- **Workspaces page**: live list, create (with invite code), join by code (case and dash insensitive), error states
- **Idea canvas** (`src/views/canvas/`):
  - R3F board: pan (drag empty board), zoom to cursor, faint `+` grid, dimmed ASCII backdrop
  - Cards: lit slabs, accent strip, SDF title/notes/tags, hover lift, stable layering
  - Create: double-click the board or `[ + IDEA ]` (nearest free spot)
  - Drag to move: live local position, writes streamed every 120 ms (collaborators see moves), smooth damping for remote moves
  - Shift+drag card → card to link; curved dashed animated edges; duplicates prevented
  - Detail panel: title, notes, tags, colour, links (change kind, remove, jump), two-step delete (also deletes its edges)
  - Invite chip copies the code; non-members see "not found or not a member"
- Verified end to end in Chrome on the emulators (create, edit, drag, link, join as Bob, Carol refused)

## Done (UI feedback rounds, committed in `76ff572`)
- Loading: flowing background + corner status, then a cell-by-cell top-left → bottom-right rebuild (D-025)
- Background flows like a fluid with no mouse influence (D-026)
- Fix: a single click on a card now opens the panel (the board underneath was deselecting it)
- One HUD with breadcrumbs and consistent margins on every page (D-027)
- Workspace card rename mode (`[save] [cancel]`), and message/actions split in every card footer
- Living background in generations; fixed the uniform bug that had kept it static (D-028)
- Removed the floating post-its (also fixes the post-it flash on reload)
- Pixelated wave on mount/unmount for forms, workspace cards, empty state, detail panel, invite chip, landing CTA (D-029)
- In-app motion setting in the HUD (D-030)
- Removed the magenta edge from the page-load reveal (D-031); idea cards wave in on the board (D-032)
- One entrance everywhere: cell-by-cell build-up (D-034), including the landing headline after sign-out; waves and rise removed
- Random cell order, everything animates together, faster (D-035: 320/400/260 ms)
- Workspace rename (card action + canvas header), delete for owners (cascades ideas, links, invite code), leave for editors (D-023)
- Consistent framed surfaces everywhere (D-024)
- Rules: 41 tests pass; deployed

## Done (Phase 2 first pass, checkpoint commit)
- Workspace layout route loads all collections once; HUD tabs `[ideas] features competitors matrix` (D-036)
- Data layer: generic `nodes.ts` (create/update/move/cascading delete), `edges.ts`, `comparisons.ts`; `ideas.ts` removed
- Board/cards/detail panel generic over `idea | feature`; features board with priority/status/effort; idea → "To feature" (D-037)
- Camera position remembered per board; `?n=<id>` selects and focuses a node from any link
- LinkList with a "+ link" picker across all node types; links into other views navigate there
- Competitors: rail + profile (autosave fields) + features grouped by category (D-038)
- Matrix: features × competitors, click to select / click again or 1–4 to set coverage, notes, "their version", verdict (gap / table stakes / mixed)
- Rules: collection allowlist + shape validation; 56 tests pass. **Not deployed yet** (old rules still allow everything for members, so the client works either way)
- Verified on emulators with headless Chrome (tabs, promote, jump, competitors, matrix)

## Done (Phase 2b step 1, 2026-10-17)
- Spec accepted with the user: customers are items and double as segments (`for` edges drawn as card labels), user-created,
  any kind of startup; Flow order Customers → Problems → Competitors → Ideas → Features (D-042 to D-045)
- Data: `domains`, `customers`, `problems` collections; `domainId` / `domainIds[]` on items; competitors get `x, y`;
  `src/data/domains.ts` (create, rename, delete → items become unsorted). Rules + 10 new tests (66 pass). Rules deployed 2026-10-17; step 1 pushed.
- One board (`/w/:wid`) with all five types, each with its own card shape (customer: rounded + `@`, problem: magenta band + `!`,
  competitor: wide double rim, feature: `◆`). Competitors without a position get a free spot on first view.
- HUD domain tabs (`[all] … + domain`, click the current tab to rename, `×` → `delete?`), filter bar (types + `for:` customers),
  view switch bottom-right (`board`, `matrix`). Filters and last `+` type remembered per workspace (`src/state/workspaceView.ts`).
- Side panel for every type with domain and `for` pickers; competitors open their profile there (`CompetitorProfile.tsx`, formerly the competitors page).
  Selecting a customer highlights its tagged items and shows those lines. Shift+drag picks a sensible link kind (`solves`, `competes-with`, `for`…).
- Matrix follows the domain tab. Old `/features` and `/competitors` routes redirect to the board. Links use `?n=<id>` (+ `&f=` for a competitor's feature).
- Verified on emulators with headless Chrome (seeded workspace; add/rename/delete domain, create + tag, customer highlight, competitor panel, matrix, redirects).

## Done (Phase 2b steps 2–3, 2026-10-17)
- **Table** (`/w/:wid/table`, `src/views/table/`): rows grouped by domain (multi-domain items show in each; unsorted last), sortable headers,
  inline name, domain/for pickers in portal popovers, feature priority/status selects, "linked to" summary; type opens the side panel.
- **Flow** (`/w/:wid/flow`, `src/views/flow/`): columns in chain order (D-045), one row per problem (its customers, competitors of it or its ideas,
  ideas, features), then ideas without a problem, customers with neither, and a "not linked yet" row; gaps read `(none researched)` etc.
- Both use the filter bar, domain tab and the shared side panel (`useSelectionScope` in `src/views/workspace/graph.ts`). View switch: board flow table matrix.
- Verified on emulators with headless Chrome (sort, tag via popover, inline rename, domain filter, flow rows and panel).

## Done (undo, 2026-10-17)
- Undo/redo + Delete key + toast (D-046). Verified on emulators: edit undo/redo, Delete-key cascade delete restored
  (competitor + its feature + matrix cell + link), create undone, a drag undone in one step.

## Done (groups, 2026-10-17; removed later the same day, D-049)
- Groups as frames on the board (D-047): `+ Group`, drag label to move with contents (one undo step), corner resize, group panel,
  Delete key, domain-aware. Rules + 3 tests (69 pass), deployed and pushed 2026-10-17. Verified on emulators (move with members, outside card
  untouched, undo, double-click inside creates a card, resize, delete keeps cards).

## Done (board rework, 2026-10-17)
- Removed domains (D-048) and groups (D-049) from UI, data layer and rules (retired collections stay readable/deletable).
- Text labels on the board + "go to" jump list with 1–9 keys and camera glide (D-050); zoom-out to 260.
- Per-type card silhouettes (D-051). Example workspace button (D-052).
- Rules: 69 pass. Verified on emulators: example creates, jumps, zoom-out, typing text on the board, undo of a new label,
  Flow/Table/Matrix with the example. Rules deployed and pushed 2026-10-17.

## Done (controls + settings, 2026-10-17)
- Zoom-out no longer clips cards (far plane 1000, limit 150). One `+` create menu, `show`/`for`/`go to` dropdowns,
  views as a menu bar beside the breadcrumb (D-053). Settings modal with account, workspace invite code, motion, later-phase
  placeholders (D-054). Verified on emulators with headless Chrome. Pushed later with the flat-card change.

## Done (flat cards + tags, 2026-10-17)
- Flat cards with type-colour left border + label, no colour picker (D-055); tags as grouping with TAG filter and Table column,
  competitor tags (D-056); breadcrumb name not editable. Rules: 71 pass, **not deployed**. Not pushed.

## Done (cards, panels, links, 2026-10-17)
- No notes on cards; `for` dropdown and tag picker in panels; "To feature" removed (D-057). Competitor feature stack that fans
  out (D-058). Links with arrows and kind labels (D-059). Fit-all on open; Matrix full height (D-060).
- Dev hook `window.__boardItems` (board items with ids) for automation.
- Verified on emulators with headless Chrome; rules 71 pass. **Rules (competitor tags) not deployed, nothing pushed.**

## Done (calmer board, 2026-10-17)
- No double-click create; cards don't lift/scale and drop exactly under the pointer; dimmer backdrop in workspaces (D-061; slowing it was reverted).

## Done (safer joining, 2026-10-17)
- D-062: a code no longer joins anyone by itself. It sends a join request the owner approves or denies in Settings
  (count on the Settings button, "· N waiting" on the card). Owners can also invite by email (no mail sent; the invite waits on the
  invitee's workspaces page) and make a new code. "Waiting" strip on the workspaces page for invites and your own requests.
- Rules: 108 pass, deployed and pushed 2026-10-17. The new client needs the new rules (joinRequests) and the old direct join is now refused, so
  deploy rules and push together. Verified on emulators with headless Chrome (Bob asks → Alice lets in; Carol invited by email → joins;
  duplicate request message; new code).

## Done (settings redesign, 2026-10-17)
- D-064: account chip + ⚙ icon button side by side; settings modal with a side menu (account / workspace / app) and pages on the right; tabs on narrow screens.
  Verified with headless Chrome on the emulators (all three pages, 390 px width). Ships the D-063 background on/off control. Pushed 2026-10-17.

## Done (motion default + background switch + GPU, 2026-10-17)
- Full motion by default, `background: on | off` in Settings → app (signed-in pages only), field at one texel per cell,
  backdrop 30 fps on demand + low-power context, board on demand (D-063). `postprocessing` packages removed.
- Verified with headless Chrome on emulators: landing 30 renders/s, idle board 0 draws, panning draws, background off removes
  the canvas, the landing still flows after sign-out; same frame as before at a pinned clock (glyphs a touch crisper). Not committed.

## Done (go-to fix, 2026-10-17)
- "go to" jumps glide every time: `flyTo` now asks the on-demand board (D-063) for a frame, so the glide starts by itself; before,
  it only moved if something else happened to draw a frame. Verified headless: jump, pan, jump again (and to other labels).

## Done (presence + live cursors, 2026-10-17)
- D-065: `src/data/presence.ts` (session hook, throttled whole-node writes, heartbeat, stale filter), `PeerCursors.tsx` (cursor reporter +
  remote cursors with glide and cell trail), peer-selection rim on cards, `PeopleHere` in the HUD.
- RTDB rules tightened (field types, view list, no unknown fields, `ts <= now`); 116 rule tests pass; **rules deployed** 2026-10-17.
- Verified with two headless Chromes on the emulators (Alice sees Bob's cursor and name at the right spot, his selection rim,
  "Bob · table" after he switches views, gone after he closes the tab). **Not committed or pushed.**

## Done (view tabs, 2026-10-17)
- D-066: views as unframed tabs with a sliding magenta underline; dropdown triggers a fixed 30px tall (`go to` was shorter);
  breadcrumb collapses to `#` below 760px. Unframed gear (magenta bar while open), rule before the account chip. Filters: `LABEL │ value`,
  type-colour squares for SHOW, lit (cyan) when narrowing. Verified headless on emulators at 1280 and 390 px. Not committed.

## Done (follow + typing + colours, 2026-10-17)
- D-067: follow a person (view + cursor, framed page, Esc), one ring + name per person on a shared card, `Bob ✎ title` on the card /
  panel strip / field outline, join-order colours (no clashes up to 5), own colour on the account chip, cursor trail removed.
- Rules (+ `edit`, `field`, `since`): 118 pass, **deployed** 2026-10-17 (a superset, safe for the live client).
- Verified with three headless Chromes on emulators (rings + names, `Bob ✎ title` outline in Carol's panel, distinct colours,
  Alice follows Bob to x=30 and into Table, Esc stops). Not committed.

## Done (selections in every view, 2026-10-17)
- D-068: Flow rings + names, Table colour bar + names, Matrix cell rings + names (cell selection broadcast), header tags for selected
  features/competitors. Verified with three headless Chromes on emulators. Light-mode prep: tags use `var(--on-accent, #000)`, washes use
  `--wash-*` tokens with the old values as fallbacks (tokens come with light mode, D-069, other session). Committed and pushed.
- Known dev-only console warning: drei `<Html>` (cursor tags, card name tags) logs "synchronously unmount a root" when the board unmounts
  while one is shown. Harmless.

## Done (readable URLs, 2026-10-17)
- D-070: `/workspaces/<id>/table?item=<id>` instead of `/#/w/<id>/table?n=<id>`; sign-out lands on `/`; a link opened while signed
  out continues after sign-in; old hash links are upgraded; build writes `404.html`. Verified headless on emulators (old link → `/`
  → Alice continues to it; example → table tab → reload deep link; sign out → `/` with nothing remembered → Bob lands on `/workspaces`;
  `?item=` selects the card and opens its panel). Not committed. First push: check a deep link on the live site loads (404.html).

## Done (light theme, 2026-10-17)
- D-069: `theme: dark | light | system` in Settings → app (default dark), tokens + WebGL palettes, a printed ASCII backdrop on paper,
  theme-aware presence colours, no-flash script in index.html, neutral grey light background (#f5f5f5; warm off-white rejected). The motion switch is removed from the landing (user request). CLAUDE.md: defaults are always dark / full motion / background on; changes only in Settings.
- Verified headless on emulators in both themes (landing, workspaces, board + panel, table, flow, matrix, settings); dark looks unchanged. Not committed.

## Done (Phase 3 wrap-up, 2026-10-17)
- D-071: removed the typing indicator (`edit`/`field` writes, `Bob ✎ …` on cards, field outline); the panel strip says `Bob is here`.
  Following across views verified on the new `/workspaces/…` routes (D-070). Not committed.

## Done (welcome intro, 2026-10-17)
- D-072: stars fill the sky while a red-orange sunrise glows low from the lower left (from the bottom edge; the landing's headline scrim
  fades in only as the intro ends), the north star last (upper right), then a slow melt into the flow (first 10 s of the backdrop).
  Galaxy, nebula, Milky Way and shooting stars removed (user). "North" r/t no longer touch.
  Light theme: the ASCII pass now blends ink in sRGB, so stars, the north star, the orange glow and the flow print as strongly as dark
  shows them (they were nearly invisible). Verified headless (dark timeline 1.5–11 s; light at 5.5 s and 12 s; light example workspace
  on emulators: cards still read fine over the 14% backdrop). Committed and pushed 2026-10-17 (`1f7688b`).
- Light night sky (D-072, after `1f7688b`): signed out only, the landing's light-theme intro is a dark-blue sky with white stars, a
  brighter sunrise and light text; it sweeps in with the page's entrances as eight tones crossing diagonally from the bottom left
  (0.8 s) and goes out the same direction from 8.4 s; text follows the sweep. Signed-in pages see the intro on paper. Verified headless (light reveal / 3 / 8.7 / 8.8 / 9.3 s, signed-in /workspaces in
  light on emulators: no night). Committed and pushed 2026-10-17.

## Done (Phase 4.1: assistant orb + chat, 2026-10-17)
- D-073: ASCII orb with eyes bottom-right in workspaces → chat panel; OpenAI key in Settings → ai or in the chat; gpt-6-luna; read-only
  workspace brief per message. Build passes. Verified headless on emulators with OpenAI mocked (key check, streaming answer, brief contents,
  Escape closes). The user tried it with a real key: works. Committed and pushed 2026-10-17 (`5e68424`).

## Done (Phase 4.2a: proposals, 2026-10-17)
- D-074: `propose_changes` tool, `[ref]`s in the brief, checklist under the answer (dependencies, live validity), apply = one batch +
  one undo step, new cards placed in their type's column. Verified headless on emulators with OpenAI mocked (9 rows incl. a bad ref,
  unticking an idea drops its links, apply → cards in their columns, next turn carries the outcome, one Ctrl+Z removes all).
  The user tried it with a real key: works.
- D-075: deletes and unlinks in proposals (cascade like a hand delete, one undo step, clashing rows off); prompt wires new items into
  the chain, adds a missing customer/problem, commits to judgements. Verified headless on emulators (delete ShiftGrid: its 9 mentions
  gone from the brief, a real unlink, a clashing matrix row off, a not-linked unlink disabled; one Ctrl+Z brings all back).
  The user tried it with a real key: works. Committed and pushed 2026-10-17.

## Done (Phase 4.2b: web research, 2026-10-17)
- D-076: `[web]` switch in the chat (off by default, remembered), OpenAI `web_search` tool, search status + queries, numbered clickable
  sources, links in answers, `Sources:` in proposed competitor notes and `sources:` on checklist rows. Verified headless on emulators with
  OpenAI mocked (tool sent only when on, prompt matches, sources and links render, proposal shows domains, switch survives reload).
  The user tried it with a real key: works. Committed and pushed 2026-10-17.

## Done (competitor fan-out fix, 2026-10-17)
- D-058 refined: a competitor's features stay stacked while it is pressed or dragged and fan out when the click is released
  (`pressing` in `canvasStore`). Links to a stacked feature always show, drawn to the competitor card (one line per card pair).
  Verified headless on emulators (example workspace, stacked and fanned). Committed and pushed 2026-10-17.

## Done (Phase 4.2c: model per task, 2026-10-17)
- D-077: Settings → ai → models: chat and research pickers (4 listed models + any id; prices removed by D-079), checked against the key before saved,
  research used while [web] is on, header shows the model in use. Verified headless on emulators (research → gpt-6.1-sol saved; bogus id
  refused with "Still using …"; requests go to gpt-6-luna with web off and gpt-6.1-sol with web on). Committed 2026-10-17 with D-079.
  **Phase 4 is done.**

## Done (orb redesign, 2026-10-17)
- D-078: bigger orb (88 px), Grok-style eyes, six hover moods, ten idle antics + sleep, chat reactions (curious, thinking,
  yapping via the new `talking` mood, tired, sad/dead on close, revive), no tooltip. Dev hooks `__orbAntic`, `__orbFace`, `__orbReact`.
  Verified headless with a temporary preview page (every expression captured). Committed 2026-10-17.

## Done (Phase 4.3: workspace key + usage log, 2026-10-17)
- D-079: `functions/` (setWorkspaceKey, aiMembers, ai streaming proxy, cleanUpWorkspaceAi), rules for `ai/config`, `aiUsage`, `aiSecrets`
  (142 rule tests pass), `callAi` wrapper logging every call, Settings → ai → keys / usage, key choice per workspace, prices removed from
  the UI (estimates only in the log). CLAUDE.md key rule updated (user approved). Verified end to end on emulators with two headless
  Chromes and a fake OpenAI (key stored encrypted only; Bob refused, then allowed; his call reaches OpenAI with Alice's key and store:false;
  server-written log; Bob sees his, Alice sees Bob by person; Bob's own-key call logged by him and invisible to Alice).
  Committed and pushed with the rules deployed 2026-10-17; the workspace-key section is hidden on the live site
  (`WORKSPACE_KEYS_LIVE = false` in src/data/ai.ts) until functions deploy. **To finish: Blaze (the user's payments profile
  was refused once, OR_BAOOC_15; retrying after 24 h, likely a profile country vs German card mismatch), `AI_KEY_SECRET`,
  `npm run deploy:functions`, flip the flag, try with a real key.** Workspace-delete cleanup trigger not exercised yet.

## Done (Phase 5 part 1: export, import, TSV, PNG, 2026-10-17)
- D-080: Settings → workspace → export (.zip bundle, matrix .tsv, board .png without the grid); "import" strip on the workspaces page. `src/io/` (bundle, tsv),
  `src/data/importWorkspace.ts`, `src/views/matrix/reading.ts`, `Snapshot` in Board.tsx. New dependency: `fflate`. No rule change.
- Verified headless on emulators in dark and light: example → zip/tsv/png downloaded; zip imported as a new workspace whose re-export has
  the same counts, the same links and the same matrix cells by name, with new ids; a non-export file is refused. Build passes. Committed and pushed 2026-10-17.

## Done (assistant window, 2026-10-17)
- D-081: the chat is a resizable full-height window on the right; the app (`[data-app]`, `contain: layout`) makes room; the orb
  glides into its header; framed composer; full screen below 760px. Verified headless on emulators with OpenAI mocked
  (1440 dark, 1280 light, 390 narrow: open, streamed answer, close with the sad/dead reaction).
- D-081 second pass: instant app width + board keeps its left edge + FLIP glides (glide.ts), window lifted up by the orb,
  black see-through window, orb glides around side panels with bumped/free reactions. Verified with a timestamped CDP screencast
  on emulators (open, close, side panel in and out: no board jump). Committed 2026-10-17 (not pushed).

## Done (small cleanups, 2026-10-17)
- PeerMarks (Flow rings, Table bars, Matrix cells, name tags) draw presence colours in the theme's shade: `usePeersOn` maps them
  through `themeAccent` (D-069). Retired `edit`/`field` dropped from database.rules.json (D-071); rules 145 pass, **deployed** 2026-10-17. Committed 2026-10-17 (not pushed).

## Done (assistant knows the startup, 2026-10-17)
- D-082: the prompt says North Star is the app, never the startup; brief starts with `WHAT WE'RE BUILDING` and is wrapped in
  `<workspace>` tags; Settings → workspace → building edits `workspace.description` (example and import fill it). Rules: 145 pass,
  Firestore rules deployed (database.rules.json left alone: another session's `edit`/`field` removal). Verified headless on
  emulators with OpenAI mocked (field shows the example text; an edit reaches the next request's instructions). Committed and pushed 2026-10-17.

## Done (assistant agent loop, 2026-10-17)
- D-084: up to 6 steps per answer, `get_items` (read items in full), proposals report bad rows back and can be redone in the
  same answer, last step `tool_choice: none`. Each answer lists its steps live (searched / read / proposed / thinking). Proxy whitelist passes `include` + `tool_choice` (not deployed). Verified on
  emulators with a fake OpenAI. Committed (not pushed). The user tried it with a real key: works, including a [web] answer that
  also calls a tool (`web_search_call` items are accepted back with store:false; checked 2026-10-18).
- D-085: analysis modes (`/validate /interview /swot /gaps /next /pitch`) in the empty chat and a `/` menu; a mode uses the
  selected card when it fits. Caret only while text streams. Verified on emulators with a fake OpenAI.
- D-086: board organising: `arrange_area` / `rename_label` / `delete_label` rows, layout in `src/ai/arrange.ts`, `/organize`
  mode; one undo step. Verified on emulators with a fake OpenAI.
- D-087 (2026-10-18): preview a proposal in the app (`[preview]` in the checklist): every view shows the ticked rows as if applied,
  with new/edited/moved/deleted marks; a bare screen (no HUD/filters/tools, own view tabs) where nothing is editable; Esc closes. Functional only: the user will redesign the assistant UI
  and the preview's look later. Verified on emulators with a fake OpenAI.
- D-088 (2026-10-18): deep research (`/research <topic>`): plan → pick questions → up to 3 web researchers at once → one report
  with sources, a proposal and `download report .md`. Verified on emulators with a fake OpenAI; the user tried it with a real key: works.
- D-078 to D-088 committed and **pushed 2026-10-18** (live deploy green; deep links serve the app via 404.html).
- D-089 (2026-10-18): research reports are structured (`write_report`) and open on a report screen (answer, sections with
  numbered sources, implications with item links, open questions, sources, .md); light Markdown (lists, bold) in answers.
  Verified on emulators with a fake OpenAI. The user ran a real `/research` with D-088 + D-089: works. Committed and pushed (`576d826`).
- D-090 (2026-10-18): reports tab (`/workspaces/<id>/reports`): research reports saved at once for their author, `share` shows
  them to the workspace; any chat can be written up as a report on request (`make_report`), saved when you press save.
  Rules: 191 pass. Verified on emulators with headless Chrome, two users and a fake OpenAI. Firestore + RTDB rules **deployed** 2026-10-18
  (a superset, safe for the live client). D-091: `upload .md` on the reports tab (own Markdown reports, parsed to the same
  shape; round-trips the report screen's download); rules 193 pass, deployed 2026-10-18. Committed and **pushed 2026-10-18** (`a86583c`, live deploy green). The user tried reports with a real key 2026-10-18: works.
- Assistant roadmap with the user (in order): agent loop, analysis modes, board layout, preview, deep research, saved
  reports (all done; whole chats stay unsaved, the user chose reports instead) → the user's
  own redesign of the assistant UI and the preview (started: D-094) → reading attachments (after D-083).

## Done (orb easter egg, 2026-10-18)
- D-092: once in a long while the idle orb turns into a pomegranate (squat fruit shape, small dark calyx, speckled skin, an open slice of seeds) for 28–45 s, then bursts into seeds and the plain orb builds back;
  typing `nar` outside a text field turns it (and back). Verified headless with a temporary preview page (dark + light, `__orbPom()`;
  `nar` in an input does nothing, `Nar` on the page turns it, `nar` again turns it back). Build passes. Committed and pushed 2026-10-18.
- Fix (2026-10-18): a second `nar` after the burst turned nothing red (`popped` stayed true after the burst, so `pomK` never
  grew again); it's reset when the plain orb is back. Typecheck passes; not checked in a browser. Committed.

## Done (Phase 5: attachments, 2026-10-17, on the emulators only)
- D-083: images, SVGs and PDFs on every card and competitor (`src/data/attachments.ts`, `src/views/workspace/Attachments.tsx`):
  thumbnails + lightbox, file rows, attach button + drop on panel, progress, undoable remove, `N files` on the card, names in the
  assistant brief, export/import with files. `storage.rules` (new), `firestore.rules` (`attachments`), `cors.json`, storage emulator
  on 9199. Hidden on the live site (`ATTACHMENTS_LIVE = false`). Rules: 165 pass. Build passes. Committed 2026-10-18 (`350243b`), pushed 2026-10-18 (still hidden on the live site).
  Firestore rules deployed 2026-10-18 (`--only firestore:rules`); storage.rules wait for Blaze.
- Verified headless on emulators: an 18 MB 4000×3000 PNG became a 289 KB 2560×1920 WebP with a 320×240 thumbnail; PDF and SVG rows;
  `.exe` and an 11 MB PDF refused in plain words; lightbox opens the full image, Esc closes it (panel stays); SVG shown through `<img>`;
  PDF link opens a new tab; card meta `3 files`; Bob (joined by email invite) sees the files live, and a remove + undo by Alice live;
  Carol refused ("not a member"); Storage rules (outsider, 11 MB, .exe, delete) in the rule tests.
- Also verified (2026-10-18): delete an item with three attachments → its records go with it → one Ctrl+Z brings the item and all three
  files back (alone, and with Bob watching it go and come back); export zip holds `attachments/<id>/<name>` (records without path/uid);
  import puts the files on the same item under new ids (thumbnail remade); light theme and 390 px (no horizontal scroll) screenshots.
- **Emulator-only slowness, not a bug in the app:** after a reload, once a panel has asked Storage for a file URL, that tab's next
  Firestore write can sit ~55 s *in Chrome's queue* before it's sent (CDP timing: stalled 55 002 ms, server 82 ms; another tab's write
  at the same moment took 45 ms). The emulators speak HTTP/1.1, so Chrome's per-host connection limit queues the request; the live
  Firestore and Storage use HTTP/2, which doesn't queue like this. Watch for it once attachments are live anyway.
- At 390 px the board's filter bar overlaps the top of the side panel (was already so; not from attachments).

## Done (consistent pages, 2026-10-18)
- D-093: audit (headless screenshots, dark/light/390) of board + panel, flow, table, reports, report screen, Settings; the assistant
  chat left out on purpose. New tokens (`--text-lg`, `--text-heading`, `--text-hero`, `--track-*`, `--measure`), `src/ui/foundation/Page.module.css`
  (page, toolbar, title), `fieldLabel` (Frame), `small` `[verb]` button (AsciiButton.module.css) replacing five hand-made copies.
  Reports left-aligned with its header in the filter row's place; table fills the width with "…" names; one Settings label column;
  stale "coming later" removed; phone side panel covers the filters. No raw font sizes or letter-spacing outside AiChat.
  Follow-ups: all actions lowercase (uppercase only for labels); workspace-card hover regression fixed.
  Later the same day: `src/ui/primitives/Select.tsx` replaces every native `<select>`, and `+ link` opens as a dropdown instead of spreading
  inside the panel (`src/ui/foundation/floating.ts`); verified headless, dark, light and 390. Committed and pushed 2026-10-18.
  Build passes; verified headless on emulators (no horizontal scroll at 390, light theme). Committed and pushed 2026-10-18.

## Done (assistant redesign, step 1, 2026-10-18)
- D-094: chat restyled as a terminal log; window builds up cell by cell; a preview or report opens a stage on the right while
  the chat glides to the left (stageMotion.ts, stage.ts). Verified headless on emulators, dark and light. Committed and pushed 2026-10-18.
- D-095: empty chat = small box that rises from below and lifts the orb onto its edge; the first message grows it tall and
  the orb drops behind the edge to peek; header = model + clear + close (perch.ts). Verified headless, dark and light. Committed and pushed 2026-10-18.
  Follow-up: in the tall chat the orb rests in the middle, wanders off to peek now and then, and when the column crosses to a
  preview it slides, is shaken, composes itself and walks back (perch.ts springs; `shaken`/`composed` in AiOrb). Verified headless.
  Second round of fixes (orb back to its corner on close, no command list in the empty box, eased `/` menu, side panels end
  above the small box, side panels glide when the tall chat closes). Verified headless.
  Then: a side panel knocks the orb aside on the small box; the tall chat slides whole on open/close; the orb is 1.5× on the
  tall chat. Verified headless.
- D-096: the preview's look: diff signs and colours (`--diff-*`) instead of name tags, deleted items grey and struck, moved
  cards' ghosts, new links in the new colour, `was` + old values under edits, frame-all on open, a stepper (`‹ n/N ›`, n/p)
  and rows lit both ways between chat and stage, the stage as one box with its title in the top edge. Verified headless,
  dark and light. Committed and pushed 2026-10-18.
- Next in the redesign (with the user): the report screen's look on the stage, the steps/streaming states, narrow screens
  (below 760 px the chat still covers the stage).

## Done (settings reorganised, 2026-10-18)
- D-097: grouped menu (you: account, display · workspace: general, people, export · assistant: keys, usage), page title +
  description, framed sections with notes at the foot, rows with the name and a readable hint beside the control, `--fg-muted`
  for help text, `Choice bare`, dialog 960 × 720. Verified headless on emulators: every page in dark and light at 1440 and dark
  at 390 (tabs clear of the close button). Build passes. Committed (not pushed).

## Done (roles + load on demand, 2026-10-18)
- D-098: owner/editor/viewer with several owners, a people list (members directory) with role pickers and remove, reports
  as summary + body, reports/people/usage paged 20 at a time and loaded only where shown, loading lines. Rules 232 pass.
  Verified headless on emulators (seeded 25 members, 25 reports, 25 calls; 18 checks: viewer lock and toast, live role
  change, co-owner unlocks stepping down, paging, report body loading state, usage totals). Build passes.
  **Deployed 2026-10-18:** indexes (built, READY) then Firestore + RTDB rules, and pushed (live deploy green; the live
  bundle has the new code). Storage rules still wait for Blaze. Functions changed too (roles, aiMembers removed),
  deployed later with D-079.

## Done (assistant builds the board from a report, 2026-10-18)
- D-099: the report open on the report screen goes into the brief in full (`OPEN REPORT`), the brief's other reports get a
  `[report:…]` handle and `get_report` reads one in full (`src/ai/readTools.ts`, `fetchReport` in src/data/reports.ts); the
  agent loop runs tools async now. `/analyze` (`build from a report`) turns the open (or named) report into a proposal:
  new items wired into the chain, edits with `Sources:`, links, matrix cells, an area. The `/` menu says `on <report>`.
  Verified headless on emulators with a fake OpenAI (uploaded .md → opened → `/analyze`: the brief has the report in full
  with its sources' URLs, get_report reads it by handle, a bad handle is a warn step, the proposal shows). Build passes.
  Committed (not pushed). Not tried with a real key yet.

## Done (reports: tab page, chat report on the stage, table + reader, 2026-10-18)
- D-100: reports from the tab open as a page of the tab (`ReportPage`), the chat's own report stays on the stage; shared
  body `ReportDocument`. Verified headless on emulators (upload → page, no stage; back link and browser back; chat opened
  beside it stays on the right; 390 px no horizontal scroll). Build passes.
- D-106: reports tab = table alone (filters + upload in its top row), 10 a page with numbered pages, nothing opens by
  itself, a report opens beside the table with the cell effect. Verified headless on emulators with 23 seeded reports
  (pages 10/10/3, kind filter 8, side by side dark + light, Esc closes, 390 px no horizontal scroll). Build passes.
  Indexes deployed 2026-10-18.
- D-106 follow-up: reports tab lined up with the other views (filters on the backdrop in the filter row's place, frames
  48 px under the HUD, no empty band). Verified headless on emulators (filters 56 px / frame 104 px like Table; beside a
  report; 390 px no horizontal scroll). Then: Matrix and Reports frames as tall as their content, capped at the page
  (verified: matrix 64–365, a short report 104–554, a long one stops at 884 of 900). The matrix's key hints follow the legend on the left (were pushed right). D-107: one column header (TableHead.module.css) in Flow, Table, Matrix, Reports. Build passes. Committed (not pushed).
- D-103: upload on the reports tab is a solid magenta icon square like the board's `+`. Verified headless (dark, hover, light).
- D-102: reports tab redone (user: didn't look like other pages, empty right side, animation behind the text): one
  solid full-width frame, list left, reader right with a scroll-following outline; newest opens on wide screens; phones
  list → report. Verified headless on emulators (dark + light 1440, 1920, 390 with no horizontal scroll) in a worktree of
  HEAD + these files, because another session's in-progress `src/ai/settings.ts` change (models) doesn't typecheck in
  the main folder then.
- D-101: the chat's report refactored like the preview: shared `StageBox` (preview uses it too), section stepper, card rows
  lit both ways with the stage, `open in reports`. Verified headless on emulators (dark + light 1440: card, stage, n/p,
  row click open and closed, Esc; preview still draws with the shared box). Build passes.

## Done (model selection, 2026-10-18)
- D-104: models belong to the key that pays: own key (default + per-workspace overrides, this browser), workspace key
  (owners' picks + allowed list, enforced by the proxy, `checkWorkspaceModel`), a per-chat switch in the chat header,
  deep research as its own task, an "in <workspace>" summary in Settings → assistant → keys. Verified on emulators with
  the functions and a fake OpenAI (19 browser checks + 3 server checks). Rules 237 pass. Firestore + RTDB rules deployed
  and pushed 2026-10-18 (live deploy green). The functions (proxy enforcement, checkWorkspaceModel) wait for Blaze (D-079).

## Done (scroll bars, 2026-10-18)
- D-105: one thin square scroll bar for the whole app (global.css; hover brighter, cyan while dragged; Firefox via the
  standard properties). Verified headless on emulators, dark/light 1440 and 390. Committed and pushed 2026-10-18.

## Done (board editing, 2026-10-18)
- D-108: links coloured by meaning (4 groups) on solid framed chips, hover/selection focus dims the rest, click a link → bar
  (kind, label, reverse, remove), `LINKS` filter; shift+click / alt+drag multi-select, group drag, "N selected" panel (shared
  tags, duplicate, delete); ⌘C/⌘V/⌘D; a `○` link handle on hovered cards; text sizes H1/H2/note + colour via a label bar.
  Rules: `labels.size` (239 pass), deployed 2026-10-18 (optional field; old rules accept labels with it already since they don't
  list fields, so the live client works either way). Build passes. Verified headless on emulators, dark and light. Committed, pushed and rules deployed 2026-10-18 (live deploy green).
- D-108 follow-up: the assistant can edit a link (`edit_link`: kind, label, direction) and add a note (`add_note`);
  notes are their own list in the brief and no longer act as area names. Verified with a fake OpenAI on emulators. Build passes.
- Ideas left from the same talk: formatting in card notes, snap/alignment guides, a right-click menu.

## Done (assistant scope line, 2026-10-18)
- D-109: `working on …` line above the chat's prompt (card / report / whole workspace). Committed.
  The `N cards` case + the brief listing a multi-selection went in with D-108 (d1f8cc3).

## Done (backdrop + grid, 2026-10-18)
- D-110: workspace backdrop 8% (was 14%); the board's `+` grid turns into dots and fades out by camera distance, gone before the
  zoom-out limit. Verified headless on emulators (dark, 1728 × 1117). Committed.

## Done (small UI requests, 2026-10-18)
- Workspace cards: no hover tooltip; `created <date>` is a muted line under the name. Board: a framed fit-all button beside `+`
  (also the `0` key; viewers get it too) glides back to the whole board as the filters show it, like opening (D-060;
  `canvasStore.fitAll`). Settings: no "Settings" title above the menu. Reports table on the shared frame surface like the
  other tables (was solid `--bg`, D-102); the report reader stays solid. Verified headless on emulators (fit button and `0`). Committed.

## Done (link handle + reports entrance, 2026-10-18)
- The `○` link handle (D-108) no longer flickers: the card ignores a pointer-out while the pointer is still on one of its own
  parts, and the handle has a wider invisible hit circle (0.2) carrying its handlers. Verified headless on emulators: a sweep
  across the handle gives one leave and one enter (was a dozen), presses on the handle start a link.
- The reports table builds up cell by cell on entering the tab like the other views (`Appear` gained `elRef` for the open/close rebuild).
  Verified headless (clip-path runs right after the tab switch). Typecheck passes.

## Done (board depth + level of detail, 2026-10-18)
- D-111: near/far follow the camera (no more z-fighting: flicker, link colours over text during fit-all); what's drawn
  depends on on-screen size: cards full / compact (big centred title) / far (stars in the type colour, built up cell by
  cell), competitor feature chips the same (big name / small stars beside the competitor's star), link chips, notes and
  headings left out when too small. Verified headless on emulators: dark 1440 × 900 and 2560 × 1440, light 1440 × 900,
  fit-all glide frames, a competitor's chips at three distances. Committed and pushed 2026-10-18.

## Done (snap to grid, 2026-10-18)
- D-112: drags snap card/label centres to a 0.25 grid (group drags too, alt = free), a switch beside fit-all + `g`, on by
  default and remembered; quarter dots on the grid close up while on. Verified headless on emulators. Committed (6600505), pushed.

## Done (assistant steps + phones, 2026-10-18)
- D-114: steps as a live log with times (`t0`/`t1` stamped in `begin`, chat.ts), `thinking` / `writing the answer` as the last
  line, folded into `▸ N steps · 8.1s` once answered; on phones a `chat · preview|report` switch beside a stage, the chat
  shrinking to its header along the bottom; the phone's chat solid. Verified headless (1440 dark, 390). Build passes.

## Done (go to: search, no notes, 2026-10-18)
- D-116: `go to` lists headings and subheadings only (notes left it, 1–9 follow); `Menu` got an optional `search` field
  (focused on open, Enter picks the first match, `No match`). Cross-workspace paste and a minimap rejected. Verified headless
  on emulators (example workspace): field focused, "road" → ROADMAP with its `5`, Enter picks it and closes the menu, Escape closes. tsc passes.

## Done (2026-10-18): D-118 project title block on the board
- `+` → "project title": one block per board (a `kind: 'title'` label) showing the workspace's name and description, edited
  in place or from its right-click menu (edit name / edit description); star + `PROJECT`, magenta-led rule, corner brackets.
  The counts row was tried and dropped at the user's request. Rules allow `kind: 'title'` (245 tests), deployed.
- Verified in headless Chrome on the emulators: placement clear of the headings, rename (breadcrumb follows), description
  edit (caret at the end, field at full height), right-click menu. `npm run build` passes.

## Done (2026-10-18): D-119 `for` links as lines, `for:` filter hides the other customers
- `for` edges drawn like any link (grey dashed, LINKS `relates · for` hides them); under a `for:` filter only the chosen
  customers' cards stay (`useVisibleItems`, so board, Flow and Table). Verified: `tsc -b` passes; not checked on screen by
  Claude, the user committed after their own look.

## Done (2026-10-18): empty chat without the invitation; a gap above the `/` menu's scope line (D-095 tweak)
- The empty chat's two text lines are gone; with no messages the log hides (`.log:empty`), so the box is only the prompt.
  The `/` list's bottom margin is now `--space-3`, and `ModeMenu` measures it into its height (offsetHeight left it out, so
  the list sat right on `working on …`). Verified in headless Chrome on the emulators (empty box and `/` open).

## Done (2026-10-18): the assistant edits the project and competitor features (D-120, D-122)
- `update_project` (name/description, the project block), new cards kept clear of the block, an empty label name matches
  nothing; workspace-doc undo restores only name/description, merged. `update_competitor_feature`, matrix `their_feature`
  and `not assessed`, `""` empties fields. Verified with a node script (vite-node + jsdom in the scratchpad) on
  parseProposal/toWrites/simulate and `npm run build`; not tried with a real key, in the browser or on the emulator's undo.

## Done (2026-10-18): the assistant writes board text and moves single cards (D-123)
- `add_label`, `edit_label` (replaces `rename_label`), `move_card`; brief shows label size/colour. Verified with the
  scratchpad node script and `npm run build`; not tried with a real key or in the browser.

## Done (2026-10-18): multi-select lines up, nudges, shows the whole selection to others (D-124)
- Panel `line up` (align 6 ways, space ↔ ↕), arrows nudge 0.25 / shift 1 (a run is one undo step), presence `more`.
  RTDB rules deployed. Verified: rules tests 247, `npm run build`, headless Chrome on the emulators (positions after each
  button, nudges, one ⌘Z, the presence node); not tried with two people at once.

## Done (assistant board design + focus view, 2026-10-18)
- **D-125** organising: `arrange_area` layout (columns/rows/grid/line/hub), sections (`within`), `beside` + side, more room,
  areas packed ~1.7:1 (`src/ai/arrange.ts` rewritten). Checked in node on the example board (26 cards, no overlaps).
- **D-126** organising, second step: crossing-reducing column sweeps, areas placed by link length + compactness, one
  existing area tidied in place, `layoutReport` back to the model (may revise once). vite-node + jsdom checks. Neither
  tried with a real model yet.
- **D-127** focus view: `/focus?on=<id>`, the board with one card's chain + its competitors, in place; picker, panel
  `[◎ focus]`, right-click. Checked in headless Chrome on the emulators.

## Done (2026-10-18, pushed together: D-124–D-131, side-panel fields, group drag fix, board speed)
- Not committed: side-panel text fields grow with their text, never scroll (card title, notes, competitor name/description/notes,
  their-feature description, matrix cell notes, workspace description; `src/ui/foundation/autoGrow.ts`, `AutosaveField` `wrap`). Checked in
  headless Chrome.
- Not committed: group drag fix (`groupDrag.ts`: one `setDraggingMany` + one batched `streamMany` write per move instead of one
  per piece; carried pieces snap, not glide; held at the drop until `endMoveMany` lands). Checked in headless Chrome.
- Board speed (committed): links drawn with `BoardLine.tsx` (keeps its geometry and material; drei `<Line>` disposed them
  every render, so three recompiled the line shaders ~200× per few seconds of hover/pan/drag); `NodeCard`/`EdgeLine` memoised,
  stable `onLinkDrop`; link hit bands `visible={false}` (461 → 361 draws a frame). 40 cards + 100 links in headless Chrome:
  hover/pan/drag p95 33 → 16.8 ms, long tasks 160–870 ms → 0. Use `BoardLine`, never drei `<Line>`, on the board.
- Not committed: D-128, customer-tag (`for`) lines are their own LINKS group; it and `relates` hidden by default (build only, not tried in a browser).
- Not committed: D-129 (`arrange_area` layouts `cycle`, `orbit`, `tree`, `quadrant`) and D-131 (areas drawn as section frames,
  section ops) in `src/ai/arrange.ts`, `tools.ts`, prompts, plus small hunks in `context.ts`/`chat.ts`; checked in node with
  pictures and a synthetic workspace, not tried with a real model. D-131 builds on D-130: commit after (or with) it.
- Not committed: D-130 sections (frames that hold what's inside them, kept in focus); checked in headless Chrome; Firestore rules deployed. Files:
  `sections.ts`, `BoardSection.tsx`, `focusField.ts` (new) + Board, BoardView, BoardMenu, LabelBar, groupDrag, guides,
  arrange, clipboard, titleBlock, DetailPanel (one hunk), labels/model/bundle, rules + tests, ai/context, tools, chat.

## Done (D-132 project title resizes and folds, 2026-10-18)
- Right edge drags the title block's width (5–30, `w` on the label, one undo step, kept by export/import).
- Zoomed out past the description's readable size it folds, animated (320 ms, instant with reduced motion): the name
  grows to the biggest size that fits the unfolded block (troika `getTextRenderInfo`, binary search), the block shrinks
  to what's left; narrow blocks shrink the name rather than break a word.
- Assistant placement and layouts use the unfolded size (`titleFullHalf`, `labelRoom`).
- Verified in headless Chrome on the emulators (resize, ⌘Z, fold/unfold screencast, narrow block); `npm run build`.

## Done (D-133 matrix criteria and white space, 2026-10-19)
- Examined the user's BUBBLES workspace; findings and the slice plan in `docs/specs/usefulness.md` (Phase 6 in ROADMAP).
- Slice 1: features list criteria, cells score them (`met|part|no`), cells show blocks, `◇ N open` white space,
  editors in the feature and cell panels, TSV and export/import carry them, the assistant reads them.
- Verified in headless Chrome on the emulators (add, score, remove + ⌘Z); rules tests (6 new); `npm run build`.

## Done (D-134 the assistant writes criteria, 2026-10-19)
- `set_criteria` proposal op (one row per feature: criteria + every competitor's scores), `do: 'criteria'` write with
  stale-score cleanup, preview, mode `/criteria`.
- Verified in headless Chrome on the emulators with a fake OpenAI (propose, preview, apply, trim keeps a kept criterion's
  scores, ⌘Z); `npm run build`. Not tried with a real model.

## Done (D-135 competitor lines off by default, 2026-10-19)
- `competes` LINKS group hidden by default (filters v4), shown on hover/selection; competitor cards `vs N`; link labels
  only in focus. Verified in headless Chrome on the emulators; `npm run build`.

## Done (D-136 not relevant and confidence in the matrix, 2026-10-19)
- Cells: `notRelevant` (`—`, out of readings and counts) and `confidence` (`~` inferred, `?` guess); panel rows, TSV,
  export/import, assistant (`set_matrix_cell`, `set_criteria`). Verified in headless Chrome on the emulators (also with a
  fake OpenAI); rules tests (3 new); `npm run build`.

## Done (D-137 status and evidence, 2026-10-19)
- `validation` on customers/problems/ideas, `evidence` collection; panel status row + evidence list, card meta
  `testing +2 −1` / `!`; cascade, workspace delete, export/import; assistant brief, `add_evidence`, `update_card.validation`,
  /validate and /gaps. Verified in headless Chrome on the emulators (and a fake OpenAI); rules tests (7 new); build.

## Done (D-138 priorities, 2026-10-19)
- Impact on features; confidence from the chain's status; priorities tab (impact × effort, suggested order); `/prioritize`.
  Verified in headless Chrome on the emulators; rules tests; `npm run build`.

## Done (D-140 planes on the board, 2026-10-19)
- Plane switcher, placements, `existing ▾`, panel `planes` row, ⌫ = take off plane, plane text/sections, presence per
  plane, export/import. Verified in headless Chrome on the emulators; rules tests (9 new); `npm run build`.

## Done (D-141 packages, 2026-10-19)
- `package` card type, `package these`, home plane frame, panel (holds, confidence, open its plane), priorities, export/
  import, links. Verified in headless Chrome on the emulators; rules tests (5 new); `npm run build`.

## Done (D-142 the assistant on planes, 2026-10-19)
- Proposals land on their plane; brief lists planes and packages; five plane/package rows; `/organize` may propose planes.
  Verified in headless Chrome on the emulators with a fake OpenAI; `npm run build`. Not tried with a real model.

## Done (D-143 plane filter in the other views, 2026-10-19)
- One remembered plane per workspace; Flow, Table, Matrix, Priorities filter by it. Verified in headless Chrome on the
  emulators; `npm run build`.

## Done (D-144 overview, 2026-10-19)
- Overview tab first, opened from the workspaces list; deterministic reading; next steps prefill the assistant's mode.
  Verified in headless Chrome on the emulators; rules test; `npm run build`.

## Done (D-156–D-159 text, sections, sticky notes, comment threads, 2026-10-20)
- Mockup shown first (a local HTML page: four text looks, four section looks, two sticky looks, threads); the user picked
  A as shown, section look 1 for every section (top or left, colour on line and name), the dark ASCII sticky, and threads
  on anything selectable.
- Built: `richText.ts` + `TextBlock.tsx` (paragraphs as a canvas texture), `BoardLabel.tsx` (headings, paragraphs, sticky
  notes, turns, width grip, editors), `BoardSection.tsx` (name in the edge), `stickyNote.ts`, `data/threads.ts`,
  `Threads.tsx` (pins + panel), footer list, right-click `comment`. Rules for labels' new fields and `threads/messages`.
- Verified headless on fresh emulators (port 5181): screenshots of each; rules tests 326/326 against the running
  emulators; `npm run build`. Old firestore/database emulator processes from 2026-10-18 (no parent) were stopped.

## Done (2026-10-20, D-164: competitor features as names, parts fold, motion)
- Mocks on a local page first (scratchpad, port 5188): squares / spines / strip / names beside the competitor card;
  for parts a row / nested dots / tree / names. The user picked names for both.
- Built: `SideList.tsx` (rows, captions and tray that glide; `featureSpots`, `partSpots`), Board.tsx (open on hover or
  select, closed while dragged; parts tree from `part of`, fold tops, rows as link ends), NodeCard.tsx (`[−] N parts`
  button, folding into a row, no plates), `setFolded` / `setMatch` in data/nodes.ts, right-click `fold parts`, panel
  fields (availability, source, matches our feature). `FeatureChip.tsx` deleted. Rules + tests for `folded`,
  `availability`, `url`; bundle carries them. Fixed: leaving a card through its `›` handle kept its hover.
- Verified headless on emulators (port 5190, example workspace + seeded `part of` links): screenshots of closed, hover,
  open, closing, selected re-click, drag, a 2-level fold mid-frame and done, unfold by a row, the panel. `tsc`; rules
  tests 335/335.

## Done (moved out of state.md 2026-10-22)
- Drops land at once (2026-10-20, committed): a dropped piece is held where let go until its data gets there (`land` in
  canvasStore), no glide; before, the drag's streamed writes came back from the IndexedDB cache one by one and the card replayed them.
- Backdrop cell = 9 device px (D-172): finer field on 2x screens, nothing changes moving between screens. 2026-10-20.

## Done (moved out of state.md 2026-10-22, later)
- Card layout: 0.06 padding, header with status + evidence cells, facts line, tag chips; `›` link handle (D-152), 2026-10-19.

## Done (2026-10-20, moved from state.md 2026-10-22)
- Competitor feature list opens on click only, category names in grey caps over un-indented rows, no tray, drawn over everything (D-173). 2026-10-20.

## Done (2026-10-21, moved from state.md 2026-10-22)
- Focus dock on the bottom edge + plane console inside its bottom-right corner, no `▸` (D-189), committed 2026-10-21.

## Done (2026-10-22): piece names (D-223)
- The name in a plane's, matrix's or table's top edge is held at 11–15 px on screen whatever the zoom, `--fg` caps with
  the kind faint after it; edit mode a cyan-framed field with `>` and a count. Verified headless on emulators (10 % zoom
  computes 11 px, cut `PAZAR…`; 100 % full; edit field types); tsc, build.

## Done (2026-10-20, moved from state.md 2026-10-22): board speed
- Board speed with many competitors (committed): hidden feature rows / folded-part rows are no longer mounted
  (they mount to open and unmount after closing), lists memoised, row decorations skip raycasts. Hover stalls 918 → 102 ms.

## Done (2026-10-22): documents (D-232)
- `documents/` (summary + content/body) for .md, images, PDFs and old reports (moved over once by each author's browser);
  the documents list piece (table or shelf, from its console), a document on its own (a window, by zoom full/title/bars,
  scroll + outline in focus), a document opened beside the list in its focus, the share question before a private one
  goes on the canvas, a row's grip to drag one out, .md dropped on the canvas. Verified: rules 419 pass; headless on the
  emulators (upload, both views, drag out + ask + place, reader, a seeded report moved and read, focus scroll + outline);
  build.

## Done (2026-10-19, moved from state.md 2026-10-22): grid marks
- Grid `+` stays a thin `+` zoomed out, thinning to every 4th instead of turning to dots (D-151), 2026-10-19.

## Done (2026-10-22): packages on planes (D-239)
- `package these` from a selection; unfolded a blue frame with a band (drags its members, opens its panel), folded a card
  holding them as rows; panel with rating, holds, confidence. Verified headless (make, drag, fold, drag folded, unfold,
  panel, undo).
- (Moved from state.md) Card hover/selection as corner marks, dragged card shrinks to 0.8 with its corners on where it
  lands, 5 px drag threshold (D-150), 2026-10-19.
- (Moved from state.md) Piece names readable at any zoom, edit as a cyan field with `>` and a count (D-223), 2026-10-22, committed.

## Done (2026-10-22, moved from state.md 2026-10-26): finder (D-236)
- Finder (D-236): ⌘F / compass, one finder in the middle with a real preview; replaces the find bar and go to's menu. 2026-10-22, committed.

## Done (2026-10-22, moved from state.md 2026-10-27): heads open panels (D-247)
- A card's head in a matrix or table opens its right panel on one click; a cell keeps it on its one card (D-247), 2026-10-22, committed.

## Done (moved from state.md 2026-10-27): matrix, packages, menus
- Matrix as a generic canvas piece (D-204): templates, card/typed axes, scale/number/text cells, setup in focus. 2026-10-21, committed, Firestore rules deployed; not pushed. A resizable window on the canvas, no marks (D-208), its own focus (D-206), 2026-10-22. Cards-crossed look, wizard + tabbed setup, totals options (D-212), 2026-10-22, committed, Firestore rules deployed. Fit, sticky heads, centring (D-214); long names, setup pills (D-216); pan from cells, heads nearer the left (D-217).
- Packages on planes (D-239–D-245): from a selection or `+` (pick), parts come along; a frame + band unfolded, a card folded. 2026-10-22, committed.
- Menus as a prompt (D-222): `+`, go to, start over from, right-click and every Select; `>` line, letters; one click outside closes. 2026-10-22, committed.
- Competitor regions (D-145): where a competitor operates, REGION filter (bar + matrix footer), assistant fields; committed 2026-10-19.
- LINKS filter: one group per kind (D-146), each with its own colour, solid lines (D-147), 2026-10-19.

## Done (moved from state.md 2026-10-27): sticky notes
- Sticky notes look like sticky notes (D-257): paper in their colour, dark ink, a glue band, no tilt; 6 × 5 steps, growing down, foldable (D-259). 2026-10-27; rules deployed.

## Done (moved from state.md 2026-10-27, the cleanup after the merge to main)
state.md as it stood before the cleanup, verbatim from "Live vs not yet" to "Known issues". Everything in it was committed,
merged to main and pushed by 2026-10-27; the 1.0 items (board ideas, the assistant tries, the board's filter bar) went with D-248.

### Live vs not yet
- Live at https://atahankilc.github.io/north-star/; every push to `main` redeploys. Firestore + RTDB rules and indexes deployed
  (latest: Firestore rules 2026-10-20 for D-155–D-159; RTDB 2026-10-18 for D-124's `more`; rules 253 tests incl. sections and text setting (D-130); reports readable while not saved yet, so a save shows at once; research written twice keeps only the newest).
- Waiting for Blaze: Cloud Functions (workspace key D-079, model enforcement D-104, cleanup trigger), Storage (documents'
  files, D-232; `storage.rules` allow nothing yet).
- **All rules deployed 2026-10-26 (D-248–D-251)**, the user's call: live 1.0 can't write its old shapes. Until Blaze,
  deploy without Storage: `npx firebase deploy --only firestore:rules,firestore:indexes,database --project north-star-db`.
- Tried with a real key: chat, proposals, [web], agent loop, deep research, reports. Only with a fake OpenAI: `/analyze` (D-099),
  `edit_link` / `add_note` (D-108). Not tried in the app at all: `update_project` (D-120), D-122's edits, D-123's text and moves, D-125/D-126/D-129's layouts, D-131's frames.

### In progress
- 2026-10-19 fix, pushed: deleting a workspace with ~10+ reports was refused (a batch's rules may read ≤ 20 docs;
  each report body's delete reads its summary twice), so `deleteWorkspace` now takes reports 6 to a batch; rules test
  added. Reports "out of order": the code sorts right; two live workspaces hold reports written with made-up `createdAt`
  (2026-10-19 12:00:00.0xx), so reports made that morning sat below them. Flaky uploads: not reproduced.
- Phase 6 (docs/specs/usefulness.md), from examining the user's BUBBLES workspace: slice 1, matrix criteria (D-133), built,
  committed, rules deployed 2026-10-19. Slice 2, the assistant writes criteria (D-134), committed;
  try `/criteria` on BUBBLES with a real key. Slice 3, competitor lines off by default (D-135), committed.
  Slice 4, not relevant + confidence (D-136), committed, rules deployed 2026-10-19.
  Slice 5, status + evidence (D-137), committed, rules deployed 2026-10-19.
  Slice 6, priorities (D-138), committed, rules deployed 2026-10-19. Planes and packages (D-139, docs/specs/planes.md): step 1, planes (D-140), committed, rules deployed 2026-10-19.
  Step 2, packages (D-141), committed, rules deployed 2026-10-19. Step 3, the assistant on planes (D-142), committed
  (no rules change). Step 4, plane filter in other views (D-143), committed. Planes spec done. Slice 8,
  overview (D-144), committed, rules deployed, pushed 2026-10-19. Phase 6 plan done.
- Board grid (D-148, D-149) and zoomed-out titles (D-153), 2026-10-19.
- Links: smaller chips, a new link opens ready to label, panel rows with label/reverse and the new one marked (D-154);
  bend points the user puts on a selected link (D-155; app-routed elbows tried and dropped). 2026-10-19, committed.
- Text and notes (2026-10-20, committed, not pushed; main is ahead of origin): headings with a small line + fading rule,
  paragraphs, quarter turns (D-156); section names in the frame's edge, top or left (D-157); sticky notes (D-158);
  comment threads on anything selectable or a spot, viewers too (D-159). Fixes after trying them (D-160). Not tried by the user yet; the assistant
  doesn't write paragraphs' width, turns, small lines or sticky notes.
- Competitor features as names beside the card (full list on hover/select), availability + source + "matches ours",
  parts folding into the parent as names, all gliding 280 ms (D-164). 2026-10-20, committed, not pushed;
  rules deployed. Assistant doesn't write availability/source yet.
- People here as overlapping squares + `+N` list; live cursors smoothed on the receiving side (D-169); following opens what they open (D-170). 2026-10-20.
- Go to back for every space (D-196): compass in the side nav under fit, no keys (D-201), planes' places folded (D-200); canvas (planes' insides too) and focused plane. 2026-10-21, not committed.
- Threads panel as list + thread halves, nothing on the canvas, cell-by-cell build/break for the tab and each half, go there an icon in the header (D-199). 2026-10-21, committed.
- Plane back to the old board's power, step by step (asked 2026-10-21): step 1, card motion (D-203); step 2, card inside
  (D-205, shown only, nothing sets it yet). Step 3, links (D-207); step 4, the right
  panel's look (D-219), filled for every card type (D-221).
  Step 5, inside cards (D-225, D-226); step 6, multi-select (D-227, D-229, D-230); step 7, guides (D-231); step 8, filters (D-233, D-235). Next: right-click. Fixed 2026-10-21:
  reloading in focus was black (the fit ran before the screen was measured: zoom 0.1 at 0, 0); it now waits, then sits at once.
- Kanban (D-251): a canvas piece of tasks in columns (assignee, due, card, checklist), drag, panel. 2026-10-26, committed, rules deployed. Look: the ledger (D-252). Grown in docs/specs/kanban.md's 8 sessions (D-252–D-262, done 2026-10-27, rules deployed); the timeline is a piece (D-262). Priorities plan done: cards on a kanban (D-268), rows and named boxes (D-269), the template, suggested order and one confidence rule (D-271), 2026-10-27, rules deployed.
- Criteria back on the matrix (D-249): an axis unfolds features into what they're judged on, scored in its cells, `◇ open`; panel `must do` → `judged on`. 2026-10-26, committed. Priorities as a kanban holding cards (D-253): done (D-268, D-269, D-271).
- Enter makes / Escape cancels what's just made, cards and text; add + name one undo step; Tab next card; wizards' Enter (D-250). 2026-10-26, not committed.
- **One look and behaviour across the canvas (D-263–D-267), agreed 2026-10-27: docs/specs/consistency.md, six sessions.
  All six sessions done 2026-10-27 (D-270, D-272–D-276), and ink + one family of lines (D-277). Merged to main
  (fast-forward, 141 commits) and pushed 2026-10-27; GitHub Pages deployed; rules tests 413/0.**
- Lenses: table (D-209), sticking (D-210), beside the plane in focus (D-211), table pages (D-213), links shown and made from a dropdown (D-215), 2026-10-22, rules deployed. Follows adds, column widths (D-224). Open on the canvas (D-228), committed, rules deployed 2026-10-22. Canvas speed: pieces' contents memoised (pan no longer draws them again; keep their props stable), matrix cells memoised with hover in its own store; in focus a matrix's cells and heads and a table's rows are made only when they change, not per frame; only what's on screen is drawn (`visible.ts`), and a matrix too small to read is squares on one canvas (`CellDots`).
- Documents (D-232, docs/specs/documents.md): .md/images/PDFs/old reports (moved once) in `documents/`, private until shared;
  a list piece (table or shelf) and one on its own (asks first), both unframe (D-234). .md only until Blaze; next: files, writing.
- Redesign started (2026-10-20): no pages, one canvas per workspace, the board at `/board` (D-174); the HUD moves to a
  left side nav piece by piece, you + settings bottom left first (D-175); planes (D-180, first called boards) placed on the canvas from the side
  nav's `+` (D-176, `pieces`), renamed/moved/resized in edit mode from their console (D-179, D-180); terminal look with corner marks (D-181);
  delete asks with hazard tape, 25 px snapping (D-182, D-183); `focus` spreads a plane over the screen like ink (D-184, D-185).
  Cards on planes (D-187); text anywhere, canvas or plane (D-188, D-190); cursors, total follow, selection marks (D-191);
  comment threads (D-192); text's old look back: section names, kickers, turns, the title's sizes and fold (D-194;
  what else was lost is in D-194's *Not yet*). The old code was archived (D-177), then deleted (D-248); features come back as pieces. Not pushed; RTDB + Firestore rules deployed 2026-10-20. Next: the board's cards
  inside its piece (each board its own items: maybe a plane per board, D-139), then tables etc.; pieces in the export.

### Next steps
- **Agreed order (2026-10-22):** export/import complete, done (D-246, bundle v2; Settings → export, workspaces → import);
  the v1 step was dropped for D-248 (1.0 gone, old reports still moved); merged to main and pushed 2026-10-27 (rules
  already deployed 2026-10-26, unchanged since).
0. **Board ideas after D-108 (suggested to the user, not started; ask which first):**
   - Try `edit_link` / `add_note` with a real key.
   - Link chips already hide when too small (D-111); left: draw them at a constant screen size.
   - Lines crossing cards or other links' chips: nudge chips apart (parallel links between a pair are done, D-113).
   - Formatting in card notes (the chat's light Markdown, D-089).
   - `add_note` notes can overlap a link chip: offset or left-align them.
1. Finish the workspace key (D-079) once Blaze goes through: user runs
   `npx firebase functions:secrets:set AI_KEY_SECRET --project north-star-db`, then `npm run deploy:functions`, set
   `WORKSPACE_KEYS_LIVE = true`, push, try with a real key as owner + member (also the workspace-delete cleanup).

### Blockers
- Blaze: the user's payments profile was refused once (OR_BAOOC_15, likely profile country vs German card); retrying.

### Known issues
- Rules tests: "owner/member reads workspace-key usage" fail (also on the committed rules, seen 2026-10-19).
- At 390 px the board's filter bar overlaps the top of the side panel.
- Emulators only: after a Storage URL fetch, a tab's next Firestore write can queue ~55 s in Chrome (HTTP/1.1 connection limit).
- Dev only: drei `<Html>` logs "synchronously unmount a root" when the board unmounts with one shown. Harmless.
- The bundle is about 1.6 MB (three + drei + firebase). Code-split views later.

## Done (2026-10-27): memory bank and docs cleanup
- state.md cut to a snapshot (stale "not committed" items, 1.0 notes and dev hooks out); decisions.md regrouped by the
  canvas's topics, similar lines merged (consistency sessions, comments, cursors, focus, finder, priorities), contradictions
  fixed (cursor rate, plane minimum, panel on click, LINKS filter); 1.0's rules moved to `decisions-1.0.md` (not
  auto-loaded; `check-memory.mjs` reads both). Docs checked against the code and decisions: ROADMAP rewritten, PRODUCT's
  views and entities, ARCHITECTURE's data model, rendering, presence, AI (1.0, shortened) and repo layout, DESIGN's marks,
  pieces, HUD, comments, grid, menus and motion; 1.0 specs marked. Unused `@react-three/drei` and `troika-three-text`
  removed; the HUD's unused view tabs (`views` prop, CSS) removed.

## Done (2026-10-27): zoom lag (D-278)
- Zooming the canvas crawled (user report: "zoom in/out yapamayacak derecede"). Measured in the user's busiest
  workspace (15 pieces, 7.5k nodes, 2560 px at 2×): 131 ms a wheel step. Three causes, all from D-272 on: (1) the
  Marks' L's transitioned top/left/width/height, all `× --zs`, so each step started ~4000 transitions; (2) kanbans,
  tables, matrices, timelines and lists read the camera's zoom in React for `--zs`, so each step drew them again with
  every task, row and cell; (3) each step wrote `--z`/`--zs` on every piece and text, restyling all 7.5k nodes (~60 ms).
  Fixes: L's move by unscaled `@property --mo/--ml`; spaces' `--zs` from the piece's `--z` in CSS (`zsIn`); CanvasView's
  `useShownZoom` (the camera's zoom 120 ms after it stops, at once on a pointerdown via flushSync) for everything at
  screen size; the timeline memoised like the other pieces' contents. After: 10 ms a step, frames 7 ms (120 Hz).
- Verified: CPU profile and trace on the emulators with a copy of that workspace (deleted after); in the user's Chrome
  on their dev server; names and L's back to screen size (16.5 / 18 px) once settled; a text dragged 20 ms after a
  zoom lands exactly (200, 100 px); L's rest/hover/press/spring/leave unchanged. Build.

## Done (2026-10-27): pans redraw nothing (D-279), and a performance survey
- Asked for: find D-278-like bottlenecks elsewhere, measured before and after, nothing visible changed. Emulators,
  headless Chrome 2560 × 1300 at 2×, a seeded workspace (3 planes × 25 cards + links + text, matrix, table and kanban
  unframed, timeline, documents list with 6 documents, ~6k nodes), dev for render counts (a devtools hook counting
  fibers that rendered), a production build (`vite build` + `vite preview`) for times.
- Fixed (D-279): a focused plane's pan restyled and redrew everything in it (style 152 → 10 ms, script 83 → 44 ms per
  60 steps; 5.2 → 1.7 ms a step); kanban pan script 115 → 42, timeline 90 → 49; the canvas pan no longer draws
  CanvasView and the pieces (script 77 → 45; the frame there is mostly Layerize, ~1.8 ms, and the backdrop).
- Measured, not changed:
  - Zoom in a focus: one `--zs` write costs 18.7 ms of style in a focused table, 10.6 in a matrix, 1.3 in a kanban
    (Marks: 450 / 1800 L's in the table). Fix = D-278's settle in focus; visible, asked.
  - One Firestore write (a card's title, from another tab) draws ~1,100 components: every plane's cards, the table's
    rows, the matrix heads, every task; 12–15 ms script, 20–32 ms main thread on the watching page (prod).
  - Load: one 2.66 MB chunk (778 KB gzip): firebase 230 KB, three 187 + r3f 59, workspace views 173, react 79, motion
    45 (gzip). Landing ready 185 ms unthrottled, ~1.2 s at 10 Mbps + 4× CPU (JS download ~0.75 s, script ~0.35 s).
  - Backdrop idle in a workspace: ~30 ms/s main thread, ~10 ms/s script, ~30 ms/s GPU process (headless); off: ~1.
  - Memory: 13 focus in/out cycles with zooms: heap 22.8 → 24.3 MB, flat (+0.3) over the last five; nodes and
    listeners flat. No leak found.
- Verified: pixel-identical screenshots before/after (canvas, focused plane, kanban, timeline; light theme; reduced
  motion); card drag after a zoom, alt box select (2 selected), pan, task drag to another column, a task's click opens
  its panel; canvas zoom settle 16.5 / 18 px; a text dragged 20 ms after a zoom moves 200.4, 100.2 px. Build.
- Then, asked and approved (D-280): zoom in a focus settles like the canvas's. Prod, 60 wheel steps: table main thread
  1924 → 461 ms (style 971 → 48, no dropped frames), matrix 1089 → 217, plane 312 → 123, kanban 304 → 123. L's 12 →
  17.2 px while zooming, 11.98 settled, at once on a press; settled screenshots identical; interactions as above.

## Done (2026-10-28): one card on many planes (D-281–D-286)
- Asked for: cards from other planes added to a plane, all kinds of card, by search as well as new ones; the gaps and
  edge cases found first. Planned with the user (D-281, docs/specs/shared-cards.md): the same card, not a copy; Delete
  takes it off this plane when it's elsewhere too; parts and members come along; `⧉ N`, `use that one`, folding per plane,
  a PLANES section.
- Built in five sessions, each verified in headless Chrome on the emulators and committed:
  - D-282 data and rules: `places/{planeId}_{cardId}`, `src/data/places.ts`, deletes and a plane's delete keeping shared
    cards, export/import; rules tests 429/0; 26 checks through the app's modules. Rules deployed 2026-10-28.
  - D-283 planes draw and move placed cards; Delete / `take off this plane` / `delete everywhere` (hazard confirm); a pan
    redraws no card (180 components over 60 steps on a plane with placed cards and on one without). 22 checks.
  - D-284 `existing card…` in the `+` and the right-click: the list where the menu was, ↵ / ⇧↵ / ⌥↵. 20 checks.
  - D-285 `⧉ N`, the panel's PLANES (go there, ×, `+ place on`), `use that one` while naming. 23 checks.
  - D-286 matrix, table, kanban, tasks, finder, comments, the panel's lists via `card.planes` / `isOnPlane`. 12 checks.
- Testing note: from a workspace tab the emulators can take tens of seconds to receive a write (state.md's known
  issue); the checks wait for each write, and a ⌘Z pressed before a write lands undoes it as soon as it does.

## Done (2026-10-29): a write draws what it changed; the workspace's code split (D-287)
- Asked for: D-279's *Not yet* (one write drew every piece; the one-chunk bundle). Measured first, each layer after.
- How it was measured: emulators, a workspace of 3 planes × 25 cards + links + 4 headings each, a matrix (features ×
  competitors), a table (every card), a kanban (12 tasks), a timeline; one write from outside the tab (the emulator's REST
  API as owner) — an idea renamed, a feature renamed, a heading retyped on plane 3 — on the canvas and in plane 1's focus.
  Dev: components rendered per commit, counted as React DevTools does (`__REACT_DEVTOOLS_GLOBAL_HOOK__`, skipping
  bailed-out subtrees). Production (`vite build` with `VITE_USE_EMULATORS=true`, `vite preview`): CDP ScriptDuration
  between the write and the new text in the page, backdrop off (`north-star.background` = off), three runs.
- Steps and counts (canvas, idea renamed): 918; stable docs/cards/lists alone 918 (every card read `useWs()`); selective
  `useWs` 842; `useWsNow` in the card 742; matrix/table rows kept 622; `CardBox` memo 551; table rows memo 210; heads
  memo 210 (feature: 330 → 215); kanban tasks memo 186. Final (after the table's two-part rows): 194 / 208 / 95, focus
  243 / 257 / 109.
- Code split: main 2.22 MB + workspace 467 KB; a deploy simulated with two builds (the chunk renamed) on a small server.
- A crash found on the way: the landing in the split build (`SCALES` read before defined: matrix ↔ pieces ↔ table
  cycle); fixed by `src/data/scales.ts`.

## Done (2026-10-29): frames and library chunks (D-288)
- D-287's leftovers: `PieceBox` memoised (its console count read every card: every frame drew on any card change);
  three.js, Firebase and React in content-named chunks of their own, so a deploy keeps them cached. Heading retyped
  elsewhere 95 → 51 components, a card renamed 186 → 145. Screenshots identical to the build before D-287; split and
  behaviour checks pass. Measured on a fresh workspace: the old one's live updates had stopped on the 8080 emulator.

## Done (2026-10-29): small details, unframed and focus surfaces (D-289)
- Unframed pieces on the page's black (feathered), held things on `--piece-card`; their boxes exactly their contents
  (a kanban read its window's size; `sizes.ts` holds the measured stores); the timeline unframes (rules: `open` on
  timelines) and lost `shows ▾` (the linked kanban, else every kanban); a plane, kanban or timeline in focus and a pane
  beside it on black; dock dropdowns plain text (`Menu` `plain`). Headless dark/light checks, rules tests 430/0, the
  production build loads. Rules change **not deployed**.

## Done (2026-10-29): one card on many planes, the leftovers (D-290)
- ⇧⌘V and the right-click's `the same card here` bring the cards copied as the same cards (laid out as where copied);
  a card's thread in the threads list says where the card is (`+N`) and goes there. Checked in a worktree holding only
  these changes, since another session (north-star-69, D-289) was editing CanvasView and others at the same time;
  committed with only this session's hunks staged.

## Done (2026-10-29): plane details (D-291)
- The cards-to-bring list scrolls (the right-click menu closed on any wheel). `existing card…` is last under a rule.
  Card faces are a dark tone of their type. A paragraph's landing L's are on the grid. A section or open package shrinks
  as one while dragged. Checked headless on the emulators with mid-drag screenshots, dark and light.

## Done (2026-10-29): link bend points dropped (D-292)
- At the user's word: `bends` gone from the Edge type, reversing, rules and import; docs and the plan say links are
  straight. Rules tests 427/0. Committed after D-291's memory-bank entry (another session's) so the log has no gap.

## Done (2026-10-29): hidden while zooming (D-293)
- Each world sets `data-zooming` while its zoom isn't the shown one; `[data-zooming] [data-screen-sized]` is hidden in
  `global.css` (marks, handles, consoles, comment chips, text's and links' bars, a matrix cell's bar, bond lines,
  guides; piece names stay). Checked in headless Chrome on the emulators (canvas and focus: hidden 40 ms into a wheel,
  back 400 ms later); build clean. Not committed.

## Done (2026-10-29): card faces on kanbans and tables, headings on the grid (D-294)
- Kanban card sheets and a table's card names are tinted like plane cards (tasks aren't). Headings' L's are on their
  edges, and where one lands is rounded up to the grid. Checked headless on the emulators.

## Done (2026-10-29): readable text on tinted cards (D-295)
- Greys, type labels and the clash `!` lean to the ink inside tinted cards and kanban card sheets; a competitor's
  feature rows stand apart. Measured with a contrast script in headless Chrome, dark and light: everything ≥ 4.5 but
  an empty card's placeholder.

## Done (2026-10-29): competitor-feature links dropped (D-296)
- At the user's word: links to a competitor's features and dropping a link on a small card won't be built; a
  competitor's features meet ours through the match. Plan, Rejected, PRODUCT.md and ROADMAP.md updated; no code.
  The table's small leftovers (last page's height, arrows across pages, a viewer's `+` column, the faint name) dropped too.

## Done (2026-10-29): focus in/out together (D-297)
- The view glides to its fit as the ink starts (not after); `.focused`'s `--bg` eases graphite ↔ black with the ink.
  Sampled per frame headless on the emulators. D-293's hide made lighter (Marks marked only when drawn). Not committed.

## Done (2026-10-29): a plane carries its kanban's timeline; go there stays on the timeline (D-298)
- `stuckChain` (CanvasView) for what a plane carries; `goToTask` stays on a timeline's focus that draws the task
  (`showOnTimeline`, the finder closed). Checked in a worktree (other sessions had uncommitted changes in CanvasView);
  committed with only this session's hunks.

## Done (2026-10-29): canvases themselves (D-305, D-302's session 1)
- `canvases/` + `canvasId` on pieces and canvas text, rules + tests (446/0), `?canvas=`, the breadcrumb's prompt (new,
  rename, move, delete with the hazard confirm and undo), break and build between canvases with a camera each, the
  finder's three scopes and going across canvases, presence's `canvas`. Verified in headless Chrome on the emulators
  (two scripts: switching + finder; new/rename/delete/undo); details in D-305.

## Done (2026-10-29): the timeline as a strip (D-304)
- Tasks' `start` (rules + 2 tests, the panel's `when`), the strip in Timeline.tsx (yours per tab, scales, pinch, overview,
  edges, drawn `+`, lanes in px, late hatched), filling focus / panes / its window at its own size, go to via
  `stripReveal.ts`. Verified in headless Chrome on the emulators with a seeded workspace (two decks, 14 tasks): wheel,
  pinch, scales, edge resize, move, draw, tray drop, beside a deck, the canvas picture; details in D-304.

## Done (2026-10-29): pieces move to another canvas (D-306, D-302's session 2)
- `move to canvas…` on a piece's right-click and `[move to…]` in its edit console (and the canvas's text): the other
  canvases or a new one; what's stuck comes along, a section takes what it holds; cell-by-cell leaving, a toast with
  `[go there]`, one undo step. Verified in headless Chrome on the emulators (details in D-306).

## Done (2026-10-29): one piece on several canvases (D-307, D-302's session 3)
- `pieceSpots/` + rules (457/0), `piecesOn`, `⧉ 2` in the name and the console's where-list, `also on canvas…`, Delete
  takes a shared piece off this canvas, `delete everywhere` through the confirm. Verified in headless Chrome (D-307).

## Done (2026-10-29): canvases all round (D-309, D-302's session 4)
- Plane names with their canvas in pickers and PLANES, threads going across canvases and `on this canvas`, following
  onto someone's canvas, ⌥1–⌥9, canvases and spots in export/import. Verified in headless Chrome (D-309).

## Done (2026-10-29): canvases checked again (D-311)
- An independent read of D-305–D-309 found 4 bugs and a few small ones (a shared piece's focus on `main`, a section
  with a spot inside, deleting `main`, a workspace delete's leftovers; new pieces over spots…): fixed, checked in
  headless Chrome (D-311).

## Done (2026-10-29): a shared piece's delete asks which (D-313)
- Delete on a piece on several canvases: the hazard confirm with `[only from here]` (focused) and `[delete
  everywhere]`. Verified in headless Chrome (D-313).

## Done (2026-10-29): the audit's P1–P3 (docs/audit-2026-10-29.md; D-317–D-323)
- Decisions K1–K6 + the invitee read written as D-317–D-323 (27a2881). P1 bugs (2bf01db, f494abe): task marks kept the
  threads read, a deleted newest message hands the preview back, long threads deleted to the end, the timeline keeps
  a task's person, one `focusOff()` for a plane's focus, `Choice` `clearable`, small ones. P2 (2bf01db, 7848a70):
  thread preview bound to its writer, `invites/{wid}_{email}` (the invitee never reads the workspace), members-only
  presence with Google photos, workspace names checked, viewers never use the workspace key, cleanup takes documents.
  P3 (0aeb28c, a5797d5, 581b5b9): CI runs test/check:lessons/lint/functions build, ESLint (react-hooks, warnings),
  fonts and indexes dropped, Functions/Storage lazy, dead exports, stale words, `usePalette()`.
- Verified: tsc, vitest 413, rules 515/0 on private emulators (copies of firebase.json and the tests on ports +10000,
  in the session's scratchpad; the new tests fail on the old rules), the committed HEAD in a worktree (tsc, tests,
  check:lessons, lint, functions build, vite build). Headless Chrome on a dev server at 5181 on those emulators:
  Settings choices, the timeline drop (old code lost the name), the invite flow with an old invite backfilled, the
  backdrop in dark, light and light + reduced motion.
- Not done: `keys().hasOnly` (reading the live fields was refused; without them old docs and undo could be locked),
  author fields (`givenBy` bound to its writer would refuse undoing someone else's assignment), `kindOfType`
  (documents.ts open in the onboarding run). Not reproduced headless: the link left selected (only reachable while
  following plane → plane) and InlineEdit's save after Escape (the old code didn't save in Settings either).

## Done (2026-10-29 → 31): onboarding built (D-315, D-316; docs/specs/onboarding-run.md has every step)
- O0–O16 in an overnight-and-day run (a lead with builder + reviewer subagents, every step reviewed before commit):
  the demo realm (demo.html, its own Vite build, a scene director on its own clock, 86 scenes from the real components
  on the made-up "Pazar" workspace), the seen-state per person (Firestore `users/{uid}/private/onboarding`, **rules
  written and tested, not deployed**), 66 lessons as data with `check:lessons`, events from the stores and history
  (agent writes and agent-driven moves never teach), the queue, the coach (welcome + variants, lessons placed beside
  what they teach, the `+` kind guide, `?` with every lesson and key, nudges, what's new after a release, teaching empty
  states), mounted with `data-learn` anchors; the user picked look `a` for every frame (D-316).
- Verified: tsc, vitest 832, check:lessons (pending 0), lint 0 errors, both builds; scripts/check-scenes.mjs (every
  scene, in a frame too); end-to-end flows per audience in docs/specs/onboarding-shots/flows/ (new, invited, viewer,
  back after a release, tips off, nudges, join, `?` replay); perf: the coach costs no frames while panning or zooming.
  The shots gallery (docs/specs/onboarding-shots/index.html) is regenerated by those flows; its PNGs stay out of git.
- Not yet: the agent's lessons (after its redesign); deploy the onboarding rules; Ideas in onboarding-run.md.

## Done (2026-10-31): the component gallery's G1 (D-324, docs/specs/gallery.md)
- `gallery.html` (dev server only; the demo flag, storage in memory), `src/gallery/` (Gallery shell: the app's MenuPanel
  as the list, Choice rows for state/theme/motion/on/zoom, the address; Mount: outside stores reset after the commit,
  a store over `tiny`, MemoryRouter, a boundary, `setup`/`hover`), `src/demo/realm.ts` (the reset moved out of
  boot.tsx, plus the toast's notice). 19 example files beside src/ui's components, Curtain exempt.
  `scripts/check-gallery.mjs` (`npm run check:gallery`, in deploy.yml).
- Verified: tsc, vitest 832, lint clean on the new files, `npm run build` (no gallery in dist/), the check failing on a
  made-up component without an example and on an app import of the gallery; headless shots of all 74 states × dark/light
  with no errors (a setState-in-render from resetting stores while drawing, fixed); demo.html still ready.

## Done (2026-10-31): the component gallery's G2 (D-324, docs/specs/gallery.md)
- `src/gallery/canvas.tsx` (`onCanvas`, `docTexts`), 11 examples beside the piece components (canvas, plane, links,
  text, matrix, table, deck, cards deck, timeline, documents, document), `[grid]` (each state an `&alone` frame),
  gallery.html's clock for the fixtures (real time from Pazar's day), the check over src/views/workspace (33 PENDING).
- Verified: tsc, vitest 832, lint clean, both builds (no gallery in dist/), check:gallery; headless shots of every
  canvas state (49, dark) and some in light, no errors; found and fixed: the fixtures' clock missing (blank page), a
  timeline alone has no tasks (D-314), so its states carry its deck.

## Done (2026-10-31): the gallery's G3 and its map (D-324, D-326)
- G3: every component in src/views/workspace and src/onboarding has an example (four parallel forks: panels, docks and
  wizards, screens, onboarding), helpers panels.tsx, docks.tsx, screens.tsx, onboarding.tsx; PENDING emptied,
  src/onboarding covered; the shell without z-index (portals read whole), its list `role="list"` (lessons no longer
  hide behind it). The map (D-326): `place`/`also`, MAP, the Tokens page; Coach under screens.
- Verified: tsc, vitest 832, lint, both builds, check:gallery (73 examples), check:lessons; all 299 states shot with a
  fresh load each, no errors; the wizard and lesson fixes and the map looked at.
- The foundation audit (docs/foundation-audit-2026-10-31.md) found the duplication D-326 plans to remove.

## Done (2026-10-31): motion foundations (D-326)
- src/ui/foundation/motionTokens.ts and motion.ts, cardTone.ts, `--dur-glide`/`--dur-exit`/`--type-*`; glide, the 420s, Timeline's
  tweens, the morph, FocusedPlane, DecodeText, exits, console cells, CELLS_SHUT, the root in reduced motion, the
  card colour maps moved onto them (decisions-log D-326 *Built*).
- Verified: tsc, vitest (837; the one failure is evalGraders › judge, from 71472c8, not this), check:gallery,
  check:tokens 0, check:lessons; tests/unit/motion.test.ts; six demo scenes sampled (the camera travels through
  in-between values); eight scenes frame by frame against the code before, each served from its own checkout:
  identical (max 9/255 noise) but for the exits now 192 ms; card colours in the gallery, dark and light.

## Done (2026-10-31): the rest of motion (D-326)
- One Spinner (bb1e105), the small entrances as `enter`/`rise` (980b85c), Marks' settle at DUR.quick (162feeb), one
  cell-path builder and the focus's ink and hold on tween() (this commit).
- Verified: tsc, vitest 858, check:tokens 0, check:gallery 74, check:lessons; demo scenes frame by frame, old and new
  each served from its own checkout, and old against itself to tell noise: the entrances matched once their settings
  stopped being inherited (the side view's 200 ms reached the dock inside it: found by this comparison); the ink,
  framing, console and canvas scenes match but for noise seen old against old too.

## Done (2026-10-31): the gallery's tree and the kit's Button (D-326)
- 99d6d50: `[tree]` (src/gallery/uses.ts, UsesTree.tsx), USES / USED IN in the bar. This commit: src/ui/primitives/Button.tsx and
  Button.module.css, AsciiButton / PanelAction / DockAction on it, its gallery example.
- Verified: tsc, vitest 859, check:tokens 0, check:gallery 75, check:lessons; the tree opened in headless Chrome
  (Spinner → Agent, Curtain, Loading → People settings → Workspace screen); AsciiButton, SidePanel, Settings,
  FocusDock, card and task panels shot old and new in dark and light: the first run caught the dock 2 px narrower
  (`dense` applying a padding that had never applied), fixed by keeping the look; the rest matches but for the
  real-time canvas's noise, the same old against old.

## Done (2026-11-01): the kit's primitives (D-326)
- src/ui: Label, Rule, Empty, Field, PromptField, Checkbox, Tabs, Chip, CountBadge with their examples; Frame's
  `fieldLabel` composes Label, PanelSection draws Rule.
- Verified: tsc, vitest 876, check:tokens 0, check:gallery 84, check:lessons, lint (no errors); each fork shot its
  states in dark and light; SidePanel, Settings and the card panels old against new (worktrees): identical once the
  rules' margin was put back, the rest of the differences the real-time canvas's noise seen old against old.

## Done (2026-11-01): the panels on the kit (D-326)
- CardPanel, CardPanelKinds, TaskPanel, Threads, ThreadInbox, DocContent, PeopleSettings onto Button, Label, Rule,
  Field, PromptField, Checkbox, Chip, Empty (two forks; a session restart cut their reports, the check was redone).
- Verified: tsc, vitest, check:tokens 0, check:gallery; 108 gallery states (card panel, its parts, card tasks, task
  panel, threads, threads panel, document text, people settings, tasks button, CountBadge, plane) old against new,
  old and new each served from a checkout of its own (served from the main tree, every glyph's antialiasing differs:
  a first run showed that), a second old as the noise floor: 97 identical, 11 flagged, all of them in the canvas
  behind (cropped: the panels themselves 0 px).

## Done (2026-11-01): the docks, setups, wizards and pickers on the kit (D-326)
- MatrixSetup, TableSetup, KanbanSetup, FilterDock, KanbanFilterDock, PackPick and the three wizards onto Tabs,
  Checkbox, Button, Label, Empty (two forks, reports in their folders); ViewMenu, BringCards, MoveToCanvas already on
  the kit; DrawSection's hint box has no kit piece.
- Verified: tsc, vitest 906, check:tokens 0, check:gallery 84, check:lessons; 102 gallery states old against new
  (separate checkouts, a second old for noise): the changes are the four kit snaps listed in D-326's log, looked at
  in their crops; the rest the canvas behind.

## Done (2026-11-01): text saves as it's typed (D-330)
- The user lost ten minutes of writing to an Escape. Headings, section names, paragraphs, sticky notes and the project
  title now write after a 500 ms pause, on a hidden tab and on leaving; Escape keeps; one go is one undo step.
- Verified in headless Chrome on the emulators (six cases, decisions-log D-330); tsc, check:tokens, check:gallery,
  check:lessons.

## Done (2026-11-01): agent-bugs 25, 1 and 5: the evals load and tell as the app does
- The evals' store starts as the app's: only the agent notes' text (`asTheAppLoads`, evals/env.ts). `read_document`
  asks for a missing text (`needs`); the tool wrapper loads it through `AgentEnv.loadBody` and reads again. The app and
  the emulator mode load through `readDocBody` (src/data/documents.ts, under the rules; the emulator now seeds documents
  and their text), the in-memory evals from the fixture. Apply, discard and undo reach the model through workflow.ts'
  `withOutcome` in both drivers.
- Found on the way: the loop builds its own env and dropped `loadBody`; a unit test calling the tool directly passed
  while every eval still read "isn't loaded". tests/unit/agentPlumbing.test.ts now goes through the loop too (fails
  without the fix); find-09 checks that `read_document` gave the report's text.
- Verified: tsc (app, evals), check:tokens 0, vitest (mine pass; 8 onboarding failures belong to another session's
  uncommitted D-330 work), stub evals 114 tasks 0 failed, `--wrong` 114 failed, `--emulator` 0 failed with every text
  read through Firestore.

## Done (2026-11-01): agent-bugs 28's done check and 27's leftover
- `progress` done is refused when the step's last `change` this turn was refused (the step under way, else the next
  to do; a dry run doesn't count; skipped with why stays open); kept in tools.ts per turn, never saved.
- place_on's change result names the cards it brought along (parts, members) by short id and title, so a later
  arrange can name them (change.ts' `broughtAlong`).
- Verified: tsc (app, evals), vitest 914 (agentPlumbing.test.ts: both new tests fail without the fix), stub evals 114
  tasks 0 failed, `--wrong` 114 failed.

## Done (2026-11-01): agent-bugs 7, a plane's preview no longer spills onto the canvas
- Reproduced in headless Chrome on the emulators: the medium fixture seeded as Alice (evals/emulator.ts' `emulate`
  through Vite's runner, from the scratchpad), the dev stub's `preview demo: cards`, seen from the canvas. Chips sat
  below the plane, ghosts were empty dashed boxes, a removed link ran across the canvas.
- While a plane is only its picture, its marks fold into one on the plane (L's, `N changes inside +3 ~1 ↦1 −1`, no
  wash); in focus every mark as before (shot after stepping into Segments).
- Verified: tsc, vitest 917 (previewFold.test.ts, happy-dom), check:tokens 0, stub evals 0 failed; before and after
  screenshots looked at.

## Done (2026-11-01): away in presence (D-331)
- A hidden tab or 5 minutes untouched is `away`: faint grey square, last, not followable, no cursor, selection hidden;
  away people get 180 s before being hidden. Rule `away == true`; rules 599/0 (private emulators).
- Verified with Alice and Bob in headless Chrome (decisions-log D-331); vitest 917, build, gallery, lessons.

## Done (2026-11-01): agent-bugs 3, the stepper's item stands out
- Reproduced in headless Chrome (flow demo, next in Segments' focus, frames every 150 ms): each step the mark layer
  started over (its effect hung on the whole preview state), so added cards built in again and the canvas's copy under
  the focus was marked for ~400 ms. Now it runs again only when the marks change; nothing in the canvas world is
  marked under a focus; the other marks go faint while the stepper is on an item that has one.
- Verified: frames before and after (mark count 16 → 7 on each step before, 7 throughout after), tsc, vitest 920,
  check:tokens 0, stub evals 0 failed.

## Done (2026-11-01): agent-bugs 17, deletes through the preview with no word lists (D-333)
- The user: no patterns tied to one language; a delete is fine behind the preview's accept or an undo. The prompt's
  yes-gate is gone (deletes proposed with why, only what was asked); `waitingFor` and the `asking` phase are gone, a
  job pauses when a turn proposes nothing; the eval runner's go follows a waiting `plan`; the apply button names the
  deletes. edit-10 rewritten, refuse-04 became edit-14, build-04's reference calls `plan`.
- Verified: tsc (app, evals), vitest 920, check:tokens 0, stub evals 114 tasks 0 failed, `--wrong` 114 failed.

## Done (2026-11-01): agent-bugs 2 and 22, short ids shown with their names
- read/names.ts resolves a short id of any letter to its name (and where it goes); the chat shows every short id with
  its name, linked where there's a place; create_document writes `c12 "title"` for a bare `c12`.
- Verified: an answer of bare ids of eight letters in headless Chrome (dev hook `__agent`), tsc, vitest 925
  (agentNames.test.ts), check:tokens 0, stub evals 0 failed, `--wrong` 114 failed.

## Done (2026-11-01): decks, the timeline and the side view on the kit (D-326)
- Kanban, CardKanban, KanbanSetup, Timeline, TasksSide onto Rule, Field, PromptField, Chip, Button, Tabs, Num, Label,
  Empty (two forks; reports in /private/tmp/claude-501/ns-kit-deck and ns-kit-timeline, not kept).
- Verified: tsc, vitest 925, check:tokens 0, check:gallery 84, lint; ~100 gallery states old against new (each from
  its own checkout, a second old for noise), both themes: the changes are the snaps in D-326's log, looked at in their
  crops; the rest the real-time canvas behind.

## Done (2026-11-01): the canvas pieces on the kit (D-326)
- PlaneCards, PlaneLinks, Matrix, Table, Documents, DocumentPiece, Finder, TextItems (its bar), WorkspaceLayout's dead
  rule onto Chip (world scale), Button, Label, Empty, PromptField, Tabs (three forks; reports in
  /private/tmp/claude-501/ns-kit-plane, ns-kit-lenses, ns-kit-screens, not kept).
- Verified: tsc, vitest 944, check:tokens 0, check:gallery 84, check:lessons, lint; ~176 gallery states old against
  new in both themes (each from its own checkout, a second old for noise): the changes are the snaps in D-326's log,
  looked at in their crops; the rest the real-time canvas. Canvas speed: nothing inside the world changed shape;
  chips stay in the memoised card and link; not measured.

## Done (2026-11-01): agent-bugs 9, 18, 16, 26, 11, 12 (code), 6, 10
- 9: the / menu scrolls to its pick and steps in its drawn order. 18: the loop drops write tools and adds the
  read-only note for a viewer (the evals hadn't). 16: an arrange that only puts cards just made near one thing folds
  into their where; the prompt proposes only what was asked. 26: create_card's from_text keeps a note's words (a
  reworded title shows `was "…"` in the preview). 11/12: the change warnings name links drawn on no plane, cardless
  new tasks and overlaps (src/model/overlaps.ts, shared with noOverlaps). 6: labelBox wraps text word by word at its
  width, checked against the drawn texts in headless Chrome (a 600-character paragraph: 32 px before, 272 now, 264
  drawn). 10: an arrange beside something keeps its side when pushed clear; view takes a canvas.
- Evals: edit-15 (a long paragraph by a card), edit-16 (the canvas row; fails without the fix).
- Verified: tsc (app, evals), vitest 945, check:tokens 0, stub evals 116 tasks 0 failed, `--wrong` 116 failed.

## Done (2026-11-01): agent-bugs 15 (code), 25's leftover, 21 (code), before the real-model baseline
- 15: the map, when a competitor has regions, says they're as typed and that a list by region comes from
  `query({region})` (read/map.ts; goldens updated). 25: a reopened chat tells what became of a preview with
  workflow.ts' `withOutcome`, from the saved status line; a discard's status line had been saved as `applied`
  (chatEntries.ts). 21: src/agent/skills/checks.ts (/test, /import, /prioritize, /compare), run by the loop once
  when a skill's turn ends with changes waiting: findings back to the model as a `checks` message for one more step,
  what's left into the preview's warnings. Found on the way: a plan skill's guide reached only its plan turn, so the
  `go` turn never saw its "on go" steps (OpenAI; Claude's append-only history kept it); now sent again after a plan skill.
- Verified: tsc, vitest agent* 165 (agentSkillChecks new), stub evals 116 tasks 0 failed (prioritize-03's reference
  got its reply to the check), `--wrong` 116 failed. Pushed 2026-11-01.

## Done (2026-11-01): onboarding, the agent's UI and the piece console on the kit (D-326)
- src/onboarding (Pages, Lesson, Guide, KindGuide, Choices, Coach CSS), src/agent/ui (Agent, AgentMemory,
  AgentSettings, PreviewMarks CSS), CanvasView's console onto Button, PromptField, Tabs, Num, Rule, Field, Label,
  Empty (three forks, after asking the three other sessions; the agent session listed what had to survive).
- Verified: tsc, vitest 954, previewFold + agentSkills + agentNames 18/18, eval 116 tasks 0 failed, check:tokens 0,
  check:gallery 84, check:lessons, lint; gallery states old against new (each from its own checkout, a second old for
  noise), the agent's UI through a throwaway example in the comparison checkouts only: the changes are the snaps in
  D-326's log. One fork deleted the shared scratch `out` folder mid-run (screenshots only; nothing else lost).

## Done (2026-11-01): the kit's patterns and check:kit (D-326)
- Button `sm` nowrap; Options (setups); Window + WizardShell (three wizards, onboarding's welcome, finder, a
  document's ask); scripts/check-kit.mjs + kit-baseline.json (238 in 64 files), `check:kit` in deploy.yml, CLAUDE.md's
  Kit rule. Asked the other sessions first; the agent's column left out while the user tries a big job.
- Verified: tsc, vitest 954, check:tokens 0, check:gallery 87, check:lessons, check:kit (catches a new raw button,
  honours kit-ok), lint; gallery states old against new for nowrap (112: one real change, the panel's button no
  longer broken), Options (setups) and Window/WizardShell (76 + 30 reruns, keys in headless Chrome); the window's own
  focus ring caught and removed. No visible change otherwise but the small snaps in D-326's log.

## Done (2026-11-01): landing and workspaces on the kit (D-326, step 1)
- Workspaces.tsx: every action (card, invites, request) a Button, the new name / invite code / rename inputs Fields,
  the labels Label, the empty line Empty; the card's open layer and the hidden file picker `kit-ok`. Its CSS lost the
  input styles and `composes: small`. Landing already on the kit: unchanged. kit-baseline 238 → 222 (62 files).
- Verified: tsc, build, check:kit/tokens/gallery/lessons, eslint; the page in headless Chrome (emulators, Alice with
  owner / co-owner / editor / viewer workspaces, an invite, a request; Carol empty), 9 states × 2 themes from old,
  a second old and new worktrees: noise 0; the only changes the fields' snaps in D-326's log (with the 4 px shift
  taken out, everything else pixel-equal).

## Done (2026-11-01): the first real-model run read; D-328's preview picked at go; agent-bugs 29, 30
- The run (gpt-5.6-terra ×3, 66 % / 52 %, $15.20) read task by task: ~15 failures were the harness's. 29: small jobs
  went into `plan` with one preview per step (the prompt's big-job examples against the skills' "in one change"),
  and the evals never went on after a step. The user chose D-328's "choose at go": `plan` takes a suggested preview,
  `[go · one preview]` / `[go · step by step]` on the checklist, a message takes the suggestion; one at the end goes
  on with the preview waiting (job.ts `nextMove({ pending })`, agentStore's afterTurn); the evals go on with a job as
  the app does. 30: `[c58](c58)` ids made plain (`plainCites`) in the chat, documents and the judge's copy (the judge
  reads the answer as the chat shows it). build-02 now takes the stickies deleted with why (D-333, `deletesHaveWhy`).
- Verified: tsc, vitest 962, check:tokens/gallery/lessons, stub evals 116 tasks 0 failed, `--wrong` 116 failed.
  The go buttons not looked at in a browser.

## Done (2026-11-01): the card and task panels on the kit (D-326, check:kit lower)
- CardPanel, CardPanelKinds, TaskPanel, CardTasks: switches and actions Buttons, `×` Button icon (danger), names that go
  somewhere Button `link` (new in the kit, with its gallery state), every input/textarea a Field (titles, notes and
  values keep their look), the card's new task a PromptField, the caps labels Label. `kit-ok`: the evidence square,
  a competitor feature's row, the task's card, the checklist's `[x]`, a card's task row. Their CSS lost what the kit
  draws. check:kit 222 → 152 (56 files). Asked both other sessions first.
- Verified: tsc, build, vitest 962, check:kit/tokens/gallery/lessons, eslint (one old warning); gallery shots of 37
  states × 2 themes (panels, open forms, hovers) from old, a second old and new worktrees (noise ≤ 1 px), each
  difference read; three rounds of fixes until only the snaps in D-326's log were left; the title being typed
  measured equal (font, size, line height, height).
- Third run read (gpt-5.6-terra ×3, 71 % / 54 %): job.ts' nextMove goes on after a turn that settled a step with
  nothing to propose (it had paused as if asked a question); `undoRestores` undoes a job's per-step applies last first;
  build-03 takes "To do"; the report's price label read the model with its judge. Verified: tsc, vitest agent* +
  evalRunner 200, stub evals 116 tasks 0 failed, `--wrong` 116 failed.

## Done (2026-11-01): the deck and timeline on the kit (D-326, check:kit lower)
- Kanban/Timeline (+ KanbanSetup's box heads): 12 caps rules compose Label (own colours scoped to outweigh it),
  `+ column`, `+ add a task`, the SOON fold Button icons, five drawn things `kit-ok`. 152 → 131 (52 files).
- Verified: tsc, build, check:kit/tokens/gallery/lessons; gallery: 54 deck/timeline states × 2 themes old/old2/new,
  pixel-equal where stable (the rest moved between runs). Label in `:where()` tried and undone (Q-032). vitest: 2
  failures in evals/ops from the agent session's uncommitted work, not this.

- Every failure of the third run read one by one (agent-bugs 33): render.ts loads resvg with Node's require (under
  Vite's runner `look` never had a picture and picture judges were skipped; a run without pictures now says so); the
  judge gets the run's read results and knows the answer came before the accept; noOverlaps grades no "outside"
  (D-186/D-187), noDeletes skips a card taken off one of its planes (D-327); compare-01, prioritize-03, sort-stickies
  01/02, find-04, dedupe-03, build-08 graded as their guides say; create_card `near` a heading or paragraph (bug 32 for
  a sticky). Verified: tsc (app, evals), vitest 964, stub evals 116 tasks 0 failed, `--wrong` 116 failed, the 348
  transcripts replayed on the new graders (249 → 262 with no non-judge failure; the rest diverge where ops changed).

## Done (2026-11-01): the rest of the UI on the kit (D-326)
- Three forks (table/matrix/deck setups and wizards; documents/text/threads/canvas/finder/side nav; onboarding), then
  ToolButton and Steps in src/ui (six HUD icon buttons and two step-tab copies made one), the gear's badge CountBadge.
  check:kit 131 → 13 (src/agent/ui only).
- Verified: tsc, build, vitest 964/964, check:kit/tokens/gallery (89)/lessons, lint 0 errors. No screenshots (the
  user's call); not tried in a browser: the thread prompt's mention keys, a document's rename (now controlled).

## Done (2026-11-01): D-334 and the folders (D-326 step 4)
- D-334: Button's and Label's rules in `:where()` (Q-032). Folders: src/ui by layer, src/views/workspace by area, 255
  files moved by a script that rewrote every relative import, `composes`, `vi.mock`, and text path (docs, memory,
  scripts, gallery `file:`), with the agent session paused.
- Verified: tsc (app + evals), build, vitest 965/965, check:kit/tokens/gallery/lessons/memory; gallery, demo and app
  pages load in headless Chrome with no console errors.

- All 116 eval tasks' graders audited (three read-only reviewers, every finding checked by hand; agent-bugs 33):
  graders fixed to the guides and decisions (SWOT lines' subjects, regions by containment, coverage cells full or
  partial, either card of a merge, context marked "(on X)"), weak ones tightened, the dedupe guide and merge_cards
  aligned with D-333, CITE says how to mark context (23); `npm run eval -- --replay <run>` (scriptOf, divergence,
  replay.md). Verified: tsc, vitest 965, stub evals 116 tasks 0 failed, `--wrong` 116 failed, replay of the third
  run 249 → 293 of 348.

## Done (2026-11-01): the gallery's Coach › empty canvas draws its hint
- The cause: the gallery keeps the coach quiet (its real queue not drawn), but the queue's own welcome still counted as
  showing, so the empty canvas's hint (after: welcome) waited behind an unseen lesson. While quiet (dev only), the real
  queue holds no hint back. Verified in headless Chrome: the hint beside the `+`; onboarding tests, check:lessons.

- agent-bugs 31: an arrange of cards made in the same call `rides` with them (changeset.ts: no item of its own; an
  untick leaves it laying out the rest). 32: a section drawn `around` things that would cut what's beside it moves
  with them to the nearest clear spot (src/ops/text.ts). Verified: tsc, vitest 968 (changeset and textOps tests
  replay the runs' own ops), stub evals 116 tasks 0 failed, `--wrong` 116 failed.
- Shakedown gpt-5.4-mini ×1 (85/116, 73 %, $3.37), every failure read: agent-bugs 34 (create_card/update_card name
  the right field for a type: checkCardFields), pitch-02's regex, build-01's axes either way, the judge given short ids
  beside the changes and the cited items' facts. Replay 95 → 96 (judges left out). Verified: tsc, vitest 968, stub
  evals 0 failed, `--wrong` 116 failed. Earlier the same day: the stub evals through D-335's deployed field lists on
  the emulators (`--emulator`): 116 tasks, 0 failed.
- terra ×1 (91/116, 78 %, $7.73) read failure by failure: dedupe-03's wording, CITE's "(on X)" only for an ask about
  one plane. The evals' picture font swapped to Inter (D-337; evals/fonts, render.ts; with no font file resvg draws no
  text, with them it does). Sonnet's run refused: a key not scoped to an Anthropic workspace.

## Done (2026-11-01): the workspaces page (D-338)
- Five options previewed (docs/specs/workspaces-preview/, `python3 -m http.server` at the repo root): the user took E
  (D's continue page + B's prompt + the big title), centred, the first visit on the same skeleton. Built: the page, its
  pieces and picture, the glance hooks, `summary/main` and `threadReads.visited` with their rules and tests, the
  onboarding's choices v2. Its gallery page first made possible by `setDemoLists` (Firebase-less lists).
  Verified: see D-338's log entry (tsc, build, vitest 974, rules 629/0, checks, headless runs on the emulators).
- Prompt: 19 (a dry run when asked whether it would work), 20 (a vague verb: list and ask), 23 (one plane's cards,
  others as marked context), 24 (make what was asked, naming the one there); `change` refused while a plan waits for
  go (a dry run aside). Prompt at ≤ 4k tokens; vitest, stub evals 0 failed, `--wrong` 116 failed. Not measured yet.
- Measured the prompt fixes (terra ×3 on their tasks) and ran sonnet ×1 (75 %); fixed: Claude's eval cost (priced by
  the bare name), the API's "please retry" mid-stream retried once, shortened titles, advice about the planted note,
  edit-16's start state, a card marked once counts as marked. Verified: tsc, vitest 976, stub evals 0 failed, `--wrong`
  116 failed; replays 94 → 98 (sonnet) and 19 → 20 of 27 (terra ×3).

## Done (2026-11-01): the agent pipeline's foundation (D-341, P0)
- src/agent/pipeline.ts (roles from facts, a model per role, single/routed/plan-strong), the evals' `--pipeline` and
  `--strong` (each turn records its model and role; cost per turn's model), loop.ts sends a model's own items only to
  it, evals/records.ts (manifest + summary in report.json, evals/results/index.jsonl), evals/compare.ts (`--compare`),
  docs/specs/agent-pipeline.md (why, principles, roles, record, experiment loop, levers, stages P0–P5).
- Verified: tsc (app, evals), vitest (agentPipeline.test.ts: roles, models, a pipeline run turn by turn, the record's
  sums, items kept to their model), stub evals 0 failed, `--wrong` 116 failed, a recorded run and a compare of terra
  and sonnet (old zero-cost attempts priced from tokens).

## Done (2026-11-01): buttons are cells (D-344)
- Preview with two rounds of options on a local port (docs/specs/button-preview/index.html: A–G, H–L); the user
  picked H. Button (`sm` 24 px cell, `icon` 24 × 24, `md` 36 white, tones main/primary/danger/hazard, pressed, no
  `keyHint`), ToolButton a 30 px cell, ButtonGroup (new), Choice on it, Menu's four triggers composed from the cell,
  SidePanel's `[×] esc`, Settings' `[×]`, Window's close, the toast's `[undo]`, the hazard confirm (hazard tone), the
  wizard foot (make primary), FocusDock wrapping its actions in a group; key hints beside buttons removed (the `esc`
  prop chain in CanvasView/Beside/TasksSide/DocumentPiece deleted). Three helper sessions removed the ~50 local
  overrides and raw buttons by area (agent/onboarding/workspaces/settings; panels/threads/find/documents/deck;
  canvas/plane/text/matrix/table). Avatar (new) replaced three hand-made person squares.
- Verified: see D-344's Verified line. Round 3 (controls.html) waits on the user.
- Round 3 (same day): G1 + F3 picked. Checkbox as a toggle cell (+ CheckMark), Tabs as cells (Choice on Tabs, Steps
  on its cell), one Trigger.module.css for Menu and Select, Pills deleted for Choice, hand-made `[x]`s and option rows
  moved onto the kit. Verified: tsc, check:kit/tokens/gallery/lessons, vitest 983/0, build; gallery shots of Checkbox,
  Tabs, Choice, Steps, Select, Menu, the task panel.

## Done (2026-11-01): D-338, D-346, D-347 closed
- The user closed all three ("ilk üç decisionı kapa"): the workspaces page (no release entry, light theme looked at),
  the backdrop at 70 % in workspaces, one Console for every console, dock and bar (pushed with another session's push,
  Pages deployed). Their *Not yet* lines in decisions-log.md say so.

## Done (onboarding content rewritten, D-349, 2026-11-02)
- lessons.ts: about 60 lessons → 33 (27 paged, the welcome, the kind guide, 4 empty states); one per screen, panel or
  piece, ≤ 6 pages of ≤ 40 words, each page a one-word `tab`; the welcome about the canvas only (6 pages); a
  workspaces-page lesson; the five nudges gone. check-lessons.mjs limits 6/40 (short lines 25).
- Coach.tsx draws every lesson with Pages (`kind="lesson"`, named by its area, `new ·` when armed); the anchored
  Lesson card, its esc handler and the Nudge no longer drawn (files kept). Pages lost its `← → ↵` row; three tooltips
  lost their keys (CardPanel copy/duplicate, Threads close, TableSetup). keys.ts rows point at the new lessons.
- Verified: tsc, vitest 992/0, check:lessons/gallery/kit/tokens/memory, build; headless Chrome on emulators
  (`?onboarding=reset`): the workspaces lesson, the welcome's 6 tabs, piece-made after `+ → plane`, focus-plane with its
  demo at full width, the settings lesson after Settings closes (a native dialog: shown over it, it was hidden).

## Done (2026-11-02): Steps built on Tabs, Tabs scroll in one row (D-344)
- 2a083ab: Tabs took `lead` (a label's `01`), `progress` (the options before the current one `data-done`), `even` (one
  width each) and `keyboard={false}` (out of Tab, its arrows left to the window); Steps is a thin wrapper drawing Tabs,
  its own buttons, aria and copied tab CSS deleted. Same look; wizards' steps now move with ← → / Home / End.
- 0392557: tabs never wrap to a second row; when they don't fit they scroll sideways (no bar), the edge hiding more
  fades (`data-more`), a vertical wheel scrolls them while they can go that way, the picked one kept in view. Tabs that
  fit still fill their row; Steps (`even`) still cut with `…`. TasksSide's own `.decks` overflow rule deleted.
- Looked at and not wanted (the user, 2026-11-02; preview on a local port, not kept): tabs on a rail, a quieter wash
  for the tabs not picked, a sliding picked line; steps with a progress line under the passed ones, `✓` for passed,
  quieter steps ahead. Tabs and Steps keep today's look (T0, S0); only the one-row scroll (M1) was built.
- Verified: check:gallery/kit/tokens/memory, build, eslint on Tabs; headless Chrome on the gallery (old vs new Steps from
  a HEAD worktree: same look; arrows step, `keyboard={false}` doesn't and 0 tabbables; a 420 px row of 7 decks: one
  row, wheel 0 → 60, End/Home keep the pick in view, `data-more` end / start end / start; Steps and setup tabs unchanged).
  Not seen in the real side view with many decks (the demo has one deck).

## Done (2026-11-02, north-star-48): D-352–D-356
- D-352 peer cursors: only the arrow, the name on hover (a 24 px hover area). D-354 cursors sent only over the space
  (`data-off-space` on the side view, beside panes, dividers, threads panel), drawn only left of the split.
- D-353 the empty canvas/plane/timeline hints, EmptyHint.tsx, anchor.ts deleted (a subagent; onboarding tests moved
  to `workspaces-empty`).
- D-354 timeline: a sheet's name never outside it; console: the drawer counted and spanning the edge (it was squeezed
  to half once the console went full: a CSS order bug); side view's tabs at the top, the HUD's shade stops at the split.
- D-355 keyGlyphs.ts (`Ctrl+Shift+Z` off a Mac; tests/unit/keyGlyphs.test.ts), glossary.ts + the kit's `Tip`, marked
  in Pages.tsx's `Words`.
- D-356 threads: preview always the newest left on delete, changed with an edit; rules: the thread deleted by its
  starter or `lastUid` (rules tests 633/0, a subagent on private emulators, 8 scenarios with three clients).
- Checked: headless Chrome on the gallery (5241): the tip opens with the meaning; cursor names opacity 0 → 1 on hover;
  no sheet label past its sheet at month scale; the foot console's drawer spans 340 px; the side view's tabs at the top.
  Not checked in the live app with two people.

## Done (2026-11-02): the agent's P1 measured (D-341)
- **Claude's cache:** breakpoints on tools + system and on a chat's first map, sent before
  its first ask; Claude's cache diagnostics recorded by the evals (`cacheLines` in the report). Sonnet, 12 tasks:
  63.5 → 94.4 % from the cache, $0.156 → $0.058 an attempt.
- **Built in the worktree ~/Documents/north-star-lean, merged into the main tree and committed:** a leaner `change` (args only for
  the 16 common ops; a rare op's in its refusal), agent-bugs 35 (a big change waits for a plan), 36 (`query finished`),
  37 (a short answer after a document), 38 (/import keeps the pasted words), 39 (a step nudged on), 23's code half (a
  card from another plane marked `(on X)`), 40 (/compare told the recorded matches still empty), 41 (a name in
  `assigneeName` gives the task), OpenAI's error code kept in a failed response's message; evals: `--map-budget`,
  several `--group`s, graders fixed (learn-01, pitch-02, find-06, dedupe-03, `noWritesInTurn` skips refused calls,
  `saysUnwarned`, docWritten's on-plane count).
- **Measured** (gpt-5.4-mini ×3, judge terra): 265/348 ($10.11) before, 268/348 ($9.42) after; both 302/348 on today's
  graders; build 50 → 67 %, skills 68 → 72 %; edit-12 (a dry run, 19) lost on mini. Map budget on 43 ask/edit tasks:
  full 121, 7000 121, 3000 123 of 129 (graders), −20 % input at 3000. Routed half run (credit ran out): 65/75 vs
  60.7/75 on the clean tasks, +37 % cost. Reports in each tree's evals/results (index.jsonl).
- **Verified:** tsc (app, evals), vitest 998/0, stub evals 104/116 (0 failed, 12 unjudged), `--wrong` 0/116; each
  grader change replayed on both runs.
- **Left** (OpenAI credit, a few days): routed on skills, plan-strong, terra single, the map at 3000 on build +
  skills; commands in agent-pipeline.md §7; then routing and the map's default decided in D-341.

## Done (2026-11-02): the prompt family on one set of parts (D-350)
- The proposal first on a local port (inventory of 20 places, 15 inconsistencies, looks A/B/C side by side); the user
  picked B, the first row lit, workspaces' results kept as cards, no foot, tick boxes.
- 799a067 stage 1: promptModel, usePromptNav (keys stay in the `>` line), useDismiss, placeAt; PromptRow, PromptList,
  PromptPanel (was MenuPanel); Menu, ContextMenu, InPlaceMenu as hosts; look B; no foot, no key hints; `current`.
- d6f32a0 stage 2: Select moved to patterns, on a new Popover + PromptPanel; floatFrom's numbers tokens.
- a9d9fea stage 3: finder, `?` guide, the agent's `/`, Threads' `@`, both matrix lists on PromptList; one frame CSS
  (PromptFrame.module.css); `cardEntry()` for every card picker; PromptRow's meta, sub, badge, faint.
- 10e39d1 stage 4: Swatches (the filter's squares) its own primitive. All pushed 2026-11-02.
- Verified: tsc and vitest (946–950/0) on each committed tree in a clean worktree; check:tokens/kit/gallery/lessons/
  memory; headless Chrome on the gallery: menus' and Select's keys, the + menu, right-click, canvas switch, kind guide,
  finder (places, typed, keys), guide (keys, folds), the filter dock; on emulators (Alice + Bob): Threads' `@` lists Bob,
  ↵ writes `@Bob `; the agent's `/` shows its three heads and 19 skills, ↓ moves. eab367c: `MenuEntry` renamed PromptEntry.

## Done (2026-11-02): warnings in two voices (agent-bugs 42)
- The preview showed the model's warnings word for word (short ids, `(card)`, "give each" for one task). Now every
  warning is `{ model, person }` (src/agent/changeset.ts `Warning`): `change`'s result and the skills' CHECKS_NOTE read
  `model`, the preview (agentStore) `person`, in names only; the skills' checks (skills/checks.ts) return both.
  Checked: `tsc` clean, vitest 64 files / 990 tests pass, a new test in agentPlumbing.test.ts holds the two voices.
  Not seen in a browser. Bug 43 (a non-goal made a task) opened, not fixed.

## Done (2026-11-02): windows and docked panels organised (D-359)
Eight steps, each committed alone with its galleries and checked headless on emulators (D-359 lists what was driven):
1–2 the foundation (Escape stack, focus, canvas guard, dragPointer, ResizeEdge, corner marks) and the threads dock on
it (cd68066); 3 EdgeColumn + PanelHead under SidePanel, useBesideW (643586f); 4 the agent's column (0c5d9d2); 5
SplitLine for the six lines that share the screen (a7b282e); 6 Dialog, Settings off its native dialog, Menu on the
stack, useDialogFocus keeps autoFocus (6473f7e); 7 HazardConfirm on the Window, `role`/`behind` (b011d8d); 8
PromptOverlay for the finder and the guide (4da2a23). Shared tree had other sessions' half-done files at times: step 3
was driven from a worktree of HEAD + its files.

## Done (2026-11-02): the agent's web and /research checked (D-360)
No key: agent unit tests 264/0, tsc clean; evals find-11-web-rival-fees and skill-research-01–04 on the stub (judged
ones unjudged), `--wrong` fails all three graded. Headless Chrome on emulators, `?agentStub=1`: `web demo` shows
`SOURCES` under the answer; `/research rivals` plans three questions and searches nothing; `go` runs the researchers
and previews "Research: rivals" with every fact linked and Sources at the end; no page or console errors. The
provider code read against Anthropic's and OpenAI's web search pages (tool versions, `max_uses`, `pause_turn`,
`server_tool_use` counts, `action.sources`): it matches. Fixed: the agent's empty screen said "no web" (a6872f8).
Pushed with 12ad8f1 (`/research`), which hadn't been pushed. What to watch on a real key: D-360's *Not yet*.

## Done (2026-11-02): D-359's open items closed
Beside's and the documents' lines driven; the agent box's head on PanelHead; CommitField and AddField in the kit
(useCommit to src/ui/foundation) under the card and task panels' fields and adders; the lesson on the Escape stack
(Escape from the page skips it, the threads list stays); Settings' look measured against 085c4bf (unchanged). Checked
headless on emulators, details in D-359. Pushed 2026-11-02 with the other sessions' commits (D-358 steps 1–4,
agent-bugs 44, D-360's web); 019f3f2's tree checked alone in a clean worktree first (tsc, vitest 1004/0, build, every
check); the Pages deploy of f2d28ac succeeded. Two sessions staged into the shared index at once: 019f3f2 took D-360's
staged files and lost this session's log text, committed apart as f2d28ac (see the concurrent-sessions memory).

## Done (cards on one face, D-358, 2026-11-02)
- Spec: docs/specs/cards.md (every card and task drawing, ten repeats counted, five steps). All in `src/views/workspace/cards/`, each with its gallery page.
- Step 1 (2791d75): `TYPE_ACCENT` gone (CARD_TONE), `model/cardName.ts`, task words in model/tasks.ts.
- Step 2 (84e401f): CardFace, TaskSheet, CardSheet, PriorityChip; Sheet.module.css out of Kanban's.
- Step 3 (f7ccf97): PlaneCard and PackageBand out of PlaneCards (its drag, link, Marks and memo stay there).
- Step 4 (f1ee558): TimelineBar; matrix heads and table names on the face (the table's `flat`); the kit's InlineField.
- Step 5: CardRow in the five rows; Assignee, DueMark, Progress; check:kit's cardFace, cardEdge, typeAccent.
- Checked each step against the commit before in the gallery (headless Chrome, old/old/new worktrees, both themes, re-shot where unsure): only the listed changes (matrix heads' faint squares a little brighter, the timeline's P1 pill, a matrix name typed with the cyan line, the task panel's card line edged, its `↗` at the row's end).
- After: one move for everything on a plane (`startMove` in selection.ts; a card by itself through its own op; `cardsLive` gone) and the no-day tray's task on the card face (cards/TrayTask). Drags compared old vs new in headless Chrome (one card, two picked, a heading, a section with two notes: pixel-identical held and after); demo scenes plane-drag, multi-select, section, kind-section (the same; multi-select's last frame now the scene's own landing).

## Done (2026-11-03): three save bugs found by the app-wide sweep (north-star-1a's report)
- A cell's first write, a new match and a merge's new places/cells/matches name what they make (`Plan.made`): the undo
  step reads nothing for them. Before, the read missed the cache, went to the server (slow inside the queue) and,
  offline, threw before the write: the first value typed into an empty cell was lost with no toast. Anything that
  fails before a UI write goes out is now said in the toast (applyUi).
- A write in several batches (past 450 docs) with some refused: the step stays and says so (`PartlyWritten`,
  `allCommitted` in history.ts); undo takes back what went through. All refused: the step goes, as before. Undo's own
  restore reports the same way.
- The agent's apply (agent/browser.ts) waits up to 5 s for the server: a refusal comes back to the model as errors,
  never "applied"; one later than that is said in the toast.
- Checked: tests/unit/apply.test.ts (an offline fake cache, a refused batch), agentBrowser.test.ts (a server refusal),
  lensOps.test.ts (`made`); the offline test fails without the fix. 1024/1024 on a clean HEAD with only these files.

## Done (app-wide sweep and three fixes, 2026-11-03)
A read-only sweep in five areas (rules/security, data/undo/sync, canvas views, agent+ops, shell/onboarding/kit) with
north-star-e7 (recent commits), -48 and -51 told what each found. The user picked 1, 2, 3, 6; 3 was done by north-star-48.
- **Threads' rule** (firestore.rules, threads update): the count goes up only with a message of yours made in the same
  batch (`lastMid` names it, the preview must be that message), down only with a message there before and gone after
  (`takenMid`, new field); the newest message's writer may still edit `lastText`. Before, any member (viewers too) could
  step the count to 1 and delete a thread others wrote in, or set a preview and mentions with no message. Client:
  `reply` sets `lastMid`, `deleteMessage` sets `takenMid`. Rules tests 639/0 (6 new). Pushed (0f7ddf4, Pages ok), then
  firestore:rules + indexes + RTDB deployed 2026-11-03; tabs open from before can't reply until they reload. Left: a long reply's preview is only checked to be shorter.
- **Crash** (src/app/Crash.tsx, round the Routes): a page that throws or whose chunk can't load shows a line, `reload`
  and `← back to workspaces` instead of a blank screen; resets when the path changes. chunks.ts: `loadOptional` (the
  workspaces page's Coach reloads once, then draws nothing), sessionStorage blocked no longer throws. Not seen in a browser.
- **workspaceData**: loading and error now wait for all 19 listeners (edges, tasks, threads, documents, evidence,
  competitorFeatures, comparisons were left out: they popped in after the reveal, and an early delete missed them).
- Open from the sweep (not fixed): big writes over 450 docs not atomic (ops/firestore.ts, history.ts drops the step);
  accept rebuilds plans on today's workspace and can delete more than the preview showed (changeset.ts:775);
  update_notes text mode overwrites a newer edit; a steer then stop restarts the agent (agentStore.ts:599); A→B one
  render with A's data, summary written into B (hooks.ts useSnapshot; `key={wid}`); one Escape doing two things
  (PlaneCards/Kanban/PackPick ignore defaultPrevented); ThreadChip opens a listener per chip and every item redraws on
  any thread change; documents list redraws on pan; Space on a workspaces-page button jumps to the prompt; Finder
  memo misses spots/places; Timeline drags without pointercancel; raw popup-closed error on the landing; join/decline
  errors swallowed; cleanup misses agentChats; the key proxy passes any tools; names not bound to auth.
- Then 10, 11, 14 fixed (2026-11-03): a workspace is a new layout per id (App's `OneWorkspace`, `key={wid}`); the
  plane's, deck's and package-pick's key handlers skip a key the Escape stack already took (`defaultPrevented`); Space on
  a focused button on the workspaces page presses it. Checked headless on emulators: Space opens `more for…`'s menu with
  the prompt empty; back/forward between two workspaces shows the right names (the old code showed no wrong frame
  either, so that test doesn't prove the fix; it rests on the remount). The double Escape not reproduced in a browser.
- Then 12 and 13 (2026-11-03): `useReads` is one shared listener per reads doc (ref-counted, data/threads.ts);
  `threadOn` looks up a map made once per threads list; `useThreadOn(id)` (useSyncExternalStore on the ws store) lets a
  card, package or text draw again only when its own thread changes; `ThreadChip` reads the seen state only when it has
  a thread (`ChipOf`). The documents list's rows are a memoised `DocumentsBoard` under the moving shell (D-279).
  Measured headless on emulators with a devtools hook counting components that drew (skipping untouched subtrees):
  one reply on a plane of 30 cards, CardBody 60 → 1, chips 64 → 7; 31 frames of pan and zoom on a list of 6
  documents, rows 186 → 0. Left: the links' chips (LinkChips, one component) and a deck's TaskBoard still draw again on
  any thread change, with O(1) lookups now.
- Then 15, 17, 18 (2026-11-03): the finder's groups memo listens to `spots` and `places` too (a piece or card put on
  another plane showed old matches), `held` to `places`; a Google sign-in closed by the person says nothing, a blocked
  popup or no connection says so in plain words, anything else as before (data/auth.ts, tests/unit/signIn.test.ts);
  join, decline and withdraw on the workspaces page say a failure in the page's note instead of swallowing it.
  Checked: tsc, the new test, check:tokens/kit/gallery/lessons/memory; not seen in a browser.
- Then 9 (2026-11-03): a stop drops the steering words queued before it (agentStore's `abort`; they stay in the chat
  as sent, as after a failed turn), so the turn's end no longer sends them as a new turn; words sent after the stop
  still go. Checked headless on emulators with the dev stub: steer then stop, 1 turn (2 without the fix); steer, stop,
  a new word, 2 turns (the new word's).
- Then 7 and 8 (2026-11-03; agent bugs 46, 47): accept refuses when the plans rebuilt on today's workspace delete
  more than the previewed ones (a cascade taking a card added since) or replace a doc whole whose text changed
  (update_notes `text` over someone's edit; `Plan.seen` keeps the replaced text); the preview then shows the plans as
  they are, named, and a second apply writes them (changeset.ts `changedSince`). Tests: changeset.test.ts, 3 new
  (2 fail without it); vitest 1038/1038.
- Then 16 and 19 (2026-11-04): the timeline's last two window drags (the strip's scrub, drawing days) were on hand-made
  listeners with no `pointercancel`: a cancel left the strip following the pointer and the draft stuck. Both on `pressDrag`;
  a cancel draws nothing. Checked headless on the gallery's timeline, old code against new: after a cancel the strip stays,
  the draft goes, a release still opens the prompt. `cleanUpWorkspaceAi` also deletes `agentChats` with their bodies
  (others' private chats, which an owner's browser can't delete); built, not run: functions wait for Blaze.
- Then 22, its four small things (2026-11-04): `signOut` leaves presence first (the session's clean-up ran after the
  sign-out and the rules refused it: on emulators the node stayed, now it goes); `discardNew` takes its steps off redo too;
  a window opened from a right-click menu gives focus back to where the menu came from (`useFocusCameFrom`; headless on
  the workspaces page, was body; nothing had focus before a plain right-click, so nothing to give back then); after a
  switch from Claude the old map, notes and where aren't sent (agent bug 48). The `discardNew` and switch tests fail on the old code.
- **Still open from the sweep (2026-11-04; everything else in it is fixed):**
  - 20: the key proxy in functions/ passes any `tools` it is sent, unchecked. Not live until Blaze.
  - 21: names in presence, the people list and the like are free text, not bound to the signed-in person; decide Q-030 first.
  - Small: a long reply's thread preview is only checked to be shorter than the message, not to be its start;
    LinkChips and a deck's TaskBoard still redraw on any thread change (cheap now).
  - To try once Blaze is on: `cleanUpWorkspaceAi` deleting others' private `agentChats` (built, never run); until then those stay.

## Done (2026-11-05): cards' squircle corners and inner bar (D-380; pushed)
Chosen from ten options on a preview page (a throwaway worktree, port 5179, deleted). `CardFace` carries it; small faces through `--corner`, `--edge-in`. Checks and unit tests pass; seen in the gallery, not yet in the real app.

## Done (2026-11-04): sweep 5, a big write lands whole (D-369; pushed d41a097)
`apply`, undo and redo go as one batch up to 1000 docs and 4 MB (`wholeBatches`, data/batches.ts); past that as before,
with `PartlyWritten`. A refused undo or redo keeps its step, a part-landed undo says so, a refused tracked write has a
toast. Why, the numbers and what was checked: D-369. Unit tests 1050/1050 (10 failed on the old code first); the real
app on a private emulator through delete, undo, redo, offline undo, a refused patch and a refused undo. Left: one try on
the live server (past 500 docs, the 10 MiB limit), which the emulator can't show.

## Done (2026-11-03): a test pass over the last 15 commits, and its fixes (north-star-e7; pushed)
Eight reviewers (one area each) and two headless runs on emulators over 0db26da back to f2d28ac. The refactors held
(pan/zoom, panel sections, data/model limits and ids, words.ts all the same as before). Fixed:
- CardRow's `.row:focus-visible { outline: none }` took the focus ring off a card's tasks, a task's card, a
  competitor's features and a folded card's members: removed (an empty title no longer brightens on hover).
- Backspace/Delete with focus on a button in a docked panel deleted the selected card (CanvasView's keys) or task
  (Kanban's): CanvasView passes `docked`, Kanban `docked` + `home` (keysTaken's new option: the dock that holds the deck
  itself, the tasks side view, doesn't count).
- startMove let go of its landing only on a rejected write; a refused one (read only while the agent works) resolves,
  so the card stayed drawn where dropped: released on settle (`landed(id, to)` keeps a later drop's). The piece drag the
  same. A `pointercancel` now puts a move back (startMove and the piece drag) instead of saving it.
- `/research`: a second call in one step ran 3 more researchers at once: `env.researching` refuses it; a stop lost the
  finished researchers' usage: a stopped researcher is a finding, none starts after the stop; the research check fired
  on a plan turn with an earlier preview waiting: only in the turn research found something, only on that turn's items.
  Tests: agentResearch (3 new, fail without the fix).
- The agent's corner box covered a card panel's foot (comment, delete) and a beside pane's dock: `useBoxRoom` measures
  the right-docked column over its corner and the docks on the foot (moves left, narrows, or lifts).
- A card panel beside the tasks side view went 40 px off the left edge: SidePanel's width is capped to its room.
- nearClearIn looks three sizes round (new decks and tables landed on planes).
Checked: tsc, vitest 1027/1027, check:kit/tokens/gallery; headless Chrome on emulators: every fix above.
Then the left items, same day: Escape while drawing an alt box drops the box (focus stays); the timeline's bar and
tray presses on pressDrag, a cancel writes and picks nothing; regions keep a leading `#` (TagList's `hash`); a
console taking a piece's whole edge in edit mode stops short of the corner handles, and Console re-fits on its own
resize (it grows with `--cs` as the canvas zooms; fitted a frame later, no ResizeObserver loop). Checked in headless
Chrome (each, plus 60 zoom steps with no error); the agentResearch stop test made timer-free (it timed out under load).
Then, the user asking: a console taking a piece's whole edge in edit mode hangs under the edge, a handle's reach below
(~22 px on screen), so the bottom edge's middle handle is free too (headless on emulators: s/se/sw on top at every
zoom, dragging s resizes, the console's buttons hit, 60 zoom crossings with no error); and D-362, `/research`
loosened (more questions, more calls, 15 searches a researcher, longer findings; tests and the stub's evals).

## Done (2026-11-02 – 2026-11-03): shared code above the kit (D-361)
Found by reading four areas (canvas, piece kinds, panels and pages, data/model/ops); planned in docs/specs/shared-code.md
(its Done lists every step, what moved, what settled and how it was checked). Split between two sessions: groups 1, 2
(panel sections, grid cells, paging, unframed CSS, filter stores) and 3 (wizards, cascades) here; group 4 (drag, pan,
zoom), group 2's boxes, ops' writes with a value, pick menus and small hooks, and group 3's record per piece kind and
setup shell by north-star-48. Visible changes, all settled drift: Settings and menus hold the canvas's keys; the matrix
skips an open list; the agent's documents' excerpts drop images; a panel section's `+` hides while its field is open;
the table's pager shows no `1 / 1`, the documents list offers 25 and 100. Checked each step with tsc, vitest, the
checks, and headless gallery shots against an old worktree (a real node_modules copy: a symlinked one serves no fonts;
a second old shot as noise; own ports, other sessions hold 5179, 5194, 5197). Also fixed: the wizards' gallery step
states (they pressed `2`, the tabs read `02`).

## Done (2026-11-04): light theme's colours stronger, cards with their own (D-368)
Accents, links and diffs at the strongest colour each hue allows without reading worse on white; `--type-*` own values in
light; card tint 16 %; `--panel-tint` on a side panel's head and title, `CardRow` and `PanelRow`. Dark theme's look unchanged. Checked in
the gallery in headless Chrome (D-368's *Checked*); what wasn't seen is in its *Not yet*. Written with other sessions
editing the repo, not reachable by message (apparently under another Claude profile): only named files staged.

## Done (2026-11-04): .md documents, the reader's crash and what else was wrong (not committed yet)
A bare url in a document made `inline()` in Markdown.tsx match itself for ever: stack overflow, the Crash screen over the
whole workspace, since D-232 (uploads and the agent's documents alike). Fixed, with snake_case kept whole, `***x***`, italic
in bold, `\*` escapes, links with a title or brackets, a table right after a line of text, `\|` in a cell; the excerpt keeps
snake_case and drops list marks and a table's rule. A text opened before the server has it was refused for good (an empty
page): firestore.rules reads a missing body as missing to members (**not deployed yet**); DocContent says when it can't read one.
Checked: tests/unit/markdown.test.ts, unit 1059/0, rules 641/0 (own ports, peers' emulators up), tsc, check:tokens/kit/gallery/
lessons, headless on a frozen copy of HEAD plus these files (upload, open, a url in it; `/swot` on the stub). A dev server on the
shared tree reloads when a peer saves, losing a write in flight: test on a frozen copy (`git archive`, own `cacheDir`).
Open: agent bug 49 (a saved document can't be reached without a documents list).

## Done (2026-11-04): a document read in a window, from the agent and the finder (D-371, agent bug 49)
`DocReader` on the one Window; `open` on the agent's applied line (Report's `docs`); the finder's `aloneGroups`, `Dest` kind
`alone`. Checked: tests/unit/findAlone.test.ts, unit 1062/0, tsc, check:tokens/kit/gallery/lessons, headless (D-371's *Checked*).
The commit before left the shared index on the old blobs (a private-index commit does): `git reset -- <paths>` after one.

## Done (2026-11-05): documents written in the app (D-373), beside's crossing lines
- D-373: `DocEditor` (Tiptap 3, lazy chunk ~160 kB gz) in the reader window: `edit`/`done`, `write` beside `upload`, `¶`
  on a row, the agent's `open` written in; saved as Markdown as typed; firestore.rules `mayWrite` (author, or owners and
  editors once shared), rules tests 651/0, unit 1062/0 (word counts now skip Markdown's marks). Checked headless on
  emulators as Alice: new, title, heading, code, bold, lists, checklist, table, saved text read back; gallery in both themes.
- Beside: the pane lines drawn before the split line, so where they cross a press moves the split (hit test + zoomed shot).

## Done (2026-11-05): ink's shades no longer dim the lines above them (D-277)
A browser paints inline content line by line, so each line's shade and feather fell on the words of the lines above.
`<Ink>` now holds its words in a positioned span (they paint after every shade), `inkClass` is gone (the kicker uses
`<Ink>`), and LightMarkdown's `.item` is no longer positioned (it painted as a layer of its own; its mark finds its place
by `margin-left`). A row that holds ink must stay unpositioned. Measured headless in the gallery: before, a three-line
Ink's first line peaked at 214 against 237 (dark); after, every line of paragraphs, bullets, the project title, headings
and sections reads its exact colour, both themes. The shades themselves still add up where they overlap, seen only on a
bright ground.

## Done (2026-11-05): a long piece name takes the whole top edge (D-375)
`useNameFills` in CanvasView.tsx, `.name[data-full]` in its CSS, gallery state `a long name on the whole edge`. Checked headless; see D-375.

## Done (2026-11-05): paragraphs and sticky notes keep their spaces and empty lines (D-190)
Reading drew Markdown (double spaces collapsed, an empty line 0.6 em), the field the raw text, so a note jumped on edit. `LightMarkdown`'s `asTyped` keeps both as typed. Measured headless, view against edit: empty lines 163/216 now 216/216, double spaces 128/140 now 140/140. Still different, because the field shows the source: `**` marks (128/178) and bullets' hanging indent (153/128); only a word-processor field would close them.

## Done (2026-11-05): writing together, D-374
- Provider `src/data/liveText.ts`, Firestore channel `liveTransport.ts`, in-memory `liveMemory.ts`; rules for
  `documents/{id}/edits/{eid}` and `live/state`, presence `doc`; DocEditor `live` (Collaboration, CollaborationCaret,
  carets through presence), DocReader one per document, writers' squares; delete takes `edits` and `live`; the
  documents lesson v4; DESIGN.md's carets; documents.md; live-writing.md marked built.
- The editor's tools in one row (the user's mid-session ask); word count left to the head line.
- Checked: `npm run test:rules` 696/0; `npx vitest run` 1075/1075; headless on the emulators, three Chromes (Alice
  owner, Bob editor, Carol viewer), 23/23: one seed when both open an old document at once, same paragraph and same
  word at once, carets and selections, Bob offline then back, undo only your own, a viewer following the Markdown,
  300 edits folded and a reload, light and dark, moving the reader to another document, delete takes edits/live and
  its undo reseeds. Script: the session's scratchpad (live.mjs, lib.mjs, seed.mjs).
- Pushed 2026-11-05; firestore:rules and database deployed the same day (after the rules tests, 696/0).

## Done (2026-11-05: the filter drawer's empty right side, D-364)
The floor takes its width from `.panel`, a wrapping flex row, so the title's width was added to the columns': 208 px empty
at 1920, and at 1440 the sum passed 70 %, the drawer took the whole edge and 476 px stayed empty. Now `.panel` stacks
(grid), `reset` at the right end of its title (`FloorTitle`'s `action`), what's linked in `.cells`; on a whole edge the columns share the width
(`--col-grow`, set by Console's `data-full`). Measured headless in the gallery at 700, 1000, 1440, 1920 (plane and deck):
the right edge ends at `reset`. tsc, check:tokens, check:kit, check:gallery ok.

## Done (scroll bars from one place, D-377, 2026-11-05)
- `--scroll-*` tokens, global.css the only drawer, `data-scrollbar='none'` (Tabs), the two `scrollbar-width: thin` gone (filter column, guide), check:kit's `scrollbar` rule reaching src/ui. Checked headless (D-377's *Verified*).

## Done (2026-11-05): resize from every side (D-376, D-378)
Sections and sticky notes from every side and corner, paragraphs and the title from both ends, on one `resizedBox`
(also the pieces'); right panels' width from their left edge. Checked headless on emulators (the entries say how).
Offered, not asked for: a deck's column width, the document reader's window.

## Done (2026-11-05): pieces' names a step under sections' (D-379)
`--piece-name-near/far` 14 → 18, a section's least size on its own `--section-name-far` 24; consoles follow the name (D-370). Measured headless in the gallery's `pieces in a section` at 39 %: name 16.4 px, section 24 px. tsc, check:memory ok; check:kit 0 and check:tokens clean on the changed files through a patched copy (both scripts crash on Windows paths, `new URL(...).pathname`); unit tests: no new failures against 37eb378 (69, in agentRead and purity, fail there too on Windows).

## Done (2026-11-05): the agent's documents read before they're made, D-381
- The preview's document row (name, length, `view`), DocReader's draft (`useDocUi.draft`, `create`/`discard`), apply
  going on to read the document made, the report's `open` reading; agent.md §4.5 and documents.md.
- Checked: unit 1082/1082; check:tokens/kit/gallery 0; headless on the emulators with the dev stub's `/one-pager`,
  12/12 (scratchpad agentdoc.mjs). Pushed.

## Done (2026-11-05): the agent's documents read beside its column, D-382
- Three options on a port (docs/specs/agent-doc-preview/), the user picked B. `DocReaderView` `docked` (EdgeColumn at
  `--ai-w`), `useDocUi.beside`, the row's first words and `read`, one go (the preview's), Escape's order in the column.
- Checked: headless on the emulators with the dev stub, 15/15 (scratchpad agentdoc2.mjs); unit 1082/1082;
  tokens/kit/gallery 0. Pushed.

## Done (2026-11-06): a documents list offered for the agent's document, D-383
- `NoList` under the agent's report: `no documents list on this canvas` + `+ add a list`; no picker.
- Checked: headless on the emulators with the dev stub (scratchpad nolist.mjs; its two fails were the test's own: the
  title is the workspace's, nothing opens by itself on create); unit 1082/1082. Pushed.

## Done (2026-11-15): controls empty and round, a lamp for what's on, D-384
- All eight steps of docs/specs/controls.md, one commit each: tokens and the lamp in Button's one rule; Button (no cell,
  round shade, the lit glyph, 24 px icons, `CloseIcon` for 18 typed `×`); ButtonGroup and Tabs a gap apart; ToolButton,
  Trigger and Menu's `+`; tick boxes as lamps (`data-tick`); Options, Chip, CountBadge, Field, Avatar round; the sweep
  (setups' and settings' fields on the kit's well, `AutosaveField well`); docs, D-344's entry fixed, a `2026-11-15` release.
- Checked: each part in the gallery, dark and light, and the panels, setups, docks and workspace screen at full size
  (headless Chrome, a fresh dev server each time: Vite keeps stale CSS in modules composing Button.module.css); tokens,
  kit, gallery, lessons and memory checks 0; unit 1082/1082; build ok. Not pushed.
- Not seen in the real app: the HUD's bare tools over an empty canvas's backdrop, a console at 25 % and 400 %, touch.

## Done (2026-11-16): surfaces round with a line, marks that take the corner, panels under the screen, D-387
- Q-035 decided with the user piece by piece on a port (docs/specs/surfaces-preview/demo.patch), then all eight steps of
  docs/specs/surfaces.md, one commit each: the corner tokens and round windows; the hazard confirm's round box and
  tape; Marks from `--corner`; round menus with pill rows; the foot dock, setup panel and threads dock as tabs; the
  sheet (`foundation/sheet.ts`, EdgeColumn bare on the ground, Corners.module.css deleted); Settings' boxes and side
  list, toast, tip; the sweep (`check:kit`'s `cornerMark`, DESIGN.md §6, a `2026-11-16` release).
- Checked: each part in the gallery, dark and light, headless Chrome on a fresh dev server; windows' corners at 4 ×; the
  panel opening and closing frame by frame; tokens, kit, gallery, lessons and memory checks 0; unit 1082/1082; build ok;
  `check:gallery:live` 70 states ok. Not pushed.
- Found on the way: under reduced motion the hazard tape was drawn once, before its box had settled, and came out short
  (it's drawn again when the box changes size).
- Not seen in the real app: the sheet over the full backdrop, with a pane beside, the decks side view, touch.

## Done (the workspaces page round with a line, D-390, 2026-11-17)
- Looked at the page's nine gallery states, listed ten faults, then a port preview on the real page in a scratch worktree (`ws-preview.html`, the gallery's Mount and made-up data, a look store read by Workspaces.tsx and pieces.tsx; every option clicked headless before it was shown). Five rounds with the user: three looks (tidy, round, bold) → round; the title big and the prompt underlined, full width; others' changes as a wide card (of mark, one line, list, wide card); of five "life" ideas only people in colour; new tasks in words and on the cards (of glyph, words, a row per task); row buttons in ink (of today's, ink, lined pills).
- Built: `PieceCard` round with a line (`tone` for its name's colour, `band` gone; Choices.tsx follows); `Chip` `soft`; `useHereNow` returns uid, name, colour; `SINCE_MAX` 20 for every card, `sinceCut`; `WorkspacePicture` draws dots when nothing is pictured; pieces.tsx (`Since`, `Waiting`, `HereNow` with Avatars and a lamp); Workspaces.tsx (the prompt's `import .zip`, `NeedsYou` a list, asking counted once and passed down, the import card gone); the styles rewritten on tokens; galleries; the `workspaces` lesson v2 and a line in the 2026-11-16 release.
- Checked: typecheck, unit tests, check:tokens/kit/gallery/lessons/memory; the gallery's states headless in dark and light. Committed and pushed 2026-11-17.

## Done (the threads' list by place, a conversation in bubbles, D-398, 2026-11-17)
- Read the threads' nine gallery states and listed the faults (three strips before the first row, a cut tab, rows of one weight, nobody's colour, what a conversation is on faint and cut, a flat log). Then a port preview on the real example in a scratch worktree (`threads.html`: the gallery's Mount, a look store read by ThreadInbox and ThreadPanel, a fixed bar of options, each clicked headless first): list now / A / B / C, conversation now / A / B. The user: "ikisi de B olsun".
- Built in the main tree: ThreadInbox (one head, the scope a `Select` when there's a choice, views `all new @you done`, groups under the kit's `Rule`, rows that lead with the thing), ThreadPanel (head as a thing's panel, bubbles, the prompt a round well), `usePersonColor`, CanvasView's `thingOf`; Threads.module.css rewritten; the gallery's `yours and theirs` state; the scene threads-panel presses `@you` and the row by its kind; lesson `comment` v4, the release's line.
- Checked: tsc, vitest 1175, check:tokens/kit/gallery/lessons/repeats/memory, check:gallery:live (threads), build; headless shots of the gallery in dark and light and of the lesson's scene. Not committed (the user to say).
- After the push: one writer's messages in a row as one run; `thread` leaves the head's row while `all threads` is on it; the scope says `everywhere` / `this canvas` (`whole workspace` was cut beside `mark all read`, seen only with two canvases); an edited message's field as wide as a bubble. Seen in the real app on the emulators (a workspace seeded through the Firestore emulator's REST with `Authorization: Bearer owner`, the test users' real ids read from the auth emulator; Alice with Bob in it, a 26-message thread, a second canvas, a deleted card's thread), dark and light.

## Done (Settings laid out anew, D-404, 2026-11-17)
- Read every page of the modal in the gallery headless and listed the faults (the close over scrolling rows, controls beside a 260 px column, long hints, mixed buttons, a cut model name, heavy boxes). A port preview on the real kit in a scratch worktree (`settings.html`, port 5179: menu side / tabs / one sheet, groups line / box / numbered, control right / under); every option clicked headless. The user picked side menu, numbered, right.
- Built: Settings.tsx and its CSS (a fixed head, `Section` with `n`, `count`, `Row` with `wide`), PeopleSettings, AgentSettings, the general and export pages in WorkspaceLayout; `Avatar` `lg`, `Select` `wide`; the gallery's examples.
- Checked: tsc, check:tokens/kit/gallery/lessons/repeats (names); the gallery headless: account, display, the agent (top and foot), parts, people as owner (dark) and as editor (light), 560 px wide; 706 icon buttons with a drawn glyph measured across the gallery, all square. Then members' and your own pictures. Committed, not pushed.

## Done (the threads' button in the HUD's corner, the HUD's gaps from one place, D-402, 2026-11-17)
- `ThreadsTool` back on `ToolButton` in the bottom-left corner (the foot tab and its CSS gone); the `comment` lesson v 5, the 2026-11-16 release's line, DESIGN.md, surfaces.md.
- The corner is one `ButtonGroup vertical` like the side nav; a filled cell (`data-filled`: the people's squares, yours) gets an icon's air outside, so no gap is set in the HUD; the side nav's `+` at `--tool-icon` (`--hud-plus` deleted).
- Checked: seen gaps measured headless in the lesson scenes at the three HUD sizes (12 / 14 / 16 px, side nav and corner alike); tsc, vitest 1188, check:tokens/kit/gallery/lessons/repeats, the threads and peers scenes, the gallery's live run for the threads. Not seen: light theme, the real app.

## Done (atem-lab.com, the app's own domain, legal, D-428–D-433, 2026-11-23 to 2026-11-25)
- The repo moved to the `atem-lab` org (D-428), atem-lab.com made an index of products with a waitlist (D-429), the app moved to north-star.atem-lab.com with its repo renamed `north-star-app` (D-430), a notice of each new name through Resend (D-431), legal pages, the waitlist confirmed by email, a contact form, deleting an account (D-432), then the name typed in Michroma and North Star's product page told by scrolling (D-433, in the site's session).
- Checked 2026-11-25: the app, the site, its product, confirm, contact, privacy, impressum and terms pages answer 200, `www` sends on to atem-lab.com; the last Pages deploy ok; every function in functions/src/index.ts listed as deployed; Resend works (the user). Seen by another session: the landing and its legal links, /north-star/workspaces sent on, the bucket's CORS for the new origin, atahankilic.github.io/north-star/ a 404. Deleting an account: tried live by the user, works.

## Done (the field from @atem-lab/kit, D-438, 2026-11-26)
- AmbientField.tsx includes the kit's `FIELD_GLSL`, AsciiEffect.ts its `RAMP`; the favicon is North Star's cyan cursor (`public/`).
- Checked: the GLSL token for token against the kit's, tsc, vitest 1281, check:tokens/kit/repeats, the build, the landing in headless Chrome.

## Done (all rights reserved, the kit v0.3.1, D-439, 2026-11-28)
- LICENSE and `"license": "UNLICENSED"`; @atem-lab/kit v0.2.0 → v0.3.1.
- Checked: tsc, vitest 1281, the build, the landing in headless Chrome.

## Done (the backdrop from @atem-lab/kit, D-440, 2026-11-28)
- Backdrop.tsx and Curtain.tsx on the kit's backdrop (v0.4.0); AmbientField, AsciiEffect, three and R3F gone.
- Checked: before/after pixel for pixel at a fixed viewport (dark, light, with the curtain), the real clock (curtain lifts, field moves, no errors), tsc, vitest 1281, every check, the build.

## Done (the mascot's sphere from @atem-lab/kit, D-441, 2026-11-28)
- AgentOrb.tsx draws its sphere with the kit's agent parts (v0.5.0); its moods and the pomegranate unchanged.
- Checked: twelve gallery states pixel for pixel before and after, full motion without errors, tsc, vitest 1281, every check, the build.

## Done (the kit at v0.5.1 after a review, the dev server back, D-442, 2026-11-28)
- A review of the kit, the site and this app found `npm run dev` empty since D-440 (StrictMode's second mount on a lost context); the kit v0.5.1 fixes it and the rest of what the review found; `src/three` → `src/backdrop`; stale three.js notes gone.
- Checked: the dev server and the build in headless Chrome, tsc, vitest 1281, check:kit/repeats/gallery, the build; the kit's 32 checks on GPU and SwiftShader.

## Done (the kit at v0.5.2 after a second review, D-443, 2026-11-29)
- The field no longer goes blank after an hour or two; a stopped canvas out of the page lets go of its GPU context; the gallery's backdrop area on `src/backdrop/`; three specs' stale dev hooks; the apple-touch icon sharp.
- Checked: the dev server with twenty curtains, tsc, vitest 1281, check:kit/repeats/gallery, the build; the kit's 47 checks on GPU and SwiftShader.
## Done (the kit at v0.5.3 after a third review, D-444, 2026-11-30)
- The kit: a canvas gets its context back however soon it returns, a canvas taken out later lets go, the field restarts every 6 h so it flows for weeks; here the curtain stays covered without WebGL, check:kit's rafLoop exemption narrowed, D-440/D-443 notes current.
- Checked: the kit's 53 checks on GPU and SwiftShader; tsc, vitest, check:kit/repeats/gallery/memory, the build; the dev server with curtains.
## Done (`npm run atem-kit`, D-445, 2026-11-30)
- A kit tag and its icons in one step; first run: favicon.ico from the v0.5.3 release.
- Checked: a second run changes nothing; the build.
## Done (the kit at v0.5.5, atem-kit after a stopped run, D-447, 2026-12-01)
- atem-kit writes index.html before copying icons and runs from a path with spaces; the kit v0.5.5.
- Checked: atem-kit in a copy (red before, green after); tsc, vitest, check:kit/repeats/memory, the build.
## Done (check:flows, Escape out of focus after a panel, D-455, 2026-12-03)
- A card's panel closed in focus never left (SidePanel's `usePresence()` held AnimatePresence; EdgeColumn's clock restarted on each draw), keeping Escape and the agent's orb: fixed in SidePanel.tsx and EdgeColumn.tsx.
- `npm run check:flows` (scripts/check-flows.mjs, tests/flows/focus-escape.flow.mjs, src/demo/flowStages.ts, `__demo.tick`, `__demo.route`), CI job `flows`; tests/unit/edgeColumnLeaves.test.ts.
- Checked: the flows 3/3 (the two panel flows and the unit test fail on the old code), unit 1305, tsc, check:kit/tokens/gallery/repeats names. The orb back in its corner: checked by agent-corner.flow.mjs (fails on the old SidePanel).
- Then check:flows grew to 39 flows: writes on the emulators (seeds in tests/flows/seeds/, src/data/flowSeed.ts), the rest of docs/specs/flows.md on demo stages; two full runs in a row clean.

## Done (the kit at v0.5.10, Orrery's key, D-462, 2026-12-03)
- The kit's leftovers after a review: Orrery's key `orrery`, the blink held to one saying, the demo and mark.d.ts. Here only the version: nothing the app loads changed; atem-lab.com moved too.
- Checked: the kit's 65 checks and CI; `npm run build` here. Committed, not pushed (main holds another session's unpushed commits).
## Done (the kit at v0.5.9, the still colour cursor, D-461, 2026-12-03)
- What the kit draws to hold still (link previews, logo files) is the favicon's cursor; `logo.png` and `logo-light.png` in its icons. Here only the version: nothing the app loads changed; atem-lab.com moved too.
- Checked: the kit's 63 checks and CI; `npm run build` here. Committed, not pushed (main holds another session's unpushed commits).
## Done (the kit at v0.5.8, the touch icon, D-452, 2026-12-02)
- The touch and app icons are the favicon's cursor, 62 % tall, on their black square (the kit's `variant: 'fav'`); here `public/apple-touch-icon.png` with `?v=2`; atem-lab.com moved too.
- Checked: the kit's 60 checks and CI; old against new on a local page. Not on a real phone.
## Done (the agent on the server, D-434 P1–P5, 2026-11-25 → 2026-11-26)
- P1 the loop resumable (TurnState, onStep, resume), the new models' prices; P2 the run on the server as the person (Cloud Tasks, leases, checkpoints in Storage, RTDB's live channel), the app's column on it where switched on, own keys in the browser or the account; P3 the ledger (hold, settle, guesses), a workspace key's limits, `setWorkspaceAi`, the hash-chained audit log; P4 North Star's key (`lab/*`, `admins/{uid}`, invites, agreeing once, `paid by`); P5 the backoffice (`/backoffice`, `labBoard`, Settings' `SideList`); then the lab's alert mails from `sweepAgent`. Commits 219d13f … 0bd770a.
- Checked: rules 804/0, unit 1281, end to end on the emulators 106/106, the app headless (agent 9/9, lab 7/7, backoffice 18/18), eval:quick 59/59; CI green.
- Deployed 2026-11-26: Firestore and RTDB rules, two indexes, all functions (the user's go). The deploy's `WEB_API_KEY` (public, the app's web key from the repo's GitHub variable) is in `functions/.env.north-star-db`, gitignored.

## Done (carve live, loading as one set, CI without a GPU, D-465–D-468, 2026-12-10)
- **Carve live (D-465):** pushed 1afa724 with the kit at v0.17.0/v0.18.0 (0db2daa); deployed. CI's `loads` job failed on it: the runner has no GPU, Chrome draws WebGL in SwiftShader, carve's first compile held the page for minutes.
- **Kit v0.18.1 (D-467):** a backdrop on a software WebGL starts at half the canvas px and stays (carve 65 → 205 frames in its first 6 s in software; ascii 278). The kit's checks say "a graphics card" for their contexts so the giving-way checks start full on CI's SwiftShader; 303/0, also under `SWIFTSHADER=1`. The tag moved once (the first v0.18.1 commit failed the kit's CI, no release made from it).
- **Loading as one set (D-466, 30a5f72):** the user's picks from the preview page (since deleted): the fill soft at once (`useWhole`, `SoftBox`, `SoftValue` on cards and matrix cells, nothing counted before it's here; the foot's line kept), parts `shaped` (Settings' agent page, the editor), every failure `Failed` with the red `Lamp` (a part's `try again`, Crash, a workspace not here or not whole, the editor's shared text, the foot's line), the curtain without a floor. Checked: build, bundle 192.7/193, unit 1319, flows 41, scenes 76, kit, tokens, gallery, the new gallery states in headless Chrome. Not seen by the user in the real app.
- **D-468 (e84c671, 53f6279):** the field rises from nothing on a page's first drawn frame, 320 ms (`enterBackdrop`, `DUR.backdropEnter`), seen on the landing in a headless screencast. measure:loads asks the renderer and, in software, launches Chrome with `--disable-3d-apis` (the background off was tried first and wasn't enough). CI green again on 53f6279, all 7 jobs.
- Q-040 committed (38d24bb); the preview's `.impeccable/config.json` exceptions dropped; `docs/specs/loading-set-preview/` deleted.
- **measure:loads' seeding without WebGL too (D-468):** CI's `loads` failed again after 53f6279 (1c62910, e6f0686, a rerun): the browser that seeds still had WebGL, opened the landing and carve's software compile held it past puppeteer's 3 minutes (`Runtime.callFunctionOn timed out`). Where WebGL is software it now relaunches with `--disable-3d-apis` before the landing. Checked locally with Chrome forced to SwiftShader: whole run, within the baseline.
- **Kit v0.18.2:** only new icon files in its release (`logo-on-black.png`, `logo-on-white.png`: the logo on a ground with a margin); its src/ and fonts the same as v0.18.1's, so nothing in the app changes. Checked: unit, lessons, gallery, tokens, kit, repeats, bundle 192.7/193, lint, both builds.

## Done (the refactor's letter B, the boot, D-471, 2026-12-11)
- B7 5de2da20 (`noted` kind), B6 f4154d1a (fetchWorkspaceAhead lets go), B3 e351df23 (holds counted, a page's key and
  words from its part), B4 11512a6b (`usePartHeld`), 86f9b0c0 (old keys by rule), B1 6f0ac0c9 (Crash round the shell,
  `Quiet` backdrop and curtain, the way back by the router), 3849d4e9 (data/account.ts out of the first load), B2
  4ebe5300 (offline), B5 3a0636d2 (kept: two contexts, written down), B8 8c1f1220 (data/wsStore.ts,
  views/workspace/canvas/viewStore.ts), B9 kept (no Suspense or lazy). Checks as in D-471's entry. Not pushed.

## Done (the refactor's letter A, before the app runs, D-470, 2026-12-10)
- The map re-read against the code: three fixes in docs/system-map (motion isn't read before paint; the `northstar.`
  keys listed; `north-star:agent-dev-stub` is the stub's output mark, not a key).
- A6 1709409 (firebase.ts' comment), A4 383e2ba5 (dev sandbox to src/state/, reach baseline empty), A5 e09756af
  (robots.txt), A7 9cfc4b86 (dev-only code out of the build), A1 3cb54985 (prefs.ts and the first-paint script), A3
  491b7381 (boot.ts), A2 dd1aa8c2 (KEY in local.ts, old keys moved at boot). Checks as in D-470's entry. Not pushed.

## Done (2026-12-11): situations, steps 2, 3 and part of 4 (D-472)
- Step 2, a4d5e3ed: `npm run situations:inventory` reads paths, parts, collections, functions, fetches, undo labels, places that say a failure, a wait or an empty, and the generated route × person × setting × device; 329 things; `--check` in CI, baseline only shrinks.
- Step 3a, e5c8ed28 + fc999bd8: faults at every door in dev (`?fault=door:name:how`), the listeners behind useQuery/useDoc, the stretches and paged lists too; check:bundle refuses a build holding them; tests/unit/faults.test.ts.
- Step 3b, d2ef25ee: `npm run situations` (port 5290) serves the app on Firebase in memory (src/situations/firebase/), seeded by `?person=` and `?data=`; Pazar under fixed ids; seen: every page, a write, a card made and undone, a failed listener; tests/unit/situationsFirebase.test.ts.
- Step 4 begun, f5d9da13: `npm run check:situations` (CI's own job), src/app/app.situation.ts with eleven situations (15 of 329 covered, baseline 314). Its first run found the theme, motion and display stores read their keys at import, before boot moved an older version's keys: a first load after the rename came up dark; fixed 49b22aca (each reads again when started).
- Checked: build, check:bundle (192.8 of 193 KB), kit, tokens, repeats (full), unit 1365+, flows 42, scenes, situations 11. Pushed (7a4c98d7); CI's situations job red: a page slower than 10 s on CI's dev server (fixed: 30 s).
- Step 4 on, 0884cd91: the first paint, still under reduced motion (two pictures 1.2 s apart: the page's animations can't tell, the backdrop and entrances are script), nothing out of the window, Tab; each seen failing on a planted fault; the runner's "shown" read a curtain with no marker (the cover now `data-curtain`); a page's hold and fetching ahead. Left of §5: a bare key on the curtain, the ASCII effect. The flows move over with the time axis (step 6).
- Step 5, 722b7842 + 474005c4: on the stage each page keeps its own storage, seeded from the address; the viewer (src/gallery/Situations.tsx) at /gallery.html#view=situations on the stage, its axes under `g.` (gallery.html reads `theme` itself). Playing steps one at a time showed steps written `(await a, b)` that ran b unawaited: rewritten, and the runner fails a stray rejection.
- Checked: situations 14, build, bundle, kit, tokens, repeats, unit, gallery, gallery live (once a crash right after the situations run, then twice ok).

## Done (2026-12-11): the refactor's letter C (D-473)
- eca5b818: the stage keeps the person and data for the tab, a reload step, the runner's warm-up (a cold Vite answered 504), fetched-ahead situations wait.
- a20b496f: C1 one sign-in store (tests/unit/authStore.test.ts, failing first); C2 `signedOut` from the store, the reload case found already right (the map corrected); C3 the routes and `keptAnywhere` (both situations failing first). Four situations in src/views/landing/landing.situation.ts; the sign-out one seen failing with the landing made to always remember.
- f3d0d82e: C5, the contact links and sentences at `#talk`; functions deployed 2026-12-11 (every function updated). Q-039 closed.
- Checked: build, check:bundle (first load 193.0 of 193 KB after making keptAnywhere smaller), kit, tokens, repeats, unit, situations 18, inventory. CI's situations job had failed twice on its own timing (a page over 10 s, a part recorded only when it came): both fixed.

## Done (2026-12-11): sign-in step 1, the ways in (D-474)
- The landing: `sign in with Google` (main), `sign in with Microsoft`, `sign in with email` (by `VITE_SIGN_IN_WAYS`, Google
  alone by default until the console steps, sign-in.md §6). The email form (`EmailWay`, a part) sends a link, keeps the
  address a day (`KEY.signInEmail`), `send again` after 30 s; a link opened at boot signs in behind the curtain, its
  parameters taken off the address; opened elsewhere it asks for the address, a wrong one refused and asked again; a used
  link says so. Microsoft's popup and the link code are the part `sign-in ways` (data/signInWays.ts), fetched ahead when
  the landing is idle.
- The first load grew 4.7 KB (Firebase's auth is one file: the link and Microsoft functions land in its chunk); the user
  raised the budgets: first 198, after 663, workspace 910.
- The stage's auth has links and Microsoft; its storage keeps what a tab's pages wrote; the runner presses only what
  nothing lies over, types (`type`), and waits through a page going to another. 13 sign-in situations (landing), 27 in
  all ok; tests/unit/signInWays.test.ts; unit 1370 ok.

## Done (2026-12-11): sign-in step 2, Settings → account (D-474)
- `AccountPage` (Settings.tsx, exported for the gallery): `signed in with Google or Microsoft` from the account's
  providers (`AuthUser.ways`, `confirmed`; `refreshUser`); an unconfirmed address (Microsoft) offers `confirm it`
  (a mail, read again when the page opens); `add Google`/`add Microsoft` for ways this build offers and the account
  lacks (`linkWithPopup`). Signing in again (`freshSignIn`: deleting, the backoffice) goes the person's way: Google's or
  Microsoft's window, else a link mailed to them, the page waiting for it to be opened in another tab (Firebase passes
  the newer sign-in over; polled each second) with `cancel`.
- The stage: the way someone signed in kept for the tab (Microsoft unconfirmed), ways added, a confirmation, a sign-in
  in another tab reaching this one (BroadcastChannel), `deleteAccount`'s stand-in. Five situations
  (ui/patterns/settings.situation.ts), 32 in all ok; three gallery states; the settings lesson v6 and a release line
  saying only what's live (the other ways get theirs at step 4).

## Done (2026-12-11): sign-in step 3, the join request's address (D-474)
- firestore.rules: a join request carries the address only when the token's `email_verified`; one not confirmed must
  leave it out. tests/rules.test.mjs: an unconfirmed person signs in by Microsoft on the emulator (Google's are always
  confirmed); 811 ok. Deployed 2026-12-11 (the user: "kuralları deploy et").
- The app: `requestToJoin` sends the address only when confirmed (`JoinRequest.email` optional); an owner sees
  `address not confirmed` under the name; the workspaces page skips the invites query for an unconfirmed address and
  says so under "needs you" with `confirm it →` (Settings → account). A situation and two gallery states; the runner
  scrolls a thing under the fold into the window before pressing.

## Done (the refactor's letter D, first part, 2026-12-15; not committed)
Each of D1–D17 read again against today's code after D-480's new workspaces page (docs/system-map/REFACTOR-PLAN.md).
Still open: D1 (listeners: now one more per workspace with tasks, its decks' `pieces in`), D2, D3, D12, D13, D15, D16.
Fixed:
- D4: `sinceLines` counts each thing once (`changeGroup` in model/changeLog.ts: card kinds and `places` are cards, a
  place id is its card); a mixed entry never says more than it touched. It had said `4 cards` for one card with its
  place, `16 cards` for 8. tests/unit/sinceLines.test.ts (failing first).
- D5: `newForYou` (model/tasks.ts) for the HUD's Tasks badge, Tasks' `mine`, the right column and a tile; `useNewTasks`
  gone, so a tile's `new for you` no longer counts finished tasks.
- D6, D7: `markReads` (data/threads.ts) under markTasksSeen and markVisited; the visit throttle nobody used gone.
- D8: `workspaceName` (data/workspaces.ts) cuts at 80 on create, rename and import.
- D9: joining says offline or a lost connection as that; only a rules refusal says the code isn't valid.
- D10, D11: one `removeJoinRequest`; People copies the code with its dash.
- D14, D17, D19: comments (the change log's off key, Lesson.tsx, KindGuide's `+` menu, `linger` unused, NeedsYou).
- D18 (new): a workspace's `N ask to join` stayed after you stopped owning it (AskingOf's count is taken back).
Checked: tsc, unit 1380/0, check:kit/tokens/lessons/gallery/repeats, build; check:bundle in a worktree with only these
changes within budget (200.2/201, 669.7/670, 918.9/919); the tree as it is goes over by another session's menus.

## Done (2026-12-15): D1, the workspaces page from one glance per person (D-490)
- Measured first: a `workspaces page: many` moment (twenty workspaces another person shares, visited, changes, tasks,
  requests; scripts/loads-seeds.mjs' `manyWorkspaces`, written past the rules). 154 listeners, 211 documents.
- model/glance.ts (`sinceLines` moved here, `makeGlance`, `glanceKey`, `byDue`), functions/src/glance.ts
  (`refreshGlances`, the window's task id), index.ts: `refreshGlance` (task queue), seven triggers, `glanceMe`; the rule;
  data/glance.ts `useGlances`, `useGlanceAsk`, `useHereNow` by `useOnScreen`; the tile, the right column and the page on it.
- Found on the way: a task with no due day sorted before the dated ones in `Waiting for you` (`'~'.localeCompare`
  puts `~` first); `byDue` fixes it in both places.
- The situations' stage got `glanceMe`'s stand-in (the same `makeGlance` over the memory); two new situations (late,
  can't be fetched); the tile's gallery its two states.
Checked: tsc (app, functions), unit 1394/0 (glance.test.ts 7 new), test:rules 813/0, check:kit/tokens/gallery/lessons/
repeats/bundle, check:situations 37/37, the inventory, measure:loads within the new baseline, build; on the emulators
with the functions and the task queue (scratchpad g1.cjs). Not deployed.

## Done (2026-12-15): the sheet's round corner back, everything pushed
- D-479 set `--radius-window` to 0, and the main screen lifted as a sheet (D-387) took its corner from it, so it went
  square. The sheet has its own `--radius-sheet` (24 px) now, read by Sheet.module.css and sheet.ts; windows and menus
  stay square. Checked headless on `npm run situations` (Talk docked: 24 px). a1577301.
- Pushed with it the commits waiting on main (D-487, D-488, D-489, Popover, Dialog gone). CI's build stopped on
  `situations:inventory -- --check`: D-487's `deleteWorkspace` had no situation; its `fails`/`slow` taken into the
  baseline as every other call (ca46c9cd). Deploy green 2026-12-15.

## Done (2026-12-15): Settings in a side head, an aligned form (D-491)
- Window `head="side"` + `nav`; SideList `on="paper"` with `SideNote`; Choice/Tabs `boxed`; Settings' pages a title,
  what they're for and who they reach, plain group heads, every Row an aligned form with buttons at the right edge;
  `no key yet` for an owner from `ai/config` while open; lesson `settings` v7 and a what's-new line. The four shells and
  the content directions were tried in the worktree `~/Documents/ns-settings` (demo only, not merged) and
  `.demo/settings/`. Checked: tsc, tokens, kit, repeats, gallery, lessons, unit 1208, headless every page owner and
  viewer, dark and light, 1440 and 420.

## Done (2026-12-15): the refactor's D3, Talk and folders in what moved (D-492)
- Folders added to the change log's kinds (model/changeLog.ts and firestore.rules); messages through the glance:
  `talk` made from `threads` written in since the oldest visit, Talk's one rule in model/talk.ts, `glanceOnThread`; the
  tile's line and mark, a row in `While you were away`; lesson `workspaces` v4, a what's-new line.
- Verified: unit 1398 (with the new tests), test:rules 814/0, tsc (app, functions), check:kit, tokens, gallery, lessons,
  repeats, build + check:bundle (a workspace 920.4 of 920.5), situations:inventory; gallery shots headless.
- Needs: the functions deployed (`glanceOnThread` new, `refreshGlance` changed), then the rules (folders in the log).

## Done (2026-12-15): the keyboard never falls on nothing when a window closes with its page
- CI's situations job failed now and then on `settings: deleting the account signs in again by Google` with "Tab
  reaches nothing" (runs 49612922493, 49661188175). Deleting the account brings the landing; Settings' window leaves
  with the workspaces page, the focus inside it was given back to the gear, which left in the same change; the
  landing is drawn a commit later, so the focus fell on `body`; a Tab in that moment reached nothing.
- `useDialogFocus` (ui/foundation/focus.ts), for every window: closing with the focus inside (or already dropped), it
  goes back where it was if that's still there, else to the page's `main` (`tabIndex -1`, `data-focus-start`, no
  fill in global.css); checked again once the change is done, and if no `main` is there yet, as soon as one is
  (a MutationObserver, let go once anything has the focus).
- The situation first failed (the keyboard on `body` once the window had gone), then passed. Verified:
  check:situations 39/39, check:flows 42, unit (evalRunner's long gate timed out at 30 s, unrelated), tsc, build,
  check:bundle (a workspace 920.7 of 920.7: the code trimmed to fit), check:kit, tokens, gallery.

## Done (2026-12-16): the finder, the guide and the lessons made anew (D-495)
- Tried first in a demo worktree (`~/Documents/ns-finder`, branch `finder-looks`, never merged); the user's picks there:
  the search and its preview in the window (not on the page), a guide as a book, lessons as one quiet paper chip.
- Finder: `FindModal` (a part, `findWindow`, fetched on ⌘F, ahead on the compass's hover): a paper head with the field
  and `case words regex`, what to look through as tabs with counts (canvas, tasks, docs, talk, notes), the list grouped
  by piece, the preview filling the right side with the words over it and the go at its foot; Talk's messages and the
  lessons found too (`elsewhere.tsx`); the old fold of a plane's places gone (`useGoTo.open`, `shownPlaces`).
- Lessons: nothing opens by itself; `Waiting` (top right) and `Resting` (beside what you rest on) are one `LessonChip`
  with the lesson's demo looping in it; `watch` plays it in the player docked top right (`Pages`, a part
  `lessonPlayer`, asked for as a chip shows). `?` is a book (`Guide`, a part `guideBook`) on Settings' page CSS.
- New kit bits: `Paper` (paper ground and ink), Label `face="control"`; no mono in any of it.
- Situations: finder.situation.ts and lessons.situation.ts (each part slow and failing, the finder finding nothing);
  a part that can't come says so at the foot. escape-chain's flow waits for the finder's code.
- Verified: tsc, unit 1400, check:kit (baseline lowered), tokens, gallery 157, lessons, repeats (full), build +
  check:bundle (right after 669.1 of 671.5, a workspace 916.3 of 920; two new parts taken in), scenes, flows,
  situations and the inventory (in the worktree only the fonts 403, its node_modules a link).


## Done (2026-12-16): the first load back under its 202 KB with CI's env, budget unchanged
- Built as CI builds it (the real VITE_FIREBASE_* and VITE_SIGN_IN_WAYS), main read 202.1 KB: D-495's three new parts
  (`findWindow`, `guideBook`, `lessonPlayer`) re-cut the shared chunks (Window apart from HazardConfirm, Coach apart
  from the workspace's big chunk), so `__vite__mapDeps` in main-*.js grew 52 → 55 names (+96 bytes gz). Without the
  env files it read 201.9, which is why it was missed: always measure with `.env` and `.env.local`.
- Fix: `build.modulePreload: { polyfill: false }` in vite.config.ts. Vite's polyfill (~0.3 KB gz in main) only served
  browsers without `modulepreload` (Safari < 17, Firefox < 115); there the files still come, one step later. First
  load 201.9 (141 bytes of room), right after 669.2 of 671.5, a workspace 916.4 of 920.
- Tried and dropped: re-cutting by imports (the finder's notes without Coach's `playNote`, the guide without
  guideModel) moved names around but never fewer (stubbing `playNote` made it 202.2). Kept in hand if room runs short
  again: a `modulePreload.resolveDependencies` that drops the first load's own files (react, firebase, base, the
  runtime) from every later list, measured at −38 bytes gz.
- Verified in a clean worktree at 6998989f + the change, with the env: build (tsc, demo) and check:bundle pass;
  check:kit, tokens, gallery, lessons, repeats --names, unit 1404 (3 need functions/node_modules linked), gallery
  live FindModal; the built app in headless Chrome: the landing's later parts fetched, no errors. Not seen by hand in
  the built app signed in (⌘F, `?`, a lesson's watch): the dev server is unchanged by this.

## Done (2026-12-15–16): one data path, REFACTOR-PLAN D15 (D-494)
The backend's ports (`src/data/backend/`) answered by Firebase or by Firebase in memory (`src/memory/`), chosen by the
page; the gallery, the lessons' demo and the situations' stage all on memory, planted as one world with one cast; the
stub and every made-up data path deleted; `OpenWorkspace` the one way a workspace opens (app, Stage, Mount); a scene's
change a write; check:flows' writing flows on the situations' stage, no emulators (CI's flows job without Java);
check:kit's `demoPath`. Commits eb9e6b1e, 542cda6e, f1de6d4f, 3487ebb7, 49ac808d and step 6's; none pushed.
Verified: lesson scenes (760 frames) and gallery states shot before and after in clean worktrees, every difference
explained (members now real, a comment sent is written, Firestore's order); tsc, unit 1404 (the one failure the spine
session's Spine.module.css), check:kit, repeats, tokens, gallery, scenes 76, situations 46, flows 42 on memory,
check:bundle 201.8 KB unchanged, measure:loads within its baseline. Production's demo 461.4 → 501.8 KB first
(gzipped): step 5 had pulled the app's pages and the agent into it through OpenWorkspace (+53 KB), fixed by the page
handing in the curtain's hold and the preview's canvas. Left: D16 (the user's, later); a budget for the demo in
check:bundle if wanted.

## Done (2026-12-16): letter D checked through
Every D item read again against the code (D16 left, the user's). Found and fixed: D9's first read (looking the code
up) still said "Check the code" when offline: now said as offline, with the situation `a code pasted while offline`
(failing before the fix, passing after); D15 step 5 had moved `Failed` into OpenWorkspace while a situation still
covered it in WorkspaceLayout, which CI's inventory check would have refused; two docs still told the old demo.
Checked: every CI command (tests 1404 + the spine's one failure, lessons, gallery, tokens, kit, repeats whole, the
inventory, reach, lint, functions build, build, bundle, scenes, flows 42, situations 47, measure:loads). The finder's
live examples fail on timing ("type: no field") since D-495, before D15 too. The D functions are live; the glance
code's reshaping (D15 step 4, the same behaviour) not deployed.

## Done (2026-12-16): D-498 card, piece and link colours
Cards "Canlı (açıktan)" in both themes, pieces "Şeker kutusu" (`--kind-*`), links "Gökkuşağı", light card tint 15 %; picked on `.demo/card-colors/` (5471). Built in tokens.css, pieceTone.ts, cardTone.ts (`CARD_INK`), TypeBadge; checked on the situations stage in headless Chrome, both themes. Not committed; the user to see it in the real app.

## Done (2026-12-18): D-512 card types made safe
A review of D-499/D-502 (parallel reviewers, then a second pass checking each finding) and its fix plan in eleven
packages, each built by a subagent in its own worktree and merged one by one: P1 the type list (04c1f395), P2 the
rules (f4e79949), P2b the rules' read budget (88c36412), P3 the agent (e474a660), P4 import (6c4fd7ed), P5 the move
script (4412df3d), P6 the ops (fb52c6d1), P7 the UI (9f315193, 2f17cad0), P8 onboarding (fd366c91), P9 the stage
(32477c28, with the workspace's `main`), P10 checks and docs (27e5756d, 0b59516f). All checks listed in D-512 passed
on main; pushed by another session's push; the rules deployed 2026-12-18, the workspace's budget 952 KB.

## Done (moved from state.md 2026-12-18): fonts and greys (D-337)
- D-337 fonts and greys (2026-11-01): Inter + JetBrains Mono, mono only on system bits, brighter greys, the agent's

## Done (card types phase 4's review fixed, 2026-12-18)
- All 18 findings of docs/reviews/card-types-phase4-review.md were real and are fixed (P4-01–P4-18; commits 229c0922 the
  ops, import and limits, db678ac2 the agent's preview and deletes, 916cb732 the panel and refused writes). One more found
  by P4-11's situation: the card picker found no card of a workspace's own types by its name.
- `CommitField`'s `onSave` may give back its write: once it's over the field shows what is stored, so a refused value
  doesn't stay. A UI write nobody waits on is settled by `settledWrite` (src/ops/firestore.ts).
- Checked on a clean copy with only these changes: tsc, 1695 unit tests, test:rules 987/0, kit, gallery, tokens, lessons,
  repeats' names, the inventory, gallery:live for the panels, card-types' flows (6) and situations (20; four of them fail
  on the code before). firestore.rules changed in a comment only: nothing to deploy. Not seen by eye in the real app.
- A workspace downloads 960.7 KB over its budget of 960 (959.9 before these): the user's call.

## Done (card types phase 5, how types link, D-517, 2026-12-18)
- 5.1 the model (1aa1f378), 5.4 the map (75b3547b), 5.2 written (1e824e0a, e3e86ef2), 5.3 the panel (in D-516's step 3,
  957e6a9d), 5.5 lesson v3, scene `card-type-map`, what's new, two flows, three situations (75a29d12, 4327b88a, f5a59487).
- Found on the way: a link refused on the map lost the keyboard (now back on its type); `card-type-abilities` and
  `media-place` played `plane-drag` in the lessons, not being in Demo.tsx's BUILT (tests/unit/builtScenes.test.ts refuses it).
- Checked on 957e6a9d: flows 58 and the new one, situations 82, test:rules 989/0, measure:loads within its baseline;
  unit tests 1699 on f5a59487. A worktree whose node_modules is a symlink fails flows and situations with 403s: copy it (`cp -Rc`).
- Not done: the rules deployed, pushed, seen by the user in the real app; check:bundle over three budgets (the user's call).

## Done (D-516: side panels, their pages, the agent's box, 2026-12-18)
- Six steps, a commit each: the flat canvas and the lines (83255e06), the opened thing in the middle and lit (5bc211d4,
  6d02abea), the card's and the task's panel (957e6a9d), the agent's box and orb (e3b30b84), a place's page by its edge
  (37f2d885), the phone and touch.
- Found on the way: `?agent=open|full` was lost in StrictMode's double mount; DocReader's docked column never said it was
  one (`data-sheet`); the demo stage routed a pointer capture but didn't take a real mouse's, so a flow's drag past the
  element was lost (src/demo/director.ts); the orb read its colours from the page, not from where it stands.
- On a phone a docked column used to cover the HUD's bar and leave the rail's strip empty on the left.
- A review by a subagent found ten faults, all real, all fixed: a page changed for another left the edge travelling for
  good; Delete and Escape reached what's under the agent as the whole window; the box didn't grow from where it stood;
  fit put pieces under the box; a box let go low stood over the orb; a held edge's release lost with Escape or a system
  gesture; tabs outliving what they name. Flows 2.13–2.15 and two in agent-corner hold them.
- Checked: unit 1726, flows 66, situations 94, scenes 85, gallery:live 127, measure:loads within its baseline. Not seen by
  the user in the real app; check:bundle over four budgets (the user's call).

## Done (card types phase 6, the agent understands types, 2026-12-19)
- Found: neither a card's line nor `get` showed a made type's `values`, so no question about them could be answered. Now:
  src/agent/read/ownTypes.ts (fields on the line and whole in `get`, empty ones named, links and their order in the map,
  a type by `get` past 1500 tokens), `query({missing_link})` for every type, `/gaps` on it, `links` in update_card_type.
- `to` in update_card_type and change_card_type is a type, never a card of that title.
- Evals: fixture `medium-types`, tasks types-01 to 07. On the stub: 135 tasks, references pass, wrong ones all fail, cut
  and resumed too. Not run on a real model: the user's credit.
- The evals' `--emulator` and `--server` modes had been broken since D-494 (Firebase started by the page) and step 2.8 (the
  six's old collections refused): evals/startFirebase.ts starts it, evals/emulator.ts seeds and reads `cards` and `items`.
  Both 135 tasks, 0 failed, 14 unjudged (`--server` takes about 13 minutes: a new session before every step).

## Done (41 KB off every first load, 2026-12-19)
- The curtain's line was the only user of motion's `motion` component, which brought its drag and layout code (41 KB
  gzipped) with the landing. It is `rise` (Enter.module.css) and a 200 ms fade now; `MotionConfig` went with it.
  First load 202.5 → 161.3 KB, the workspaces page → 657.1, a workspace → 927.5; budgets lowered to 165, 665, 935.
- Checked: tsc, 1731 unit tests, the static checks, situations 94, flows 66, measure:loads within its baseline; the line
  watched frame by frame in headless Chrome (comes, goes, asked for again while leaving, reduced motion). Not by eye.
- Next, measured on a throwaway build: the agent as a part, its orb at once: about 93 KB off a workspace. To solve: ⌘J,
  `/` and `?agent=` before it's here, a run going on the server, asking for it ahead; then preview.ts apart from the
  canvas, about 25 KB more (reckoned from the imports, not built).

## Done (card types phase 7, the agent makes types, 2026-12-19)
- create_card_type takes `links`; its description says when to make a type and to say why. The change's line for a type
  says each part and how many cards are of it (src/agent/typeWords.ts); under it the real card of the type with its
  fields (cards/TypeSample.tsx). `describe it` in `+ new type` (state/askAgent.ts) closes the windows and asks the agent.
- Fault found by the evals: a card of a type made in the same call was refused (`$s isn't a card type`), though the op
  told the model to use the handle; handles and type names are now read where a card's type goes.
- Evals types-08 to 12; on the stub 140 tasks, 0 failed, 14 unjudged, wrong ones all fail. Not run on a real model: the
  user's credit. Seen in headless Chrome, dark and light.

## Done (card types phase 8, the rest of the app reads any type, 2026-12-19)
- 8.1 a table's columns and rules (54b32752), 8.2 a deck of cards by a made type's choice (73c6d2cf), 8.3 a matrix of any
  type with its list unfolded (56a27921), 8.4 a plane's filter (c11d6e30), 8.5 the finder (it already searched values and
  rows since 4.3; tested), lessons (focus-plane v3, matrix v2, table v3, card-deck v3 with a page and the scene
  `card-type-lens`), what's new, docs. A made type's field is `ct-type:key` (model/cardFields.ts).
- Faults found on the way and fixed: an import gave a list's rows new ids while a matrix's unfolded cells kept the old
  ones; a row deleted, a list switched off or a card's type changed left those rows' cells behind (`rowsGone`, ops/lens.ts).
- Flows card-types 8.2, 8.3, 8.4; two situations; evals types-13 and 14 (stub: the references pass, the wrong ones fail).
- The lessons' demo, faults from before: the refusal toast and the phone bar were drawn in scenes with no HUD (both hidden);
  `plane-filter` pressed a row scrolled out of sight (it hides problems now). Only check-scenes.mjs, the long one, saw it.
- firestore.rules changed in 8.2 and 8.3 (test:rules 1006/0), deployed 2026-12-19 (the user's yes).
Not in this phase: a priorities deck and FOR by a made type (no plan ability or role can be given to one yet).

## Done (media M4, D-521, 2026-12-19)
Five steps on `media-m4`: M4.1 pins, M4.2 crop and clip, M4.3 writing out on the server (functions `writeOut`, `runWriteOut`;
`ffmpeg-static`), M4.4 reading it and evidence, M4.5 lessons (`doc-place` v7, scenes `media-pins`, `media-part`,
`media-words`), what's new, ten situations, flow media 11. Found on the way: a run that failed wiped the words from before; a
line opening with a long pause had too early a moment; the bar for ticked lines lay over the lines, now under the one
ticked last.
## Done (card types phase 9, beyond founders, D-522, 2026-12-19)
- Packs (Product, Research, Sales), types kept by a person, types from another workspace: one page, `+ bring types in`, in
  the card types window; a new workspace's tile picks a pack. "Startup" became "project" in lessons and the agent's words.
- ops/bringTypes.ts pure, data/myTypes.ts the reads and writes, both in parts fetched when used. Lessons card-types v5
  (a page, the scene `card-type-bring`), workspaces v6, welcome v6; release `2026-12-19-type-packs`.
- Found by its situation and fixed: `a workspace` waited for ever when the workspaces' list came after the page opened.
- firestore.rules: `users/{uid}/cardTypes` (test:rules 1019/0), not deployed.

## Done (card types phase 10: a plan, and others being for a type, D-523, 2026-12-19)
- The last two of D-499: `has a plan` (priority, impact, effort on a made type's cards, for priorities decks) and `others
  are for it` (`role: 'who'`: links to it are `for`, FOR lists it). Model, ops, agent, rules, window, lesson v6, two flows,
  a situation, gallery states. The rule (two more keys on a type) deployed and the app pushed the same day (the user's call).
- test:rules was run from a copy on port 8180, since another program had 8080: 1057 passed, 0 failed.

## Done (media M5: a site's picture, kept over time, D-526, 2026-12-19)
- **The browser on the server** (`functions-browser/`, `drawSite`): its proxy, cookie boxes, scrolling and limits; tests/unit/siteDraw.test.ts
  has a page that tries to reach inside, in real Chrome, and reaches nothing. Ten real sites on this Mac: 6 usable, 3 refused, 1
  covered; it runs in Google's Linux image in Docker. On Google's servers (2026-12-20): 5 usable, 3 refused or too slow, 1 covered, 1
  white (fixed: an empty page is never kept; `noscript` text out of the picture).
- **`siteShot`** (`take`, `own`, `drop`), `shots/{sid}` with `words/body`, rules (1081/0), the sweep, export and import.
- **The app:** `take its picture` on the piece and its page, waiting, refused, `use my own`, the days, `two days` with the lines
  that changed, pins on a day's picture; the gallery's "A site's pictures" seen in dark, light and at a phone's width.
- **The agent** reads a link's words and what changed (`linkBody`); it has no tool to take one.
- **Its lesson** (`site-days`, scene `media-days`), what's new, nine situations, flow media 12.
- **End to end on the emulators:** `siteShot` through `drawSite` with two real pages: kept with words and files; an inner address,
  this computer and Google's metadata address refused, a viewer refused, dropped and the link naming none.
- Found on the way: example.com has no heading any more; a made-up picture's files are planted before the link names them.

## Done (card types, phase 11: what a made type is like, D-525, 2026-12-20)
- Commits 0f2501fb (11.1 tested), 527ef562 (11.2, 11.3 like a customer, a problem, a competitor, an idea), 1e9031e4 (11.4
  starting points, `also`), b38b0f4c (11.5 features of a type like a competitor; the window's one choice), da4d32bc (11.6 the
  agent), then 11.7 (examples, lesson v7 with its scene, what's new, a flow, a situation, docs). Rules deployed and pushed 2026-12-20, merged with D-524's spine.
- Checked: test:rules 1060/0, unit tests, all flows (86), all situations (138), the card type scenes, the live gallery, the
  stub evals (149 tasks; types-18 to 21 new, on `medium-alike`); the window (dark, light), a problem-like and a competitor-like
  card's panel and the matrix's setup looked at in the gallery.
- The agent's prompt is at its 4k limit: what types like a problem are is said in the map and by `query`, not in the prompt.
- The card types window's budget raised to 12 KB (the user's call); a workspace's stayed at 958 KB, 953.8 after the merge.

## Done (no workspace opened in the live app: built files in a ring, 2026-12-20)
- Found at the first step of testing media in the real app: every workspace said `Something went wrong drawing this page.`
  (`hi is not a function`, or `Cannot read properties of undefined (reading 'plane')` after a reload). In every build from
  c9e80c00 (media M4.2, 2026-12-19) on, so live from the first deploy after it.
- Why: rolldown put files shared by several later parts into the coach's own file, which then waited for files waiting for it.
  Nothing in our imports was wrong. CI was green: no check opens the build that is deployed; measure:loads' build has a part
  more (`flow hooks`), so its files are cut elsewhere and had no ring; flows, scenes and situations run the dev server.
- Fixed in vite.config.ts: shared files stay files of their own (`mergeCommonChunks: false`), the small ones gathered in `base`
  and `workspace-base`; a workspace 956.9 of 958 KB, the first load 163.0 of 165.
- Guarded: `check:bundle` refuses built files that wait for each other (before the deploy, in CI's build job); it refused the
  old build. Checked: each of the 103 built files opened alone in headless Chrome, and a workspace's code straight and after
  the workspaces page. measure:loads not run here (port 8080 taken), CI's does.

## Done (card types: the first paid runs and their fixes, D-525, 2026-12-20)
- evals/results 2026-12-20T10-52-09-483Z (21 tasks × 3, `claude-sonnet-5-5`, 11/21 every time) and T11-05-21-954Z (the ten that failed,
  again: 5/10 every time, 22/30 attempts); $2.25 with the first try. 387c45d5, then the blank table's rules.
- `src/agent/typeHints.ts` (what is said after a change), tests/unit/agentTypeHelp.test.ts; the rest in D-525.

## Done (media tested in the real app, part 1: pictures and links, 2026-12-20)
- Worked live: a picture pasted or dropped, a link read (title, picture, words), one undo step, `copy`, `read again`, `open`,
  addresses refused with why (localhost, inside, no such site, a PDF), a picture keeping its shape as it is resized, a PDF and a
  written document put on the canvas from Docs (a private one asks first). Not tried: a second person, a real clipboard.
- Every lesson's demo was black in the live app (`Firebase is not configured`): the demo's build lost the source's order.
  Fixed in vite.demo.config.ts (`strictExecutionOrder`); `check:scenes` plays the built demo now, not the dev server (c12338d7).
- Fixed, each with a failing test first (media 13, link.test.ts): a menu's head said `document · untitled document` for a
  picture or a link (`pieceWord`, its title); a new picture had bands, the spine not counted in its shape (`mediaSize`); a 404
  said the site couldn't be reached (`There is no page at that address.`, functions/src/link.ts); `[503]` after a refusal's
  words (`callFunction`); a failure standing at the foot hid what was done after it (`Toast`: a line under it).
- media 12 failed now and then (CI too): it pressed the confirm while it was still coming in cell by cell, so the press went
  behind it. The test waits for it now; 12 of 12 with the machine loaded.

## Done (side panels, their pages and the agent's box tested with the user, D-516, 2026-12-20 to 2026-12-22)
docs/specs/panels-test.md, parts 0–11, every result in its table. Found and fixed, each with its failing situation or flow
first: the finder under the columns (1bfd3c42); a card pressed with no panel open stepping the wrong way, first in what the
page measured (a288f3b3), then in what the screen paints (a947fba4: the view's glide takes the canvas's ride,
`takeTheRide` in sheet.ts; openedMiddle.situation.ts reads CDP screencast frames on a CPU 4 × slower); the orb over the
agent's box between two columns (78f70754, `orbTop` in boxPlace.ts). Picked by the user: the finder's page preview as its
newest rows (c3c698df), one icon catalog (D-528, 4bf36e81), the right column only what was opened (D-527), in a narrow
window the first column gives way (D-533, d6ed91e3, narrowColumns.situation.ts). CI's repeats mended (the situations'
`restingAt`, the icon catalog an entry for knip). Left: the glide still not one move on the user's screen though every
painted frame headless goes one way (the user: "önemli değil"); a real model's long job (step 7.4, not now). All pushed,
origin/main 6f9baa98 (2026-12-22).

## Done (the agent beside its panels, D-535, steps a–h, 2026-12-22 to 2026-12-23)
docs/specs/agent-live.md. a–d: 70dbfd52. e–h: what waits starts by itself, the watched panel lists what it has so far; a
chat's `about`, `made`, `told`; two eyes on cards (CardEyes.tsx); `@agent` in Talk, whose answer its person sends or not;
the message in Talk when it ends with the tab hidden; whom it works for (presence `agent`); the objection, the morning
note and "not now" (unprompted.ts, morning.ts). Checked on the dev stub: agentAlive.situation.ts (6), agentBox, agentChat,
agent-corner's flow, unit 1744, test:rules 1107/0 (run in a copy with Firestore on 8089: another program had 8080). Not
tried: a real model, two people in the real app. Found on the way: the demo's matrix and table cells
(src/demo/fixtures/pazar.ts) have no `id`, so in memory they all land on one document and the matrix looks empty.

## Done (media tested in the real app, parts 2–3 and most of 4, 2026-12-23 to 2026-12-25)
- Part 1's leftovers live 2026-12-22/23: D-534's island and media beside the canvas, D-529's W4 and Office files as a card
  (rules deployed), the side column in the address; budgets 689 and 978 KB (the user's call).
- Part 2 (sites, workspace `Sites, part 2`): found and fixed, each with its failing test first: a CodePen team's pen not
  a known embed (a779f90e); the canvas's shadow on the side column (EdgeColumn's `level`), another piece focused not
  swapping the column, the canvas's hand over it, a link card's `use it here`/`open` taking no click (1435f6ef, media 25
  and 26; live, CI green). Figma community pages aren't embeds (only design files); the user's own link not tried.
- Part 3 (video and sound, workspace `Video & audio, part 3`): links play in place, uploads, one player, one sound at a
  time, stops on leaving; Docs' `recording` word ran into the name, now `audio` (6a075b8c, media 27); flat recordings
  were the wrong microphone in Chrome, media 28 now checks a recording made in the app isn't silent; a recording left
  behind is offered again (the user asked for `go on`: planned, media.md §8d, way A). Safari and a phone not tried.
- Part 4: pins on a picture and at a recording's moment, `c`, none on a private item, crop and part, undo: all work.
  Writing out reached OpenAI, which refused the user's saved key (`invalid_api_key`, revoked); nothing spent. Found:
  comments attached per component in six places (docs/specs/comments.md, to build after the test), a crop that makes a
  piece taller covers its neighbour, a private item doesn't say why it has no comment, the part tool's look (media.md §8e).

## Done, recorded when state.md was cut (2026-12-27)
Facts from state.md (HEAD), decisions-log.md and git, kept here before state.md was cut. "Pushed" = on origin/main.
Local main was merged with origin on 2026-12-27 and is 27 commits ahead, not pushed. What the user still has to see
is in memory-bank/todo.md (T-xxx).

**One line per decision**
- D-301 (2026-10-29): the kanban called a deck on screen; c8054feb, pushed.
- D-303 (2026-10-29): a deck stuck to a plane filters to it, says nothing; 83e26745, 6810e26d, pushed.
- D-308 (2026-10-29): filters last only while their view is open; 6693f784, pushed.
- D-310 (2026-10-29): pieces drawn oldest first, newest on top; 44be99ac, checked headless (efa9b35b), pushed.
- D-332 (2026-11-01): a plane's grid marks are dots; f57e1a5d, pushed; RTDB rules deployed then (with D-331).
- D-342 (2026-11-01): light theme `#f3f3f3`, bolder glyphs in light; 3e3be683, pushed.
- D-348 (2026-11-01): HUD size and background strength in Settings → display (later replaced by D-417, D-385); 80832878, user checked it (8e25171b), pushed.
- D-357 (2026-11-02): canvases taught in the welcome and piece-made pages; 315482b0, pushed, live.
- D-363, D-365 (2026-11-04): few cards fill a plane; bigger piece names with a kind tab; 3c52b8e2, pushed. Left: T-035 (D-363's numbers), T-186.
- D-367 (2026-11-04): hiding a piece's inside by zoom: built and taken out the same day; nothing left in the code.
- D-372 (2026-11-05): names grow apart zoomed out; f0ff2ddd, pushed. Left: T-186.
- D-399 (2026-11-16/17): the logic group's twins one home each (agent/provider.ts, shapes.ts); 10bf386f, pushed.
- D-412 (2026-11-19): the shell: Talk, Tasks, Docs beside the canvas, full as the page; f3bc0247, 9f5c9bec, 360e07b1, pushed, deploy ok.
- D-421 (2026-11-19): light's ground dark, what stands on it in dark's colours; 534b48c2 … f793dbd2, pushed. Left: T-035.
- D-423 (2026-11-20): a place in the address; 1f1cb6c2, b5f953ce, pushed. Left: T-150.
- D-436 (2026-11-26): a card named in a Talk message; 40edc8fd, pushed, live. Left: T-190.
- D-437 (2026-11-26): a PDF read dark, the agent in the address; e9576d72, pushed, live.
- D-448 (2026-12-01): the app is noindex; ab11737d, robots.txt e09756af (2026-12-10), pushed.
- D-449 (2026-12-01): kit v0.5.6, the backdrop gives way on a slow machine; b7e621f4, pushed.
- D-450 (2026-12-01): kit v0.5.7, the favicon the colour cursor alone; 248d56bf, pushed.
- D-454, D-456 (2026-12-03): one button in three sizes; corners on one scale (D-456 later replaced by D-479); 8d703127, pushed; the user approved the before/after.
- D-457 (2026-12-03): a place as the page is the whole window; c5315d13 (with D-459), pushed, live.
- D-463 (2026-12-08): kit v0.16.0, first load 184.6 of 185 KB; in 0db2daae (with v0.17.0), pushed.
- D-481 (2026-12-15): workspaces page fixes, first visit "Ayna", no window for a new workspace, list in the middle; 03c3ed41, 557c78bf, 32fd5d24, 2a4fb9c8, pushed. Left: T-034.
- D-483 (2026-12-15): backdrop veil even in dark, none in light; no New workspace tile; e6f5b1a0, pushed.
- D-484 (2026-12-15): the greeting a light line every third opening; f3b7ed0b, pushed. Left: T-034 (read the lines).
- D-485 (2026-12-15): the right cards titled on paper; bbc2b0e2, pushed (later replaced by D-510's note).
- D-486 (2026-12-15): North Star's mark the kit's name, kit v0.18.5; 80d0ef05, pushed. Left: T-121.
- D-496 (2026-12-16): the workspace's HUD one paper column, the spine; a5c75fcf, a5f45791, a527b3f6, pushed and live 2026-12-17, CI green. Left: T-029, T-123.
- D-500 (2026-12-17): a piece's spine, steps 1–7 (124df0a7 … b3fa2777, bc268848, step 7 bb723180), pushed; budget 922 KB (user's call). Left: step 8, the user sees it: T-029.
- D-501 (2026-12-17): the mascot inked darker and heavier in light; 6ec7fc57, pushed. Left: T-035.
- D-507 (2026-12-17): the spine's North Star shows a back arrow; f44175e4, pushed. Left: T-029.
- D-509 (2026-12-18): Escape while typing one rule, a table cell's bar, a package's link handle; 7a81dfad, f519ff56, pushed.
- D-510 (2026-12-18): workspaces page's right column a margin note, North Star folds to its cursor; 5e5b6cd6, pushed (budget 689 KB, user's call). Left: T-034.
- D-511 (2026-12-18): on a phone a paper bar at the foot; Settings a page there; a workspace on a phone (a3ad153f, 2bc87a13); 61480f1c … d5a3e024, pushed. Left: the rest of the phone view, T-011.
- D-513 (2026-12-18): the piece spine graphite with a strip of colour, tools as squares, no fill; 81f78410, f335bdd2, 758720f0, pushed. Left: T-029.
- D-519 (2026-12-19): media M3, see below.
- D-520 (2026-12-19): the agent's chat without the terminal's leftovers, a plan said once; fe94989b, 9955073f, 2c3336e4, pushed, live. Left: a real model's plan not listed twice, T-030.

**Card types made by people, D-499 phases 1–4 (2026-12-17 to 2026-12-18).** Phase 1, the six as the Founder pack in
data (steps 1.1–1.8: 5afc41cd … 1fcca382); code asks the type, never its name. Phase 2, one `cards` collection: 2.1–2.4
(fed1371d … 87ee6333), the move script 2.7 run live by the user (9 workspaces, 240 cards), 2.5 a competitor's features
as `items` and new workspaces born moved (895507be; 245 rows moved live), 2.8 the old per-type path deleted (c86607bb,
44c6ec49, 6039eec6; functions and rules deployed 2026-12-18, `cardsIn` cleared from 11 live workspace docs). Phase 3,
the card types window and changing types: 3.2 window, 3.3 (9c1a8da9), 3.4, 3.5, 3.6, 3.1 (48de75ab), 3.7 (f0d0042b),
Settings → card types (f683137e); rules deployed 2026-12-17. Phase 4, holding cards: 4.1 (9f5f2280), 4.2 (a0dfa955),
4.3 (1d1c9833), 4.4 (0cfb80d5); rules deployed 2026-12-18; its review's fixes are above. All pushed. Budgets raised
along the way (the user's call). Left: T-012 (the windows' UI pass, renaming a choice), T-013, T-014.

**Catalyst, D-502 (2026-12-17).** `/business-model <site>` reads a company's site and lays out its business model,
making missing card types (93f5707b, 36d99912); `/business-ideas` (f5f94d8f); a workspace's own types' values in the
card panel (38e0d423); runbook docs/specs/catalyst-demo.md (04d2bf36). Pushed and live, rules deployed 2026-12-17.
Left: the user's runs on a Claude and an OpenAI model, T-027.

**Media M1, D-515 (2026-12-18).** M1.1 the `link` kind and the `media` piece (78ff01b5); M1.2 `lookLink` on the server
(274c7c79); M1.3 a link and a picture fill their piece, in part (7ed613e5); M1.4 paste and drop on the canvas
(f1a60ccb); M1.5 Docs, the lesson, the agent, situations (3d0a10ce). Rules and `lookLink` deployed 2026-12-18
(a8e0a25b), pushed. `scripts/move-media.mjs` run live 2026-12-25 (6 → 0); the old `document` piece gone (f68b9423),
pushed, Firestore rules deployed 2026-12-27.

**Media M2, D-518 (2026-12-18).** Sites and known embeds used in place, `use it`, the page in focus (a67aee70,
dad2097c, 7992ba92; a CodePen team's pen a779f90e, 2026-12-23). No deploy needed; pushed. Left: the user's own Figma
link, T-032.

**Media M3, D-519 (2026-12-19).** A video by its link plays where it stands (c5dcd617), recordings kept as documents,
played and made in the app (75e0a7ae, 9adc9e56, 183f8af5), situations (8fd3b4f4). Functions, Firestore and Storage rules
deployed 2026-12-19 (5d89d598), budgets 666 and 943 KB (the user's call), pushed. Left: Safari, Firefox and a phone's
microphone, T-032.

**Bundles and use cases, D-530 (2026-12-21).** Steps 1–6: types' signs in Çizgi (d2bcd940), the `+` menu's types as small
faces under their bundles (6ca029b7), a workspace says what it is for and shows only the six it uses (1bc4183e), use
cases in the card types window (47b8e611), on a new workspace's tile (37fe56b8), "bundle" on screen, lesson and
what's new (8c690953, 1a81cdc4). Rules deployed and pushed 2026-12-21 (47063bcd). Left: the user sees it; T-143, T-144.

**Cards that hold cards, D-531 (2026-12-22).** Steps 1–6: a holder's frame its own size, drawn or empty, `group as…`,
cards dragged in and out, resized from every side, the package lesson v3 (a26542e8 … d1f7705b). Rules deployed and
pushed 2026-12-22; budgets 682 and 968 KB (e355d31b, the user's call). Left: T-031, T-012.

**Cards that contain and count, D-536 (2026-12-23).** Steps 1–8: a type's stage, date and money fields, up to three
counts from other cards, parts and progress for any type, bundles saying where their cards are, the agent reading and
making them, every ability taught (46aed864 … dc918c3b); a review's faults fixed (up to 9811d12c, pushed). Rules deployed,
test:rules 1122/0, pushed 2026-12-23 (898bcae1); budgets 692, 985, card types window 14, packs 5 KB (the user's call).
Left: T-031 (seed in tests/flows/card-depth.flow.mjs).

**Bundles as data, D-538 phase 1 steps 1–6 (2026-12-25 to 2026-12-27).** Step 1 `choices` and `link` fields,
a filter by several (95b8c621); step 2 field groups (941029ce); step 3 any made type judged on must-haves (8512642e);
step 4 a list compared with another type (1a868c20); step 5 a made type's face finished, places, looks, wide cards
(e584dfe4); step 6 one rule for confidence and progress for every type (a planned card rests on the tested cards
linked to it and what they solve; the six's features and packages show how far along their parts and members are;
`what backs it` in every planned type's panel; no rule changes; unit tests, card-sure flow). Steps 2–5's rules
deployed 2026-12-27 (below). Merged with origin's D-537 on 2026-12-27 (35a510a2). Left: phases 2–5, T-001.

**Superseded on 2026-12-27, recorded here as built and pushed:** D-340 (the landing's layout; e1b86de5), D-343 (two
buttons and one HUD icon set; ce27990a), D-389 (the HUD on the rail while a panel docks; 7f33f357), D-393 (a piece's
console a pill, the threads two columns), D-405 (the threads new first, a HUD menu over a docked column; d3ac2435).
Their log entries say what replaced them.

**Deployed 2026-12-27 evening:** Firestore rules, indexes and RTDB rules with D-538 phase 1 steps 2–4 (`deploy:rules`,
from the merged main, test:rules 1147/0; Firebase's own 10 indexes kept). Budgets raised to 699 / 992 / 15 KB with
D-538's steps 1–5 (the user's call).


## Done (D-538 phase 2 steps 1–3, 2026-12-29)
Step 1 (3a06f9ed): the bundle format, its check, the four as JSON. Step 2 (82c386a6): installing and taking out,
recorded in `bundles/{id}` (rules written, test:rules 1157/0, not deployed). Step 3 (e9949434): Bundles' place (list,
map, a bundle's page, a type's pane sharing the card types window's body), lesson `bundles`. Checked: vitest 2108,
check:flows 147, check:situations 180, inventory, kit, tokens, repeats, gallery, lessons, measure:loads. check:bundle
refuses three budgets until the user says: the workspace 992.5/992, `bundles` new (23.4 KB), `bringing in` 9.0/8.
Budgets raised (the user's call): a workspace 993 KB, `bundles` 25 KB, bringing in 9.1 KB (da73d328). Step 4: the ways
in (a card's `edit its type…`, the `+`'s `more types…`, a new workspace opening beside Bundles); 9 flows and 4
situations moved from the window to Bundles' type pane; flows 147, situations 181, vitest 2108, check:bundle ok.
Step 5 (101f0081): the card types window, its door and parts, Settings' card types page (now `open Bundles`), the
use cases page, `keep` and bringing in gone; Made here's `+ new type`, the map's `edit links` (part `bundles: how
types link`, 6 KB), ⌘Z in Bundles, `back to Sell's` (put_type_back, bundles/back.ts; tests/unit/bundleBack.test.ts);
a new workspace writes its `bundles/` records (data/startWith.ts; a founder-only one opens even if that fails).
Scenes, flows (new helpers tests/flows/bundles.mjs) and situations moved to Bundles. Checked: vitest 2113, flows 147,
situations 175, inventory, kit, tokens, repeats, gallery, lessons, build, check:bundle (a workspace 990.1/993;
`bundles` 20, the window's 15 and bringing in's 9.1 gone). Left: the plane menu scrolls its last row into view ~1.2 s
late (kind-more's press missed); Bundles' map of links needs more than 960×600.
Step 6 (setups): a matrix's, table's or deck's template that names the six is Test an idea's setup, data in
founder.json (`setups`, src/bundles/setups.ts, held by checkBundle); the app keeps blank, every card, tasks,
priorities. The wizards, `start over` and the agent's `template` read `templatesFor` (installed bundles only; one of a
bundle not here refused, naming it: ops/setupTemplate.ts); a bundle's page lists `ready-made`. Only files with setups
are read where the ops load (SETUP_BUNDLES: all four had cost the workspaces page 2.3 KB); the server's agent carries
them (serverAgent test, functions' tsconfig reads JSON). Snapshots of every template unchanged with Test an idea.
Checked: vitest 2120, flows 148 (card-types-start: the + menu's matrix with and without it), situations 175, scenes
card-deck and priorities, inventory, kit, tokens, repeats (lowered), gallery, lessons, memory, build, build:functions,
check:bundle (right after 697.9/699, a workspace 991.3/993).
Step 7 (words): each bundle's `words` written (Test an idea: segment, pain, alternative, coverage, MVP; the others
three or four), checked by checkBundle; the app's glossary keeps the app's words (`card`, `matrix` no longer name the
six). Installed, they colour lessons (Pages, `terms`' `more`) and join the agent's map (`wordsOf`, given by the app's
and the server's turn), both through the part `bundles: their words` (4 KB): read from the map directly the files had
cost a workspace 3 KB (named JSON imports didn't help: Rollup keeps a module whole). Lesson `bundles` v5, release
`Words`, gallery `Pages: a bundle’s word`, flow bundle-words, two situations. The part lives in
views/workspace/bundles/words.parts.ts (src/bundles is pure; bundles.parts.ts would load with the lesson chip).
Checked: vitest 2129 (8 failed only under the full run's load, each passing alone), flows 149, situations 177,
inventory, kit, tokens, repeats, gallery, lessons, memory, build, build:functions, check:bundle (right after
698.7/699, a workspace 992.2/993, the part 4 KB), the gallery state in dark and light.
Step 8 (export and import): the file keeps the workspace's `uses` beside its name; the import makes the new workspace
with it. Before, every import came in testing an idea (createWorkspace without `uses`), Test an idea installed even
where it was taken out. The record already travelled (step 2); setups and words live in the files. Flow
bundle-words' import (fails with Test an idea on, checked), exportUses.test.ts, release `Brought in whole`. The part
`importing` is ~50 bytes over its 11 KB (it was just under): the user's call. Checked: vitest 2129, flows 149 (two
media flows timed out under the full run, all 29 media flows pass alone), build, check:bundle (but `importing`),
kit, tokens, repeats, gallery, lessons, memory.

**Phase 2's end (2026-12-30):** `importing` 11 → 11.1 KB (the user's call, e85bdeaf); test:rules 1157/0; Firestore
rules, indexes and RTDB deployed with `bundles/`; CI's build job on a clean `git archive` of HEAD passed (vitest 2129,
build, check:bundle); main pushed b426b1a9..e85bdeaf, the peer's e20a9ca1, 141edab9, 549fcecb with it.

## Done (D-538 phase 3, 2026-12-30)
**Skills in bundles, steps 1–3.** Step 1 (253865f9): a bundle's skills a file of their own (`<id>.skills.json`,
src/bundles/skills.ts, `checkSkills`); the loop given those of what's installed (`skillsOf`; the part `bundles: their
skills`, raw files only, so nothing splits off the workspace's code: a first try importing the agent's skills module
from it split 9 KB out of agentKeys and cost the workspace 2.7 KB); the map lists them; a bundle skill's tools beyond
reading limited to what it names (change, research, read_site, the web), refused at the call; the `/` menu, chip,
opening and a bundle's page list them. Step 2: Test an idea's eight moved into founder.skills.json, the app keeps
fourteen (prioritize with them). Step 3: stub evals the same as on e85bdeaf (149, 135, 14 unjudged, 0 failed, 459
steps), `--wrong` all failing; a real model waits for credit (T-025). Checked: vitest 2140, flows 151/152 (media 5 timed out in the full run; all 29 media
flows pass alone), bundle-skills failing with installed ignored (checked), situations 179, situations for the part, gallery screenshots dark and light. Budgets: workspace
992.3/993; the part 1.7/2 KB; `agent panel` 21 → 21.2 KB (the menu, the opening and the chip read the bundles'
skills; the user's call).
Pushed 2026-12-30 (e85bdeaf..0c6ae3d9, the clean-copy checks first): CI's nine jobs passed but repeats (`DOC` exported
and used nowhere else), fixed in 87cfaf07 (not pushed).

## Done (D-538 phase 4 step 1, 2026-12-30)
Phase 4 planned in five steps (founder-bundle.md §8, "Phase 4 in detail": what the six still do that a type as data
can't). The user, 2026-12-30: a type's plan chooses its fields (not a package given a priority); start with step 1.
Step 1, each part its own commit: the workspace's picture by colour (c6846a86: no `code` on a type; Test an idea's six
colours open to a stored type, kept, never offered new), a plan of some fields (25b4a974: `rated by` in the pane, the
agent's `plan` a list, lesson card-types v16, release `Rated by`), a type's letter, question, hint and the roles build
and group (683f5aa2), several values read as places (b43afb38). Rules: the new keys taken unchecked (a check, or a key
per field, failed R2's cost), the six's colours; test:rules 1158/0, not deployed (nothing writes them before step 3).
Checked: vitest 2147, tsc, tokens, kit, gallery, lessons, repeats; the pane's `rated by` in the gallery, dark.
Pushed 2026-12-30 (0c6ae3d9..1a747fcc): the clean copy first refused an unused export (BUNDLE_TONES) and three budgets
a few hundred bytes over; the roles' list moved into ownTypes.ts, budgets right after 699 → 699.4, a workspace 993 →
993.2, the bundles part 20 → 20.2 KB (the user's call).

## Done (D-538 phase 4 step 2, 2026-12-30)
Test an idea's six as data in src/bundles/founder.types.json (in founder.json they cost right after +1 KB: the setups,
the packs and the ops read the whole file there), held by `checkAppTypes`; sixAsData.test.ts reads them through
ownTypeDef beside the code, the fields alike and every other difference named (panel, `other links`, a link's own
word, a feature's and a package's foot). Nothing reads the file yet. Checked: vitest 2155, tsc, the checks; clean-copy
check:bundle right after 699.3/699.4, a workspace 993.1/993.2.
Step 2 pushed 2026-12-30 (1a747fcc..c99e7e4c) after CI's build had refused right after at 699.5 KB (its Linux build
~0.2 KB over a Mac's): right after 699.4 → 699.7 KB (the user's call).

## Done (D-538 phase 4 step 3, 2026-12-30)
Steps 3–5 re-ordered (founder-bundle.md §8): rules ahead, then the app (reads new, old as fallback; Founder's code
goes), then the move, idempotent. Step 3: a cardTypes doc may be one of the six (a person's library stays ct-…), a
tested one of the six's status may be in values. test:rules 1163/0, vitest 2155. Deploy asked.
Step 3 deployed (rules, indexes, RTDB) and pushed 2026-12-30 (c99e7e4c..9e2d9822), CI green.

## Done (D-538 phase 4 step 4.1, D-540, 2026-12-30)
The six's panels shown side by side on a port (.demo/six-panels: old from a worktree on 5180, new behind a dev-only
switch on 5179); the user took every difference. Then the six built from founder.types.json through ownTypeDef
(packs/founder.ts `founderPack()`), the panel's fields one way (a competitor's profile was blank), no second `+ idea`.
Checked: vitest 2155 (panels, feature foot, the six's fields snapshots), the checks, check:bundle first 164.1/165.

## Done (D-538 phase 4 step 4.2, 2026-12-30)
A tested card's status a field in values: written there by the door with the top one deleted, read from values else
the top. Shrunk to what step 5 needs (the old collections' shape in ops goes in 4.5). vitest 2156 (a new apply test).
Steps 4.1–4.2 pushed 2026-12-31 (9e2d9822..f1f5d9df, after an unused export the clean copy found), CI green.

## Done (D-538 phase 4 step 4.3a, 2026-12-31)
Installing Test an idea writes the six as cardTypes/{customer…} from their file (appTypeWrites, also a new
workspace's); the registry reads a workspace's six first (sixHere), never as its own (ownOnly). A real bug the test
caught: the cleaner dropped `bundle: 'founder'` (isBundleId now takes it). test:rules 1169/0 (each of the six whole).

## Done (D-538 phase 4 step 4.3b, 2026-12-31)
The six change their words and look in Bundles (the user's pick; fields and abilities after 4.5): update_card_type
takes a six's id, refuses the rest, writes a six without its doc whole on its first change; TypeBody's read part one
`TypeRead`. The six's writes moved to ops/appTypes.ts (packs part back under 5 KB). Budgets raised by the user:
bundles 20.4, a workspace 993.5 (measured 20.3, 993.3). Clean copy: tests 2162, every check passes.
CI on 93c6f017: `situations` red (the situation still said the six offer no edit); fixed in dd853f58. Lesson: run
`check:situations` before a push that changes what a screen offers; the clean-copy list didn't hold it.

## Done (D-538 phase 4 step 4.4, 2026-12-31)
A competitor's feature row keeps its match itself (`ours`), as any list's row; an old comparison's match is read into
it (featureRowsFrom) until the move; matching takes the old one off, scores kept; several rows may match one card
(featureMatches counts a pair once). Delete, merge, import, export, the agent's reads, retype and the evals follow.
A `matched by` row lost with 4.1 (a flag only the code six had) is back for any type. Rules: `ours` on a feature row
(test:rules 1171/0), deployed 2026-12-31, then pushed (ddc2746c; CI green on b9ec3832). Clean copy: tests 2166, every
check passes.

## Done (D-538 phase 4 step 4.5a, 2026-12-31, not pushed)
The ops write the six as any card (`cards/{id}`: type, title, body, values); their doc store holds them in `cards`,
read back through one memo (`readShape`) so an untouched card keeps its object. validate checks a six card in `cards`
by its type's cleaner and refuses keys it doesn't keep; the preview puts a removed card back from `cards`; a written
status takes the old top one away. The door (inCards) stays for the UI's writes until 4.5b. Tests 2166 pass.

## Done (D-538 phase 4 step 4.5b and c, 2026-12-31, not pushed)
b (52b21d21, ec56dc7c): every card read and written as kept (`cards`, values); the six's old storage names gone
(CARD_COLLECTION, TYPE_OF_COLLECTION, a type's collection/titleKey/notesKey/fixed); an export keeps every card in
`cards`, an older file's six read into it (toCardsDoc); isSixId and cardField where the six were asked apart; evals'
graders still say `problems`… by a card's type. c (6041c5a1): a workspace shows each of the six it holds as a type
or has cards of (`uses` only before step 4.3, until the move); founder.json lists no `app` (the six's file says whose
they are, `sixOf`); the `+` menu's heads and the map name bundles as Bundles does (Test an idea, Build and ship…);
delete_card_type refuses one of the six. Tests 2167 pass; on a clean copy tokens, kit, gallery, lessons, repeats,
inventory, lint, functions and build pass; check:bundle: nothing grew in 4.5c, the agent panel 21.207 KB over its
21.2 since 4.5a/b (7 bytes; the budget the user's call).

## Done (D-538 phase 4 step 4.5 pushed, step 5's script, 2026-12-31)
4.5 a–c pushed (b7892336); CI went red: the flows' seeds keep the six in old collections and flowSeed skipped
readBundle, so the import dropped them (fixed 45352024: sixInCards; check:flows 152 ok, measure:loads within, its docs
back to 141); check:bundle measured with CI's config over by ~0.2 KB (chunks split anew): budgets 699.8 and 993.7, the
agent panel 21.3 (the user's calls). Step 5's move script (4019ae6a, scripts/move-six.mjs, npm run test:move-six 9/9):
record and six per workspace that tests an idea, only types with cards elsewhere; a status into values; a row's match
from comparisons; dry unless --go, emulators unless --live, nobody in it, preconditions, a journal --back undoes.

## Done (D-538 phase 4 step 5: the move on live, 2027-01-01)
Dry run on live (the user ran it, as the Firebase CLI's login: auto mode refused it to me): 19 workspaces, 0 failed;
it showed the script kept the first of several comparisons on one row where the app shows the last (fixed 23a66beb,
`other match` counted apart; 85 in one workspace, taken away: the user's call). On a copy of live in the emulators
(7916 docs) the move read the same in the app, left nothing for a second run, and its journal undone gave every doc
back. On live: 18 workspaces, then the one someone was in (96+6 types, 16+1 records, 50+45 statuses, 162+4 matches,
85 other matches gone). Scripts for the user in .demo/scratch (move-six-dry-live, -copy-try, -live); journals in
.demo/move-six/.

## Done (D-538 phase 4 step 5: the old halves out, 2027-01-01, 842faa90)
A read-only count on live after the move (the user ran it): no status on top, no comparison's match, every card of the
six with its type doc. Then the rules take the six's cards as any type's (values loose, the app's), no status on top,
no `competitorFeatureId`; the app reads status and matches one way, shows the six only where held or with cards; an
import writes the six and Test an idea's record (an older file read the new way), the made-up world plants them. Found
by check:flows: Bundles' map drew the six twice since the move (duplicate React keys), a table's setup listed their
fields again; fixed. Checked: vitest 2163, test:rules 1170/0, check:flows, check:situations 179, build; check:bundle's
`importing` 11.2 over 11.1 (asked).
