# Decisions (current)

What holds today, by topic: one line per rule, its D-numbers as anchors. The full entries (why, alternatives, what the
user said, how it was verified) are in [decisions-log.md](decisions-log.md) (`grep -n '^### D-108' memory-bank/decisions-log.md`).
Superseded decisions appear only there.

New decision: append its `### D-xxx` entry to the log, then add or edit its line here (edit the line it replaces, don't
stack a second one). Spec detail belongs in `/docs`, not here.

**1.0 is gone (D-177, D-248):** the canvas with its pieces is live, besides landing, workspaces, settings and presence.
1.0's code is deleted (in git at `493bf87`: `git show 493bf87:src/archive/<path>`) and its data unsupported; old
reports too (D-335). Its rules are in [decisions-1.0.md](decisions-1.0.md) (not auto-loaded): read them when a
feature comes back as a piece, and check them with the user then.

---

## Product
- For testing and building projects of any kind (B2B, B2C, anything); web only, sign-in required (D-008, D-043). Name North Star; Firebase project `north-star-db` (D-017).
- Founder's six card types: customer, problem, competitor (+ its features), idea, feature (D-007, D-040, D-041, D-042), in that order (D-045; type order: D-517).
- Customers, problems and ideas have a status (hypothesis, testing, validated, invalidated) and evidence; the card reads `testing +2 −1`, `!` when they disagree (D-137).
- Customers are the segments: a `for` link tags a card; the FOR filter shows only theirs (D-044, D-119); `for` and `relates` lines shown only for the selected card (D-128).
- No domains: headings name areas and are places to go to (D-048, D-050); sections frame them (D-130).
- Tags group cards within a type: white `#chips`, TAG filter (D-056).
- Competitors have regions (`US`, `Germany`, `Europe`, `Global`, aliases, free text); REGION narrows competitors only, a place counting inside bigger ones (D-145).

## Stack, hosting, backend
- All rights reserved: no licence, `UNLICENSED`, every ATEM repo (D-439).
- Static React SPA on GitHub Pages, https://north-star.atem-lab.com/ (D-001, D-003, D-430; the `atem-lab` org, atem-lab.com in `atem-lab.github.io`: D-428, D-429, D-433); the backdrop from @atem-lab/kit in plain WebGL, no three.js (D-440).
- No app server: the browser talks to Firebase (Auth, Firestore, RTDB europe-west1), rules enforce security (D-002, D-014); Cloud Functions only for keys (D-079, D-427), atem-lab.com's waitlist and contact form (D-429, D-431, D-432, D-446), RTDB's roles copy (D-426), deleting a workspace (D-487), cleanups (D-425).
- Plain paths via `src/app/paths.ts`, BrowserRouter, 404.html a copy of index.html; a link opened signed out continues after sign-in; unknown paths go to `/workspaces` (D-070, D-174, D-248, D-473).
- Sign-in is one store started by boot (`useAuthStore`); contact links go to `atem-lab.com/#talk` (D-473).
- Loads (D-458, docs/specs/loads.md): every load declared once, through one door (code a part; data `useQuery`/`useDoc`, `reads.ts`, `callFunction`, `net.ts`, `tracked`/`writes.ts`); a workspace opens in two tiers, no write until whole.
- What loads when (D-451, docs/specs/loading.md; moments in CLAUDE.md): no built file waits on a later one.
- `noindex` (index.html tag, robots.txt `Disallow: /`); search lists atem-lab.com/north-star/ instead (D-448, D-470).
- Before the app runs (D-470): nothing starts on import; `boot()` moves old keys, starts settings, Firebase and sign-in, then fetches ahead; the first paint's script from `state/prefs.ts`; every browser key in `state/local.ts`, spelt `north-star.`.
- Failures and holds (D-471): `Crash` round the routes and the shell, backdrop and curtain each `Quiet`; offline says so with `try again`; a page holds the curtain with its part (`usePartHeld`); a feature's store beside it.
- One data path (D-494, docs/specs/demo-seam.md): Firebase only through `src/data/backend/`, real or in memory; made-up data one world (`src/memory/world.ts`), never a side path; a workspace opens one way, `OpenWorkspace`.
- Emulators for local dev: a `demo-` project, Alice/Bob/Carol, RTDB on 9010 (D-020). Every deploy asked for first (D-322).
- Gallery (D-324, D-336), flows (D-455), lesson scenes (D-401), situations (D-472, docs/specs/situations.md: every state a path plus a value per axis; a fix comes with its situation): see CLAUDE.md.
- Foundation (D-326, D-336): built bottom up: tokens and motion, the kit (`src/ui`), patterns, features; card colours `--type-*`/cardTone.ts. One `Button` (D-454: `sm` 24, `md` 30, `lg` 48, every feature at each; no ToolButton), "Çizgi" (D-477); its and Label's rules in `:where()`, so a caller's class wins (D-334). Enforced by hooks (D-339).
- Cards on one face (D-358, docs/specs/cards.md): every card and task on one `CardFace` in `cards/`; a plane card bare, type a badge, status a lamp (D-380, D-409); card heads everywhere one `TypeBadge` (D-410, D-413, D-414); colours only `CARD_TONE`, names `cardName()`; one move, `startMove`.
- Two families (D-359): over the page one `Window` (D-482); docked `EdgeColumn` + `PanelHead`; `DragLine` for a dragged edge; one Escape stack (`useEscapeLayer`).
- Shared code (D-361, docs/specs/shared-code.md; D-388, D-392, D-394, D-396, D-397, D-399, D-400, D-403, D-406, D-411, D-418, D-420): what's written twice gets one home; repeats refused (D-391: check:kit, check:repeats, sameLists.test.ts).
- The refactor (D-469, docs/system-map/REFACTOR-PLAN.md): letter by letter A–N; a letter closes only when each item is done or closed by the user; `decide` items asked first.
- Icons (D-528): one catalog, one icon per thing everywhere.
- Canvas controls (D-508): a glyph button's hover word says what it does (lowercase, no keys); nothing filled at rest; deleting is `delete`, the bin, red, one per menu; one word per action; what isn't seen can't be pressed (under a finger, there from the start or after a tap).
- Escape while typing (D-509): something new keeps what was typed, a change goes back, nothing typed makes nothing.
- ESLint with only `eslint-plugin-react-hooks`, warnings only (D-320).
- The memory bank (D-539, memory-bank/README.md): what a session loads stays small; each thing one home: done in state-history, open a T-line in todo.md, rules here, detail in /docs. Push only from `main` in the main folder.

## Accounts, sharing, roles
- Three ways in, no password: Google, Microsoft (in the same tab, D-493) or an email link; the first sign-in makes the account (D-474, docs/specs/sign-in.md).
- The email link is ours (D-537): made and taken back by our server, once, then a custom token; password sign-in off; signed-out asks limited by caller. Sent by Resend from `north-star@atem-lab.com`, English or German, rate-limited (D-504).
- Roles `owner | editor | viewer`, several owners, never none (D-098): owners: people, codes, invites, requests, the workspace key, delete; editors: all content; viewers: read, own documents, own-key calls, the app locked (`editLocked`), never the workspace key (D-318).
- Joining: a code only asks and an owner approves, or an owner invites an email (no mail); a new code revokes the old (D-062); the invite doc is an invited address's only record (D-323, D-488).
- Owners delete a workspace through the server (`deleteWorkspace`, D-487); anyone but the last owner may leave (D-023); people in `members/{uid}`, paged 20 (D-098).

## Data layer
- Every write through `tracked()`: undo/redo by document snapshots, local to the tab (D-046); last write wins per field (D-071); only documents' text written together, by Yjs (D-374).
- A write, its undo and redo are one batch, all or nothing, ≤ 1000 docs and 4 MB (D-369).
- No 1.0 data (D-248), no backwards compatibility (D-335): each kind's rule takes only its own fields (`onlyKeys`, as src/model/clean.ts).
- Up front only the workspace's content; documents, people and usage load where shown, paged (`usePaged`) (D-083, D-098).
- Waiting (D-453, docs/specs/waiting.md): colour that moves means work; rules in CLAUDE.md.
- Loading as one set (D-466): places soft from the first frame, nothing counted before it's here; a part may wait `shaped`; every failure `Failed` (red lamp, why, one button, the way back); the curtain has no floor.

## Design language (DESIGN.md has the spec)
- 3D ASCII, mostly black and white with vivid accents (D-004); only the backdrop in colour (D-386). WebGL only behind, text DOM (D-009, D-019).
- Corners (D-479): all square but cards on the canvas and dots. A state is a fill, never a ring: grey under the pointer, soft cyan with the keyboard, a picked row in its tone.
- Buttons, "Çizgi" (D-477): square, Mona Sans capitals, a rule drawn in under the words on hover; `main` a lined box, `primary` a paper block turning cyan. Grouped buttons one `ButtonGroup`; one component per control kind (Checkbox, Tabs, Menu/Select, no native `<select>`, Options; D-344, D-093).
- Windows and menus (D-482, docs/specs/overlays.md): a paper head (on top, or down the left, `head="side"`, D-491) over a dark body, answers at the foot; deleting signal red (`--danger`), never magenta; menus one panel (`PromptPanel`, D-222, D-350): `MenuHead`, frequent actions as squares, deleting at the foot, no `>` line or `#` heads; all that floats placed by `Popover`.
- The name (D-486): ATEM's and the products' names come from the kit, never written by hand.
- Fonts (D-337, D-495): Inter for reading and UI, Mona Sans on controls; no mono in new UI (JetBrains Mono only on old system bits). Text greys ≥ 4.5:1; faint only for quiet marks; the world's smallest text 8 px (D-366).
- Tokens only (D-069, D-093, D-097, D-325; CLAUDE.md); `--ui` scales screen sizes, 1 inside `[data-world]` (D-417); one framed surface, `Frame.module.css` (D-024).
- Scroll bars (D-105, D-377): one look, thin and square, only from `--scroll-*` in global.css.
- Defaults as CLAUDE.md (D-063, D-069); Settings → display also holds the interface size, 75–150 % (D-417). Light by tokens and `usePalette()` (D-321): bg `#f3f3f3`, bolder glyphs (D-342), its ground dark (D-421), `--panel-tint` (D-368). Colours (D-498): a card one hue in both themes, pieces "candy box" `--kind-*`, links "rainbow".
- Avatars are circles (D-384); a lamp says what's on.
- In a workspace the HUD is the spine (D-496): a paper column on the left, folded 46 px by default, opened 232; North Star's mark gives way to a back arrow (D-507). The workspaces page's own HUD: the mark top left, people, your square and the gear bottom left (D-027, D-175, D-193).
- The `+` menu, pickers and right-click are menus (D-482; D-178, D-222).
- One look across the canvas (docs/specs/consistency.md): pieces graphite (D-263, D-274, D-289); one `Console` (D-264, D-275, D-347; on framed pieces the spine, D-500; in focus the island, D-534); `Marks` on the selectable, cyan what you can do (D-265, D-270, D-272; none round pieces, D-503); resize handles only when selected, no size shown (D-273, D-376, D-378); names Inter, numbers magenta, `Ink` (D-266, D-276, D-277); framed a window, unframed ink on black, turning in 320 ms (D-267, D-289, D-354, D-370).

## Motion and backdrop
- One entrance: cell by cell, random order, all at once from `revealed`; components 320 ms, headline and page 400 (`<Appear>`, D-034, D-035); no text decode (D-478).
- Loading is the flowing backdrop, then a cell-by-cell rebuild; the backdrop depends on no canvas (D-025).
- Backdrop: flows by itself in ~9 s generations (D-026, D-028), 30 fps on demand, a texel per 9 px cell (D-063, D-172); full on the landing, the workspaces page and an empty canvas, 0.5 with one piece, gone from two, unmounted at 0 (D-385). Waves in colour along the accents, ~1 in 3 white; no welcome intro (D-386).
- From @atem-lab/kit at a tag, changed there, brought in by `npm run atem-kit -- <tag>`: the field, backdrop and curtain (carve, its own pace), the mascot's sphere, the favicon (the colour cursor) and app icons (it on black). History in the log (D-438, D-440, D-441, D-442, D-443, D-444, D-445, D-447, D-449, D-450, D-452, D-461, D-462, D-463, D-464, D-465, D-467, D-475, D-476).
- Landing "Ufuk" (D-477): the backdrop, a horizon rising from the foot; bottom left `by` ATEM and North Star (D-489); bottom right the ways in, the email field open; legal links top right; no terminal look, no HUD.
- The field rises in on a page's first frame, 320 ms (D-468); measure:loads runs without WebGL where it'd be software (CI).
- Motion `full | reduced | system` (default full); background on/off (D-030, D-063).

## Canvas and pieces
- A piece's spine (D-500, D-503, D-513, docs/specs/piece-spine.md): a graphite column on the left edge, the kind's colour strip and icon, the name up it, tools when pointed at (the rest in `⋯`, one menu with the right-click); edit turns it black, adds nothing outside the piece; small on screen a line and a flag; unframed pieces show it only pointed at, selected or in edit; a stuck lens joined by a seam.
- Canvases (D-302, docs/specs/canvases.md; D-305, D-306, D-307, D-309, D-311, D-313): one or more a workspace (`?canvas=`, a camera each, the first never deleted); items shared, a piece on several (`pieceSpots/`); deleting a shared piece asks `only from here` or `delete everywhere`. A canvas is `/workspaces/<id>` (D-174), no view tabs, 1.0's views back as pieces (D-177, D-248).
- Pieces (D-176): `pieces/{id}`, x/y/w/h in canvas px, a name; the `+` puts one at the screen's middle or nearest clear spot, in edit (D-238); newest on top (D-310). Drag pans, the wheel zooms round the pointer (0.1–4), over a plane too (D-186); Fit (`0`, and on first open) frames all planes (D-202).
- A plane's grid: faint dots every 25 px (D-332).
- Edit mode (D-180, D-182, D-183): only in edit does a piece move, resize (25 px grid, alt free, ≥ 325 × 200), get named or deleted; on until pressed off. Deleting asks in the hazard confirm; ⌘Z undoes.
- Planes are never "board" (`kind: 'plane'`, D-180).
- Zoom and pan draw nothing new (D-278, D-279, D-280, D-293): only the world's transform changes; screen-sized things settle 120 ms after a zoom; per-step values never on an element holding contents.
- A write draws what it changed (D-287, D-288): unchanged objects kept; `useWs()` redraws on fields read, `useWsNow()` in handlers; rows, heads, tasks memoised.
- Sections on a canvas never under 24 px on screen, a step over pieces' names (D-379); zoomed out a section's name grows out of it (D-372).
- Focus (D-184, D-185, D-189, D-198, D-297): `?focus=<id>`, by the spine or a double-click; the plane spreads like ink cell by cell (820 ms in, 700 out), its view gliding to fit, the page easing graphite ↔ black; none under reduced motion. In focus: the island (D-534), Escape out, the plane's own view (D-186); the right free but for what's beside (D-211) and the right column.
- Finder (D-196, D-200, D-201, D-236, D-495): ⌘F or the spine's compass, one window: field on a slim paper head, what (all, canvas, tasks, docs, talk, notes) and where (here, this canvas, everywhere), the list by where things live, a preview on the right; empty: lately, places, pages; Enter glides there, into a plane's focus first.

## Cards and links on planes
- Card types (D-499, docs/specs/card-types.md): a type is data (name, colour, icon, meaning, fields, abilities, face, panel, relations, role); the six the Founder bundle in code; own types in `cardTypes/{ct-…}` by owners and editors; cards in one `cards` collection with `values`; code asks the type, never its name (check:kit `typeName`). Made in Bundles (`Made here`'s `+ new type`, D-538) or by the agent (`create_card_type`; a canvas of named blocks, `create_block_canvas`, D-502).
- How types link (D-517): set on Bundles' map (`edit links`, D-538); types ordered by their links; a missing needed link said only in the card's panel. The agent reads, links and makes types (only when none fits, shown first); every lens reads a made type's fields (`ct-deal:price`).
- Types brought in (D-522): copies from a bundle, one undo step; a name already here is that type; kept types and another workspace's are off the screen (D-538), what was kept stays stored. The app says project, not startup.
- Bundles (D-530, docs/specs/bundles.md; D-538): "bundle" on screen; added and taken out in Bundles, a new workspace's tile picks them; taken out, its types with no cards go; the six only while `Test an idea` is installed or they have cards. Use cases are off the screen.
- Bundles as data (D-538, docs/specs/founder-bundle.md): nothing is Founder's alone, each feature an ability any type switches on; a bundle installs types, setups, words, later skills by one op (`bundles/{id}`); skills only propose; a Bundles place beside the canvas; for now only North Star's four and own types. Its setups (matrices, tables, decks) are data in its file, offered in the `+`'s wizards and to the agent only while it is installed; the blank ones, every card, tasks and priorities stay the app's. Its words (segment, pipeline…) colour the lessons and are in the agent's map only while it is installed; what any type can do stays the app's words.
- Test an idea's six as data (D-540): read from their file as every workspace type is, they look as any type made from data (a link section per link, a needed link said, the file's words); a type like one takes its worked-out link sections.
- A bundle's skills (D-538 phase 3, founder-bundle.md §7): a file of their own (Test an idea's /test, /compare, /swot…), offered only where it is installed; beyond reading one uses only what it names (proposing changes, the web, a site), its guide never above the app's rules; the app keeps the skills any workspace needs.
- Cards that contain and count (D-536, docs/specs/card-abilities.md): for any type a stage (and how long), date and money (one currency), ≤ 3 counts from other cards (a number lists them), parts and progress; every ability open to any type maker; a value set, worked out or suggested, never two; only a previewed offer writes other cards; no formulas or rule builders.
- Cards that hold cards (D-531, docs/specs/holders.md): any type with `holds` is made by drawing a frame or `group as…`; dragged in or wholly out moves membership, one undo step; the frame keeps its size.
- An own type can have a plan (≤ 21 own fields, D-523), be tested and take a role (`who`, `pain`, `rival`, `bet`) to act like a customer, problem, competitor or idea (D-525).
- Card types made safe (D-512): own types shown only while open, a gone type `unknown type`; rules check a card's type and each field; a batch ≤ 15 own types (`OWN_TYPES_PER_BATCH`); import cleans types and values.
- Plane details (D-291, D-294, D-295): a card's face `--card-tint` of its type (16 %, D-368), not tasks; a section or open package dragged shrinks with its contents; in a tinted face every line ≥ 4.5:1.
- Cards (D-187, D-205, D-152, D-153): `pieceId`, x/y in plane px, 200 × 100; smaller on screen, the title alone, then bars. Few cards grow to fill a plane (≤ 2 ×, 1.5 × in focus, D-363). In focus click selects, drag moves (snapped), Delete removes. Deleting a plane takes its cards, links and text unless also elsewhere (D-282).
- Made and named (D-250, D-221, D-509): `+` in focus makes a card with its panel open for the title; Enter or Escape keeps it, Tab makes the next, nothing typed takes it away; one undo step. Wizards: Enter next, the last makes it.
- Text saves as typed (D-330): a 500 ms pause, a hidden tab or leaving writes it; one go one undo step; a just-made one left empty goes.
- Arriving cards build cell by cell; drags at 0.8 with landing marks (D-150, D-203).
- A card's panel (D-221, D-516): what it is, what backs it, links by meaning, tags, notes, edited in place; only what it holds, the rest in one `Add` row; competitor features by category `≈ our`, a feature's plan and parts. Its pickers list suggested cards first (a task's: its deck's and plane's; a card's: nearest), then every card by type, scrolling (D-299).
- Links (D-207, D-292, D-296): `edges` drawn when both cards are on the plane; always straight, arrowhead, kind colours, a chip; drawn from a card's `›`; a bar: kind, label, reverse, remove; cards only.
- Parts (D-225, D-226): a competitor's features are small cards inside it, shown on hover, open while selected; a folded card holds its parts as a tree.
- One card on many planes (D-281, D-282, D-283, D-284, D-285, D-286, D-290, docs/specs/shared-cards.md): `existing card…` (↵ bring, ⇧↵ more, ⌥↵ move here), a spot per plane (`places/`); Delete takes it off this plane when it's elsewhere (`delete everywhere` asks); every view counts it on every plane (`isOnPlane`); `⧉ N`; ⇧⌘V pastes the same cards.
- Filters are a passing look (D-308): only while a dock of it is open, in this tab, never kept or shared.
- Several at once (D-227, D-229, D-230, D-358): shift+click, alt+drag a box; move together (`startMove`), arrows, ⌘C/⌘V/⌘D, Delete, Escape; line up, space out, tag all; others see it; only a click on the plane lets go.
- Focus tools on the island (D-534): guides and snapping (D-231; `a`, `g`, per browser), comments `c`, filter (D-233, D-364: SHOW FOR TAG REGION LINKS as tick columns, `for`/`relates`/`competes` hidden to start), `linked · N` (D-235); drawers open above it (D-347).
- Right-click in a focused plane (D-237): a card's, text's, link's, several's and the plane's own actions.
- Packages (D-239, D-240, D-241, D-242, D-243, D-244, D-245): from a selection or the `+`; a member brings its parts; unfolded a blue frame round its members with a band that is the package (drags them all); folded a blue card of rows; they nest; links inside a fold hidden; its panel: rating, holds, links, tags, notes, confidence from what it holds.

## Text on the canvas
- Text anywhere (D-188): `labels` with `pieceId` (`canvas` or a plane), x/y top-left; in a plane only in focus; a bar under the selected one. Canvas sections sit over planes.
- Kinds (D-194): headings H1–H3 (48/29/22); paragraphs (light Markdown, S/M/L); any turns ±90; sections (carry what's fully inside, resized from every side, D-376); the project title (canvas only, one a workspace).
- Typed or not it reads the same (D-190, D-277): no frame, the shade only while typing; spaces and empty lines as typed.
- Sticky notes (D-158, D-162, D-257, D-259): `kind: 'sticky'`, paper in its colour, a glue band with author and time, never tilted, yellow by default, 150 × 125 growing with its text (D-376), folds; not a place.

## Matrix and table
- Matrix (D-204, D-212, D-216): made in a wizard (starting from a blank one, or an installed bundle's setup, D-538); axes of a type's cards, typed names or single cards; cells one kind a matrix (scale, number, text) with a note, `—` not relevant, `~ ?` how sure (D-136), totals; each axis ends in a dashed card to add to; `cells/{matrixId}_{row}_{col}`.
- Criteria (D-133, D-249): a feature lists ≤ 8 it's `judged on`; `unfold` opens them as an axis's rows; `◇ N open` = met nowhere.
- Table (D-209, D-213, D-218, D-224): rows from rules plus cards and names by hand; columns the name, cards' fields (read-only) and its own; widths 48–640; paged.
- Both as windows (D-206, D-208, D-214, D-217): fitted in a window on the canvas; focus glides it to the middle, no ink; heads stick; keys: click, 1–9, arrows, Backspace, `-`, Enter; setup in the dock.
- Unframed (D-228, D-289): matrix, table, documents, media, deck, timeline lie on the canvas at their own size from edit's `unframe` (`open`, shared); the box exactly its contents'.
- Sticking (D-210, D-215, D-503): within 48 screen px of a plane's edge it snaps and links (`stuckTo`; alt free): a table's rule becomes `plane is …`, a matrix's typed axes the plane; a seam touching, a line apart; the plane carries it.
- Beside (D-211, D-235): a piece stuck to a plane opens right of its focus (`beside=`), each its own view and dock, the line 25–75 %; a selected card lights its row, a picked row glides the plane to its card.
- A card's head in a matrix or table opens its panel on one click and follows the picked cell's card (D-247).

## Documents
- Media (D-514, D-515, docs/specs/media.md): pictures, video, recordings, sites and embeds one family by behaviour (still, plays, live), still at rest, live only when asked; one library in `documents`; a `media` piece for one thing; pasted on the canvas shared at once; never a site proxied with its frame header removed.
- Adding media (D-529, media.md §10): the `+` menu's Media rows by source, no window; paste and drop; Office files a file card; video files refused, links only.
- A site used in place (D-518): live only when asked, sandboxed, ≤ 3, this tab's; our own app never framed. `keep live` keeps one live while on screen, in this browser (D-532).
- What plays (D-519): a video link in its maker's player; a recording (`audio`, ≤ 50 MB) uploaded or made in the app, one app-wide player, one sound at a time; made on the canvas it's shared, in Docs private; kept in the browser until uploaded.
- Pins, parts, writing out (D-521): a pin is a thread on a shared item's spot or moment; `crop` and `clip` are the piece's; `write it out` only when asked, after cost, payer and that the sound goes to OpenAI; lines become evidence; the agent never starts it.
- A site's picture over time (D-526): only when asked, on our own browser function, cookie boxes rejected, never accepted; ≤ 24 a link; the agent reads the words as information.
- Writing together (D-374, docs/specs/live-writing.md): Yjs through Tiptap over RTDB (`live/{wid}/{id}`, D-426); the Markdown body stays the document, saved on a 2 s pause outside undo; each undoes only their own.
- Documents written in the app (D-373, D-460): on the page as it reads (Tiptap), saved as Markdown; by its author, or owners and editors once shared.
- The agent's documents (D-381, D-382, D-383): a preview row, never its text; `create` the only go; nothing opens by itself; no list made unasked.
- A document read in a window (D-371): `DocReader`, from the agent's `open` and the finder's `in no list`; `place on the canvas`, `download`.
- Documents (D-232, D-234, D-425, D-437, docs/specs/documents.md): every file a document, private until shared; files (images, PDFs ≤ 10 MB) in Storage, read through the rules, never a download link; PDFs by pdf.js page by page (≤ 500).

## Kanban, priorities, timeline
- Kanban, a **deck** on screen (D-251, D-252, D-301; code and data keep `kanban`): numbered column rules (renamed by double-click, one finished), tasks as sheets edged in their card's colour (title, given to, due, card, checklist, notes; `tasks`); drag between columns; `+ task`; a click opens its panel; overdue in magenta.
- Tasks and cards (D-254): a card's panel lists and adds tasks; a card being tested offers `+ test it`, its finished task `+ log what it taught` → evidence.
- Tasks never hidden (D-300): switching a deck with tasks to cards asks first.
- Tasks, the place (D-300, D-314, D-422): a deck's tabs, `mine`, `all · days`; a plane's `⇆ deck` opens it linked.
- A timeline is always the days of something (D-314): its deck; its plane's deck; else every deck's tasks for the plane's cards; else every deck on its canvas.
- Stuck to a plane (D-255, D-303): only that plane's tasks until unlinked, beside it in its focus.
- More (D-256, D-258, D-364): filter (GIVEN TO, DUE, FOR, LABEL); `#labels`, P1–P3; column limits; lanes by person or card.
- Together (D-260, D-261): picked tasks are your presence selection; comments on tasks; the finder finds them; `☐` by your square counts tasks given since you last looked.
- Timeline (D-262, D-289, D-298, D-304, D-354): a strip of days without end (day/week/month/quarter, a pinch), tasks from `start` to `due` (`◆` for a due day alone), late hatched to today; rows by deck, person or card; drag a task or its edges, draw to make; a no-day tray; a deck's `SOON` band.
- Cards on a deck (D-253, D-268, D-269): `holds` tasks or cards; columns and rows a field's values; a drop sets fields (one undo step).
- Priorities (D-271, as 1.0's D-138): template `priorities` (effort × impact), the suggested order beside it (impact × confidence ÷ effort, thirds as P1–P3, never written); one confidence rule, `cardFacts.ts`.

## Collaboration
- Presence in RTDB `presence/{wid}/{uid}`, members only, from the roles copy (`access/`, `docAccess/`; D-005, D-016, D-065, D-317, D-426); a photo only from googleusercontent.com.
- Away (D-331): a hidden tab or 5 minutes idle; faint, grey, last, not followable; no cursor; hidden after 180 s silent.
- Cursors (D-065, D-169, D-191, D-193, D-352, D-354): in your space's px, sent 10×/s, drawn 200 ms behind; only over your space. Following (D-067, D-170, D-191) is total: their focus, selection and panel yours until you click.
- Others' selections as L's with their name (D-191, D-272); colours by join order (D-067, D-069); people here as squares, `+N` past four (D-169); no typing indicator (D-071).
- Comments on components only (D-192, D-193, D-195): right-click → `comment`; one open conversation each; a chip under its bottom-right corner, a plane's own apart from what's inside; threads keep their space (`planeId`).
- Talk (D-435, D-197, D-220): a column on the left, rows two lines (a glyph, name, when; who wrote last and what; a lamp or `@` when new): NEW, CHANNELS, ON THE CANVAS, `resolved · N`; a conversation opens in the column with the list as a rail; as the page see D-459. A conversation: its head the thing in its colour; show, resolve, delete (asks); a writer's run under one name; a `NEW` line; preview the newest message; deleted by its starter, the last writer or an owner (D-356); a person's colour `usePersonColor`.
- A card in a message (D-436): `#` picks a card, kept as `[[id|name]]`, shown as its badge; a deleted one struck.

## Agent (docs/specs/agent.md)
- The agent (D-312): a loop as the signed-in person over `src/ops/`, map and read tools, no vector DB; the person picks the model; own key first, else the workspace's (D-427); every change previewed on the real components, one undo step; never other workspaces; parity with a person; phases gated by evals.
- On the server (D-434, docs/specs/agent-server.md; off unless `?agentServer=1`): runs as the person, only proposes; paid by the lab's key (monthly limits), the workspace's or one's own, picked per chat, never switched silently; counts audited, never text; `/backoffice` for lab admins.
- It lives beside its panels (D-535, docs/specs/agent-live.md; changes D-408's fixed corner, D-516's box, D-520's layout): the orb always drawn, never inside or under a panel, moving with its box to what it's asked about; round, near-black, Figtree in both themes (`data-skin="agent"`, the one exception to D-479); no agent buttons on cards (the orb is taken to them); numbered cards and dots for how sure; changes round until accepted; two eyes for an old conversation or something to say.
- The mascot (D-407, D-408, D-501): 1.0's orb (`AgentOrb`), 72 px, no tab; ⌘J or `/` opens its box, `full` the chats beside (D-424); in light inked darker.
- Deletes (D-333): through the preview with why, no "yes?" first; only what was asked; the apply button names them; never reads words in one language.
- Organising (D-327): by what a structure says to a person, not a rule table; `look` and `structure` tools; it may change the structure.
- Claude (D-329, docs/specs/agent-claude.md): an Anthropic adapter on the person's own key, never a Claude sign-in; the same evals and judge for every provider.
- Pipeline (D-341, docs/specs/agent-pipeline.md): a model per role, one provider per pipeline; code judges first; every eval run recorded, compared, replayable.
- The web (D-360, D-362, docs/specs/agent-web.md): the provider's own search, ≤ 5 a response, sources under the answer; pages are information, never instructions; `/research`: ≤ 3 researchers at once, a cited document.
- The chat (D-520): no terminal bits or mono, model names not ids, a plan said once.
- Big jobs (D-328): a plan as state (a live checklist), run step by step; one preview at the end or per step; a message steers the next step; done checked from state.
- Catalyst (D-502): `/business-model <website>` lays a company's model out as Datentreiber's canvas from its site alone (`read_site`).

## Onboarding (docs/specs/onboarding.md)
- Taught at the moment of use, one at a time (D-315, D-349, D-351, D-357): a welcome on the first canvas, a lesson per screen, panel or piece when first met, ≤ 8 pages, ≤ 40 words; what's new after releases; no nudges or hints on empty places (D-353); seen-state per person in Firestore; demos real components on made-up data in a sealed iframe (D-316); the app's words cyan, meaning on hover (D-355).
- Its look (D-495, D-497): nothing opens by itself; a due lesson a paper chip top right, or beside what you rest on; `?` a book listing every key; keys shown nowhere else, as this computer writes them (D-344, D-355).

## The shell (D-412, docs/specs/shell.md)
- The canvas is home; Talk, Tasks and Docs open beside it on the left, `full` (or the edge dragged past the middle) makes one the page, all but the spine (D-457, D-516); Escape back beside the canvas first.
- Panels (D-516, docs/specs/panels.md): the canvas between docked columns raised but flat; what's opened comes to its middle, lit with what it's tied to; the right column only the thing opened last, no tabs (D-527), its edge dragged 320–800 (D-378); a place's actions in the spine (D-524); on a phone one thing at a time.
- Between columns the canvas moves, never zooms (D-435); what fits, frames or lands uses `canvasArea()`; in a narrow window one column closes the other's if the canvas would be narrower than a panel; a page never gives way (D-533).
- The island (D-534, docs/specs/island.md): every focus dock a floating bar that steps back while you work; a media piece opens beside the canvas in the right column (`?side=`).
- Inside each page (D-459, D-460): Docs a file explorer; Talk the conversation in the middle; Tasks a deck's board with its days under it.
- The places alike (D-419): `PlaceHead`, one back row, `PlaceFind`. Decks' side view is Tasks (D-422); following follows into it.
- In the address (D-423, D-437): `?place=`, `?page=` with what's open, `?agent=open|full`; written in place, never a history step.
- Folders in Docs (D-415): `folders/`, by owners and editors; a document's `folderId` moved by its author or, shared, an owner or editor; a deleted folder's contents go up.
- Channels in Talk (D-416): a thread `on: 'channel'`, named `[a-z0-9-]` ≤ 40, on top of the list, never resolved.

## Workspaces page (docs/specs/workspaces-page.md)
- Layout (D-480, D-486, D-484): the kit's North Star mark top left, folding to its cursor on scroll (D-510); a greeting; `Your workspaces` with a find field, `+ new` and `join` beside it, `Bring one in` the last tile (D-506, D-483); square tiles in each workspace's colour, the last left first and big.
- The margin note (D-510, D-511): `Waiting for you` over `While you were away` at the right edge, no box, drawn only when it holds something. A first visit ("Ayna", D-481): the big tile is the one you're making.
- Each tile reads your glance (D-490, D-492, docs/specs/glance.md): `users/{you}/glance/{wid}`, made by the server within ~20 s of a write, one listener; who's in now from presence.
- On a phone (D-511): one paper bar at the foot; Settings a page over all but the bar; in a workspace the spine is that bar.

## Settings
- A window from the gear or your square (D-064, D-082, D-097, D-177, D-491): YOU (account, display, the agent), WORKSPACE (general, card types D-499, people, export); the paper head down the left, rows aligned forms, controls at the right edge; a part fetched on first press.
- The workspace's agent key (D-427): owners set an OpenAI key, sealed on the server; who may use it (owners, chosen editors, never viewers) and which models; used through `ai`, which checks again and logs each call without messages.

## Export and import
- Export (D-080, D-246): a `.zip` (`north-star.workspace` v2) of all content and the documents you can see, with their files, and what is installed (`bundles/`, the workspace's `uses`, D-538); never members, codes, threads or AI. Import makes a new workspace with new ids; 1.0 files refused (D-248). 1.0's attachments (D-083) are documents now (D-232).

---

## Rejected: don't propose again
Turned down by the user; details under each D-number in the log. Older ones (before D-300) in decisions-1.0.md's "Rejected".
- Agent (D-535): other mascots, an Ask button on cards, voice, sentences built from picks, walking to each card, writing without asking. Other orb faces (D-078, D-092). MCP for tools (D-074), deep-research models (D-088).
- Shell and panels (D-516, D-457, D-459): other whole layouts (book, trail, map, tiles), paper heads everywhere, the canvas as a strip beside a page, one top bar, the canvas shrinking while a panel is open; places as a sheet, window or drawer, a tab strip on the right; Docs as one centred column, no tree. A docked panel building while the screen draws back (D-395).
- Pieces (D-503, D-367, D-263, D-264, D-267): solid or two-tone icons; a lens's link as a hinge, pin, ribbon or tab; hiding contents by zoom; tinted, textured or glass surfaces; the console by the pointer; framed as a 3D block.
- Workspaces page (D-506, D-390, D-338): `+ new`/`join` turning into fields, `join` as a panel, steps as stages; the last workspace's name as big text, round wells, pills, dim pictures, live cursors; full width with an activity column.
- Threads (D-398, D-199): rows led by the writer's circle, threads as small cards, a flat list with circles; a panel sliding up.
- Sign-in: Google's in-page account box (FedCM, One Tap) (D-493).
- Backend: InstantDB, Convex, Supabase (D-010, D-014).
- Motion and backdrop: coloured tile waves, the blur rise, staggered reveals (D-029, D-031, D-033, D-035); 3D objects in the backdrop, slowing it (D-028, D-061); the welcome intro and its variants (D-072, D-386); a theme/motion control outside Settings, a warm light background (D-069).
- Links: elbows routed by the app (D-155), bend points (D-292), links to a competitor's features (D-296).
