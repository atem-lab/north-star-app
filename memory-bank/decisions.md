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
- Startup-ideation workspace for any kind of startup (B2B, B2C, anything); web only, sign-in required (D-008, D-043).
  Name North Star; Firebase project `north-star-db` (D-017).
- Card types: customer, problem, competitor (+ its features), idea, feature (D-007, D-040, D-041, D-042); chain order
  everywhere customers → problems → competitors → ideas → features (D-045).
- Customers, problems and ideas have a status (hypothesis, testing, validated, invalidated) and evidence (kind, text,
  supports/contradicts, source, date, link); the card reads `testing +2 −1`, `!` when they disagree (D-137).
- Customers are the segments: a `for` link tags a card with a customer; the FOR filter shows only theirs (D-044, D-119);
  `for` and `relates` lines are hidden by default, shown for the selected card (D-128).
- No domains: headings name areas and are places to go to (D-048, D-050); sections frame them (D-130).
- Tags group cards within a type, competitors too: white `#chips`, TAG filter (D-056).
- Competitors have regions (`US`, `Germany`, `Europe`, `Global`; known names + aliases, free text allowed), first on the
  card's meta line; the REGION filter narrows competitors only, a place counting inside the bigger ones (D-145).

## Stack, hosting, backend
- All rights reserved (D-439): LICENSE grants no licence, package.json `UNLICENSED`; the same in every ATEM repo.
- Static React SPA on GitHub Pages, deployed by Actions, at https://north-star.atem-lab.com/ (D-430; the repo in the `atem-lab` org, whose site repo `atem-lab.github.io` holds atem-lab.com, D-428, D-429: the name `atem` typed with a block cursor, a row a product, North Star's product page told by scrolling, the legal pages, D-433); the backdrop from @atem-lab/kit in plain WebGL (D-440, replacing three.js via @react-three/fiber, D-001, D-003).
- No app server: the browser talks to Firebase directly (Auth, Firestore, RTDB europe-west1); rules enforce security
  (D-002, D-014). The only server code: Cloud Functions (Blaze since 2026-11-23): the workspace key (D-079, D-427), atem-lab.com's waitlist (`joinWaitlist`, D-429; `tellWaitlist` emails the lab, D-431; confirmed by email, the contact form, deleting an account, the legal links: D-432; the page's language kept, answers and the confirmation in German for `/de/`: D-446), RTDB's copy of
  who may do what (D-426), deleting a workspace (`deleteWorkspace`, D-487), cleanups (a deleted workspace's data and files, documents' files no summary points to, D-425).
- Plain paths (`/workspaces/<id>`, `?focus=<id>`, `beside=`), BrowserRouter, index.html copied to 404.html; signing out
  goes to `/`; a link opened signed out continues after sign-in (a reload keeps it; not the page someone signed out
  from); `/workspaces/<id>/<more>` is the workspace, another unknown path `/workspaces` keeping only `release` and
  `agentServer`; paths only via `src/app/paths.ts` (D-070, D-174, D-248, D-473).
- Sign-in is one store, one listener, started by boot (`useAuthStore`, D-473). Contact links go to the site's form,
  `atem-lab.com/#talk` (`?topic=report#talk` to report, D-473).
- Loads (D-458, docs/specs/loads.md; steps 1 to 4 of 5 built: code that comes later is a part, `src/state/part.ts`, declared in a `*.parts.ts` file, the only files that may write `import()`, drawn with `PartView`; what it shows while it comes and when it fails declared with it and listed in the gallery; check:bundle a budget for each later moment and part; no `Suspense` or `lazy` in the app; a live read is a source, `src/data/live.ts`: one listener and one answer per key under `useQuery` and `useDoc`, a read outside the hooks only through `src/data/reads.ts` (check:kit's `rawRead`, at 0), a server function only through `callFunction`, a `fetch` only through `src/state/net.ts` (`rawFetch`, at 0), a write through `tracked` or `src/data/writes.ts` (`rawWrite`, at 0); the measure in CI's own job; a workspace never opens on part of itself; it opens in two tiers, the frame the curtain waits for and the fill after, and nothing writes before it is whole, `src/state/whole.ts`): one system for everything that loads, code and data. A load is declared once and used through one door, saying its moment, what waits for it, whether it is asked for ahead and what a failure shows: parts for code, sources for data; a workspace in tiers; reading may be partial, writing never is (a write waits for the whole workspace). Measured where it is done: `src/state/loads.ts` (dev and the measure's build only), `npm run measure:loads` on seeded workspaces, counts held by scripts/loads-baseline.json (only shrinks), times printed. Until its later steps are built, D-451 below is how things load.
- What loads when (D-451, docs/specs/loading.md): first (the landing, the session check: `data/firebase.ts` is the app and Auth only), right after (the workspaces page with Firestore and the Realtime Database, made in `data/store.ts`; asked for as the app starts when someone was signed in last time), when opened (settings, the agent, editors, importing). `npm run check:bundle` refuses a later moment's code reached from src/main.tsx and a first load over its budget. It refuses built files that wait for each other too: that stopped every workspace from opening (2026-12-19).
- The app is `noindex` (the tag in index.html, so in 404.html too, and public/robots.txt `Disallow: /`, D-470): search engines list the product page at atem-lab.com/north-star/ instead (D-448).
- Before the app runs (D-470): nothing starts when imported; `boot()` (src/app/boot.ts) moves old keys, starts the settings, then Firebase's app and sign-in, then fetches ahead; the settings' first paint is one script from src/state/prefs.ts written into each page by vite.config.ts; every browser key is named in state/local.ts (`KEY`, `SESSION_KEY`), spelt `north-star.`.
- The boot's failures and holds (D-471): `Crash` round the routes and round the whole shell, its way back a move in the app; the backdrop and the curtain each `Quiet` (a failed curtain shows the page); code not fetched while offline spends no reload and says "You're offline" with `try again` in place; a page holds the curtain with its part's key and words (`usePartHeld`); app-wide stores in src/state, a feature's store beside it (data/wsStore.ts, views/workspace/canvas/viewStore.ts).
- One data path (D-494, docs/specs/demo-seam.md; all six steps built): Firebase only through the backend's ports (`src/data/backend/`, check:kit's `rawBackend`), answered by Firebase itself or by Firebase in memory as the page chooses (the situations' stage, the gallery, the lessons' demo); made-up data is planted as one world (`src/memory/world.ts`) with one cast, never a path beside the real one (check:kit's `demoPath`); a workspace opens one way, `OpenWorkspace`, everywhere.
- Local dev and tests on emulators: a `demo-` project, test users Alice/Bob/Carol, RTDB on 9010 (D-020).
- Every deploy (rules, indexes, functions) is asked for first, after `npm run test:rules`; `deploy:rules` leaves
  Storage out (`deploy:storage`, its own); an index deploy never deletes Firebase's indexes (D-322).
- Component gallery (D-324, docs/specs/gallery.md): `gallery.html`, dev only, never built; demo realm parts on real
  time; one `X.gallery.tsx` beside each component in a covered folder (`src/ui`, `src/views/workspace`, `src/onboarding`), required with a new or changed
  component, `npm run check:gallery`; `check:gallery:live` runs the examples that act in headless Chrome (CI's own job, D-361); `check:scenes` plays every lesson's scene to its end the same way (D-401).
- Foundation (D-326, docs/foundation-audit-2026-10-31.md): the UI built from the bottom: tokens and motion, the kit in
  src/ui, patterns, then features; the gallery a page per component, grouped by layer and area (where its file lives), every
  state side by side, what it's built from and where it's used by area (D-336). Motion's numbers and the tween in src/ui/foundation/motionTokens.ts and motion.ts (held to tokens.css by a test), card
  colours in `--type-*` and src/ui/foundation/cardTone.ts; one Spinner, the small entrances in src/ui/foundation/Enter.module.css, one
  cell-path builder. The kit in src/ui: Button (`sm`, `md`, `icon`, `link`), ButtonGroup, ToolButton (the HUD's icon tools), Steps (a wizard's tabs), Label, Rule, Empty, Field (`well`, `bare`, `plain`, D-406), PromptField, CommitField (a value edited where it's shown), AddField (what a `+ tag` turns into; leaving it adds what's typed, Escape drops it, D-361), Checkbox, Tabs, Chip, CountBadge, DragLine. The gallery's `[tree]` shows what each
  component draws and where it's used. One button only (D-454, replacing D-343's two): Button, in three sizes (`sm` 24, `md` 30 the HUD's tools, `lg` 48 the page's, D-477), every feature at each (tones, `pressed`, `icon` with `label`, `dot`/`badge`, `working`, `ended`); its look atem-lab.com's "Çizgi" (D-477): square, Mona Sans capitals, a rule under the words drawn in on hover and kept while on (dotted while a switch is off), `main` a lined box, `primary` a paper block turning cyan, a tick a square box, working a running rule; a feature wrapping a HUD tool (`<Button icon size="md">`) is a `*Tool`, its icon from `src/ui/primitives/hudIcons.tsx` (one 18 px set), the gear too. The side nav holds the canvas's tools (decks and days too), the corner people (threads, you, settings). Patterns: Options, Window, WizardShell, EdgeColumn, PanelHead, InPlaceMenu, Tip (a word with its meaning on hover, D-355), FilterColumn (a filter as a column of tick rows, the default on top and what's picked under it once the pointer leaves, D-364; a drawer as wide as its columns, on a whole edge they share it; `reset` at the right end of its title), SideList (a page's side list: Settings' menu, the backoffice's, D-434). Button's and Label's rules in `:where()`, so a caller's class always wins (D-334). `npm run check:kit` (CI, a baseline that only shrinks) keeps hand-made UI
  from coming back. Everything is on it (check:kit 0, 2026-11-01): the agent's column an EdgeColumn (D-359), a prompt laid in the page an `InPlaceMenu`; folders by layer and area.
- Cards on one face (D-358, docs/specs/cards.md): every card and task drawing stands on one `CardFace` (tone, tint, world/screen size, states, D-295's ink, Marks) with shared parts, squircle corners (16; 8 on a face a line tall; flat ones square) and its colour a bar inside its left edge (D-380); a plane card and a package's band bare: no bar, no line, the type a badge, a status a lamp, zoomed out a pill of colour, rows inside with a dot, an unfolded package a wash with no line (D-409); a deck's sheets and a timeline's bars badged too, one `TypeBadge` (D-410); a matrix's card heads and a table's card names too (D-413); a thread's head and rows too (D-414), each card in `src/views/workspace/cards/` with its gallery; card colours only from `CARD_TONE`, a card's name from `cardName()`, task words from model/tasks.ts; one P1 (`PriorityChip`); one small row (`CardRow`); `check:kit` refuses a card face or edge by hand outside `cards/`; one move for everything on a plane (`startMove`, selection.ts). Done 2026-11-02.
- Windows and docked panels are two families (D-359, DESIGN.md §6): over the page the one `Window` (a small one asking one thing, WizardShell,
  Settings, HazardConfirm, the finder; no native `<dialog>`); docked `EdgeColumn` + `PanelHead` (SidePanel, the
  agent's column), the threads dock its own shape bottom left; `DragLine` for a dragged edge and for a line
  that shares the screen (D-397); a panel's in-place fields `CommitField` and `AddField`. Both on foundation parts: one Escape stack (`useEscapeLayer`, what opened last first), focus,
  the canvas guard, `dragPointer`, the sheet a docked column lies under (D-387).
- Shared code above the kit (D-361, docs/specs/shared-code.md): behaviour and logic written twice get one home (pure
  helpers in model/, checks in ui/foundation, panel sections in panels/); drifted copies settle on one behaviour; four
  groups, small pure ones first, the drag/pan maths after the drag work. Round 2 (D-388): limits by name everywhere (a tag 40, 30 a card), a table's
  text and sort in model/table.ts for the app and the agent, saving while typing in foundation/pausedSave.ts, drawers and
  the people list on the Escape stack (a rootless layer; `first` for stopping a follow), one job step (`takeMove`) for the
  app and the evals. Then (D-392): one `SetupShell` and one setup store (canvas/setupStore.ts) for a matrix's, a table's and a deck's setup: one open at a time, on its first tab, a view leaving focus closing only its own; a value typed over where it's shown is `CommitField` (`line` for a name or a number) or `useCommit`; what a document offers is one rule (`docRights`, `useDocActions`) for its row, its page, its window and the right-click, its reading column `DocRead`. Then (D-394): a piece kind's colour is `PIECE_TONE`, link kinds one record (`LINK_KINDS`, model/edges.ts), a box drawn with alt one `boxDrag` (Escape or a cancel drops it), every drag threshold `DRAG_PX`, a grid's glide to what was added `useFollowAdded`, canvases and spots cleaned by `cleanCanvas`/`cleanSpot`, the agent's late and day checks the model's (`overdue`, `isDay`), browser storage only through state/local.ts. Then (D-396): nothing exported that nothing imports (check:repeats' unused 12, each kept on purpose), text cut, flattened, counted and compared by model/words.ts (`cut`, `flat`, `kept`, `norm`, `plural`, `leadingNumber`). Then (D-397): the checks share scripts/lib.mjs, the examples gallery/samples.ts; the signed-in person's name is `authorName`; an import's batches are batches.ts'; the workspace's screen is one `WorkspaceScreen` for the app, the lessons' demo and the gallery. Then (D-399): the two provider adapters share agent/provider.ts (`ProviderError`, `abortError`, `respondFrom`); a field's values are named once in model/shapes.ts. Then (D-400): check:kit reads the dev pages too (src/demo, src/gallery, every example), counted apart; the demo's fixtures share src/demo/stageKit.ts. Then (D-403): a piece's layer and the world its view moves are one `PieceLayer`; adding to a matrix's axis is `useAxisAdd` (the arrows in both places); a popover and a tip float by `useFloating`. Then (D-406): a value typed where it's shown is `Field` (`look`: well, bare, plain) under `CommitField` or `AutosaveField`, no InlineEdit; people here is the app's, its list the kit's Menu; the made-up threads one fixture. Then (D-411): a kind's dock tools and setup are `LensTools` and `LensSetup` wherever it opens; check:kit's `kindSwitch` refuses a view naming a piece kind by hand outside its folder and the record. Then (D-418): setups on `Checkbox` and `Options` themselves; text fields grow by `useAutoGrow`; sessionStorage through state/local.ts too; Claude's model test `claudeModern` in agent/provider.ts. Then (D-420): the rules' last numbers named in limits.ts (`ID_MAX`, `PACKAGE_MEMBERS_MAX`, `EMAIL_MAX`, `PHOTO_MAX`, `COL_KEY_MAX`); a cell read by `cellAt`.
- The UI rules are enforced, not asked for (D-339): a Claude Code hook on every write (`scripts/ui-rules-hook.mjs`) and git
  hooks on commit (`scripts/commit-rules.mjs`; a component without its gallery or lesson needs `Gallery:`/`Lessons:` in the
  message); check:kit also refuses `menuHost`, `bracketSpan`, `rawLimit`, CSS `counter`, `pieceSurface`. Repeats are refused by checks too (D-391): check:kit's `code` rules (a window key or pointer listener, a frame loop, `localStorage`, a cut at a typed number, a raw element in the kit's patterns; where a shared home exists), `check:repeats` (a name exported from two files in the hook and commits; copied blocks and unused files or exports in CI's own job), and tests/unit/sameLists.test.ts for lists kept in two layers (the rules' values and fields, collections, tokens.ts); every baseline only shrinks.
- The refactor (D-469, docs/system-map/REFACTOR-PLAN.md): letter by letter A–N along the journey in docs/system-map/README.md; a letter closes only when every item under it is done or closed by the user with the reason; `decide` items asked first.
- Situations (D-472, docs/specs/situations.md; planned, steps 2–5 before letter C; one dev page, the gallery grown; pictures in the repo): every state of the app is a path plus a value on each axis, written as data and opened by its address; conditions made true only at the doors by a dev-only module, never built; named ones beside what they're about with words and checks, generated ones over every path × person × settings × device; one dev page by component, system or page; an inventory from the code's registries whose gaps only shrink; a fix comes with its situation.
- Flows (D-455): what a person does, step by step, checked in the real components with real keys and clicks in headless Chrome, `npm run check:flows` (tests/flows/, stages in src/demo/flowStages.ts, the stage's clock moved only by the flow; what writes in the app on the situations' stage, Firebase in memory, no emulators, D-494), CI's own job; a fault found by hand gets its failing flow before its fix.
- Icons (D-528): one catalog, `src/ui/icons/` (`icons.tsx` by meaning, `kinds.tsx` the kinds' records), all in "Çizgi" (20 grid, square ends, the line one width at every size, `--icon-stroke`); one thing one icon everywhere (a deck and Tasks the same, a documents list and Docs); a new icon drawn there, check:kit's `rawIcon` refusing an `<svg>` elsewhere (a picture says `kit-ok`); card types' signs move in redrawn, by their session.
- One behaviour per kind of control on the canvas (D-508): a glyph button says what it does when pointed at (`label` is its hover word); nothing filled at rest (no glyph alone `primary`, check:kit's `filledGlyph`); deleting is `delete`, the bin, red, one per menu; one word per action (`turn it round`, `also on…`, `take it off this plane`); symbols drawn, never typed on a button; what isn't seen can't be pressed, so under a finger a tool shown on hover is there from the start or waits for a tap (D-459, held by check:situations); hover words lowercase with no keys (`keyInWord`) and no D-numbers; text on the canvas has the right-click text has in a plane.
- Escape while typing (D-509): something new keeps what was typed, a change to what was there goes back (its own undo step), nothing typed makes nothing; a table's own cell has the matrix's bar (`CellBar`); a package band the card's link handle; `delete everywhere` only in edit.
- ESLint with only `eslint-plugin-react-hooks`, as warnings: `npm run lint` counts them, CI never fails on them (D-320).

## Accounts, sharing, roles
- Three ways in, no password (D-474, docs/specs/sign-in.md, replacing Google only): Google and Microsoft by their page in the same tab, going there and back with no window (D-493, as Jira does; Firebase's helper pages in public/__/auth/ on our own domain, `authDomain` north-star.atem-lab.com; Settings' adding a way and signing in again stay windows), or a link by email; the first sign-in makes the account; the ways' code is a part.
- The sign-in link's code is our own (D-537, sign-in.md §9; its functions, rules and index deployed 2026-12-25): made and taken back by our server, once, then a custom token, so Firebase's password sign-in is off (2026-12-25) and stays off; an account nobody confirmed is never handed over; anything asked without signing in is limited by caller too (a keyed hash). A workspace's id is letters and digits, at most 200 people in it.
- The sign-in link comes in our own mail (D-504, sign-in.md §2): `sendSignInLink` makes it with the admin SDK and sends it through Resend from `North Star <north-star@atem-lab.com>`, "Paper" look, English or German; a way back only to the app; one address once a minute, five an hour, a thousand a day.
- Roles `owner | editor | viewer`, several owners, never none; `ownerId` is only the creator. Owners: people, roles,
  codes, invites, requests, workspace key, delete. Editors: all content. Viewers: read, own documents, own-key calls;
  the app locked for them (`editLocked`, tracked writes refused) (D-098). Viewers never use the workspace key, even
  with access `everyone` (D-318).
- Joining: a code only *asks* and an owner approves in Settings, or an owner invites an email (no mail sent); a new
  code revokes the old (D-062). An invitee reads only a small `invites/{wid}_{email}` doc (name, member count), never
  the workspace doc (D-323); that invite is the only record of an invited address, read by owners and the invitee
  only, kept current by the server (`keepInvites`, D-488).
- Owners delete a workspace by asking the server (`deleteWorkspace`, everything under it and naming it, D-487); anyone but the last owner may leave (D-023, D-098). People list
  `members/{uid}`, written by each member on open, paged 20 at a time (D-098).

## Data layer
- All DB access in `src/data/`; every write through `tracked()`: undo/redo by document snapshots (a cascade is one step;
  typing in a field and one drag merge), ⌘Z / ⇧⌘Z, local to the tab (D-046). Last write wins per field, no locks (D-071);
  only documents' text is written together with Yjs (D-374, docs/specs/live-writing.md).
- A write, its undo and its redo are one batch, all or nothing, up to 1000 docs and 4 MB (D-369; Firestore has no 500 cap since 2023, a batch's cost in the browser grows with its square); past that cut, with a toast if part lands; a refused undo keeps its step; a refused write says so.
- No 1.0 data (D-248): cards and text always have a space (`pieceId`), threads a space (`planeId`) and a component;
  `domains`, `groups` (D-048, D-049), old `planes`/`placements`, `attachments`, `board` pieces, old presence views and
  1.0 exports are refused by the rules; old `reports` are gone (no rule, no move, D-335).
- No backwards compatibility (D-335): each content kind's rule takes its own fields and no others (`onlyKeys`, the
  same lists as src/model/clean.ts), on create and update; code kept only for old data is deleted.
- Only the workspace's content loads up front; documents, people and usage load where shown, paged (`usePaged`), with a
  `Loading` line (D-083, D-098).
- Waiting (D-453, docs/specs/waiting.md): black and white at rest, colour that moves means work. `Light` runs the four accents round what is working and closes into a green or red ring when it ends (no tick, no cross; a failure stays); `Spinner` is the cursor in colour; a working button keeps its word (`working`, `ended`); the main button is white on dark and black on light and wakes the light when pointed at. Strength is `--work-*` ("Fine"). What isn't there yet is `Soft` (never the word "loading…"); work in the background (uploads, the export) is said at the foot by `Toast` from `src/state/work.ts`.
- Loading as one set (D-466, waiting.md §3): the fill's places soft from the first frame (`useWhole`), nothing counted before it's here, the foot's line still after 0.7 s; a part may wait `shaped`, soft in its page's shape given by `<PartView shape>`; every failure is `Failed`: the red `Lamp`, why, one button that puts it right, the way back; the curtain has no floor.

## Design language (DESIGN.md has the spec)
- Windows and menus (D-482, docs/specs/overlays.md): one look, a paper head (across the top, or down the left side with what the window moves between under the title, `head="side"`, D-491) (`--paper`: what it's about in small caps over the title, the close in it) over a dark body, the answers at the foot; Window owns that anatomy and comes cell by cell (`Appear`); the hazard confirm is it with the head red, no tape. Deleting, leaving and removing are signal red (`--danger`, the failure's red too), never the magenta, which stays the problem card's and the marks'. Menus are one panel (PromptPanel): `MenuHead` on paper, what you do most as squares side by side, icon rows, deleting at the foot; no `>` line (a field to find in only for 9 rows or more), no `#` heads; a short menu holds the keys and its Escape. Everything that floats is placed by one door, `Popover` (useFloating's `Place`: an anchor's side or a point in a space), in a portal over everything; check:kit refuses a paper head or a menu frame by hand.
- Corners (D-479, replacing D-456's scale): everything on the screen is square, as the buttons are; only cards on the canvas keep their round corner and a dot stays a circle; a workspace's tile is square too (D-480). A state is a fill, never a ring: grey under the pointer, a soft cyan with the keyboard or typed in, a picked row in its tone; `Light` on its host's own border; Button takes `href`/`away` for a link that looks like one. Where older lines here say round, pill or ring, this holds.
- The name (D-486, @atem-lab/kit v0.18.5): ATEM's and the products' names come from the kit (`name.css`, `name.js`, `mark.js`), never written by hand: one cursor on the baseline, one size in every name; a product's name alone is `data-bare`, white with its colour only in the cursor `data-plain`, the favicon's still cursor `data-cursor="colour"`, sized by `--name-size`.
- 3D ASCII, mostly black and white with vivid accents (D-004); the backdrop alone is in colour (D-386). WebGL only behind; readable or editable text is DOM, never
  under the ASCII effect (D-009, D-019).
- Fonts (D-337; D-495: no mono in new UI, and mono leaves the app later): Inter (`--font-display`) is the page's default for reading and the UI; JetBrains Mono (`--font-mono`)
  only on the system's bits (caps labels, numbers, `[verb]`, keys, the prompt's marks, cells, consoles, docks, tags,
  stickies), set on the bit, never on a container; self-hosted. `--text-xs` 12, `--text-sm` 14, caps tracked 0.05em.
  Text greys: dim, muted, fg ≥ 4.5:1 on the page and on a piece, both themes; faint only for quiet marks, never words or numbers read (D-366). The world's smallest text 8 px, `WORLD.smallText` (D-366).
- Tokens only, no raw colours, sizes or tracking (D-069, D-093, D-097); every CSS value a token from one set of short
  scales, consistency first (off-scale snaps), screen `--text-*` vs the world's `--w-*`, `npm run check:tokens` (CSS and
  TS/TSX) at 0 in CI (D-325, docs/specs/tokens.md); screen size tokens are `calc(Npx * var(--ui))`, `--ui` 1 inside `[data-world]` (D-417); constants that aren't tokens by kind in one module each:
  model/world.ts (geometry), model/limits.ts (data limits, tested against firestore.rules), ui/feel.ts (DRAG_PX 5,
  zoom), motionTokens.ts (D-326); `Frame.module.css` is the one framed
  surface (D-024); shared `Page.module.css`, `fieldLabel` (D-093). Actions lowercase, labels uppercase; no
  native `<select>` (`src/ui/patterns/Select.tsx`) (D-093). `▸`/`▾` only open or fold something, never lead a row of actions (D-189).
- Scroll bars (D-105, D-377): one look, thin and square (a 4 px `--fg-dim` thumb, 6 px cyan on hover, 8 px held), set only by the `--scroll-*` tokens and drawn only in global.css; `data-scrollbar='none'` for a row with no bar; check:kit refuses any other, the kit too (`scrollbar-width` on an element brings Chrome's system bar back).
- Defaults always dark theme, full motion, background on, whatever the OS; changed only in Settings → display (D-063,
  D-069), which also holds the interface's size, a slider 75–150 % (100 by default) for everything on the screen, the world keeping canvas px (D-417, replacing D-348's hud size); no background strength (D-385). Light theme via tokens under `[data-theme='light']` and `usePalette()` (the backdrop too;
  `Palette` only what WebGL reads, D-321), bg `#f3f3f3` (D-342), its ground dark as dark's, what stands on it (a docked column, the HUD's tools on the rail) in dark's colours (D-421), no-flash script (D-069); the backdrop prints bolder, darker glyphs in light (D-342). Light's accents the strongest of each hue that reads no worse on white; a card's colour tints its panel head and rows there (`--panel-tint`, none in dark) (D-368). Card, piece and link colours (D-498, picked from `.demo/card-colors/`): cards one hue in both themes, light's made livelier the base and dark's the same hues bright (idea violet in both), a badge's word black in dark, white in light; a plane card's face `--card-tint` over near-black in dark, white in light (15 %); pieces their own `--kind-*` set, "candy box" (fuller in light, black tab words), no longer the links'; links "rainbow".
- Controls (D-384; its round shade, pills and lamp replaced for buttons by D-477's square rule look, which holds where the rest of this line says otherwise) are empty and round, a lamp says what's on (D-384, docs/specs/controls.md, DESIGN.md §6; built 2026-11-15,
  replacing D-344's cells): nothing behind a button at rest, a round shade under the pointer or the keyboard; its kind
  only ink, and fill for the one go of a surface: `main` (strong ink), `primary` (solid cyan, at most one), `danger`
  (magenta ink), `hazard` (solid magenta where deleting is the point); 24 px pills, a glyph alone a 24 px circle, HUD
  tools 30, the page's 36 white; no brackets, no keys beside them; a caller's class only places one (D-344). What can
  be on has a small round lamp before its word, a hollow ring off, lit in `--button-on` on; a glyph alone lights
  itself; a tick with no word is the lamp alone; written once in Button.module.css. A state is never a fill behind the
  word nor a line on one side. Buttons that belong together are one `ButtonGroup`, a small gap apart, no strip (docks,
  consoles, panel and wizard feet, zooms, Choice). One component each (D-344): Checkbox, Tabs (Choice is its segments;
  Steps is Tabs with `lead`, `progress`, `even`), one dropdown trigger (Menu, Select), Options (pills with a line
  round them). A person is one `Avatar`, a circle, 30 px in the HUD, 24 in rows. Field a round well, a cyan ring with
  the keyboard. Chips and badges pills. Cards (squircle), pieces and everything on the canvas (square) unchanged.
- Surfaces are round with a line (D-387, docs/specs/surfaces.md, DESIGN.md §6; built 2026-11-16; changes D-359's and
  D-347's looks): no shadow; a window round (24) with its line, a menu round (16) with a line that goes cyan with the
  keyboard, a picked row a filled pill; Settings' side list's current a pill (its groups have no box, D-404); the toast a pill,
  the tip round. The foot dock, its drawer, a setup panel and the threads dock are tabs: top corners round, a line. The
  hazard confirm a round box, its `╱╱╱` following the corner. Marks take the corner of what they mark (`--corner`):
  square keeps the L, round (cards) gets a piece of that curve as long as the L. A docked column lies bare on the ground
  under the main screen, which lifts as a round sheet and draws back for it (`foundation/sheet.ts`; closed, the screen
  fills the window). A console on a piece keeps its L's. `check:kit` refuses a corner L drawn by hand (`cornerMark`). While a
  column is docked the HUD's tools on the left edge stay where they are, on a rail of ground the sheet draws back off;
  the breadcrumb rides the sheet (D-389). Closed, the agent is its orb alone in the bottom-right corner, no tab (D-408). The foot has one tab, the dock
  (D-393, D-402, D-408); the threads' button is a tool in the HUD's corner. A console off the foot (a piece's, a
  selection's bar) is a pill with a line, a gap under its piece; no corner L's are left (`--corner-mark` gone). The threads
  lie on the ground: the list a column on the left beside the HUD's rail, a conversation a column on the right (D-393). A docked
  column has no entrance of its own (D-395): it's whole under the screen, whose edge uncovers it in 600 ms and covers it
  again; it leaves once covered. The app narrows for the agent's column only after the screen has drawn back.
- In a workspace the HUD is the spine (D-496, replacing what this line says there): one paper column on the left, where you are on top (North Star; the canvas as a cover, its pieces' picture with the workspace's and canvas's names, a tab, arrows and a bar a canvas, pressed for the canvases' menu; folded, the names written up the spine, rested on for the canvases; the piece in focus), the tools in the middle as rows with words, the pages (Talk, Tasks, Docs), who's here, you and settings apart at the foot; folded by default (46 px, the glyphs and North Star's cursor), opened 232 with words and North Star across it (kept in the browser, folded under 1100 px); it is the sheet's rail; its glyphs never move (the gear doesn't turn). North Star's mark is `--mark-size` here and on the workspaces page; pointed at or reached by the keyboard it gives its place to a back arrow, opened `← WORKSPACES` (D-507). On the workspaces page, as before:
- HUD (D-027): the breadcrumb top left, fixed margins; the rest becomes a left side nav. Bottom left, top to bottom:
  people here, the threads button (D-402), your square, the gear, one `ButtonGroup vertical` whose gaps are its own (a filled cell says `data-filled`; nothing in the HUD sets a gap, D-402), `--space-3` from the edges, other bottom-left tools
  `--corner-h` above (D-175, D-193). The side nav's tools at the middle of the left edge, bare icons (D-384); its `+` a drawn
  magenta `+` as big as every HUD icon (18 px, D-402), its menu opening right (D-178).
- Menus, pickers and right-click are a **prompt** (D-222; an empty heading is a plain rule, D-291), one set of parts
  (D-350: promptModel, usePromptNav, useDismiss, PromptRow, PromptList, PromptPanel): a `>` line narrowing the list,
  the keys staying in it, the first row lit and picked by Enter until the keys or the pointer move it; `# SECTION ──`
  heads; rows `› ▦ label  hint`, picked a pill filled with its tone (D-387); a letter puts its item first (not shown, D-344);
  tick rows a lamp in the row's tone (D-384); the value now cyan with `✓` at its end; no foot, no keys; round with a line on a
  hugging shade, cyan with the keyboard, no L's (D-387); Select: the `>` line past 7 options.
- One look and behaviour across the canvas (consistency.md; agreed D-263–D-267, built D-270, D-272–D-277):
  - Surface (D-263, D-274, D-289): pieces graphite (`--piece*`, white in light) with a 2 px band in their kind's colour
    on top; inside a framed piece `--bg`/`--bg-raised`/`--grid-mark` map to that surface. In focus, beside it and
    unframed the page's black (`--bg`), what's held still `--piece-card`.
  - Console (D-264, D-275, D-347): one `Console` for every console, dock and bar; a rail (who · nouns · tools · go
    last), a noun's drawer its upper floor; on the canvas a pill under the piece's bottom edge (D-393), in focus and panes on the
    screen's foot; past 70 % of its edge (its open drawer counted) it takes the whole edge and wraps, the drawer spanning it too (D-354); no size in edit mode; off the foot a pill with a line (faint,
    cyan when pointed at), a gap under its piece, the selection bars too (D-393); on the screen's foot a tab with a line (D-387). Shown only while pointed at
    (cells in 170 / out 90 ms), in edit mode, with its setup open or the keyboard in it; fresh comments keep a small
    tab; its cells as tall as the piece's name's row (`--cs`, D-370); on touch a first tap shows it, a second focuses.
  - `Marks` (D-265, D-270, D-272; `src/ui/primitives/Marks.tsx`) on everything selectable: three tiers in screen px (a step down
    when small), distance = state, tone = what it is, cyan = what you can do, press 70 ms, release a spring; a drag goes
    0.8 round the point held with `<Landing>` L's where it lands (a kanban opens a gap); `<BoxSelect>`; others'
    selections as L's + a name tag in every view.
  - Resize (D-273): cyan handles on the ring, only when selected (paragraph, title: a bar at both ends of the text, D-378; section, sticky note
    (D-376) and a piece in edit mode: every corner and edge, a folded note only its sides; a table column: its head's edge); the moving
    edges lit, no size shown (D-347); pieces and sections move at 0.8 with landing L's.
  - Names and lines (D-266, D-276, D-277): two voices (system mono caps, user Inter); numbers magenta (a piece name's
    leading number, kanban columns, panel sections); containers edged, the name cut in (16 lead, 8 clear), held things
    banded; text's shade line by line (`src/ui/primitives/Ink.tsx`); lines: straight holds, fading opens, dashed separates rows, a
    magenta lead starts something numbered.
  - Framed = a window, unframed = ink (D-267, D-276, D-289): on a black page feathered at its edge, rows on hugging
    shades, the name a small line after its tab (`04 ── RIVALS`), the console hanging under; framing turns cell by cell in
    320 ms. Dropdowns in a console or dock are plain text like the link `Select` (`Menu`'s `plain`).

## Motion and backdrop
- One entrance everywhere: cell-by-cell build-up in random order, all at once from `revealed`; components 320 ms,
  headline and page 400 (D-034, D-035); `<Appear>`, `src/ui/foundation/cellReveal.ts`; no text decode, text comes with its component (D-478).
- Loading = the flowing backdrop, then a cell-by-cell rebuild; nothing in the backdrop depends on per-canvas state (D-025).
- Backdrop: flows by itself (no pointer) in generations every ~9 s (D-026, D-028); 30 fps on demand, one texel per cell
  (D-063); a cell is 9 device px, stars by a sine-free hash, light ink near-black (D-172); full on the landing, the workspaces page and an empty canvas, 0.5 with one piece, gone from two, fading 1.2 s between, its canvas unmounted at 0 so it costs nothing (D-385).
- The backdrop's waves are in colour (D-386): a wave's hue follows the flow's folds along one ribbon of the accents (cyan → blue → magenta → yellow → cyan), about one wave in three white; colour in rgb and the glyph's weight in alpha, so a dark hue prints as heavy a glyph; light and dark each have their own strength (`INK`) to read alike. It starts as the flow: no welcome intro, no night sky on the light landing.
- The field's math (`FIELD_GLSL`, `flow(p)`) and the glyph ramp come from `@atem-lab/kit` at a tag, shared with atem-lab.com; change them there, then `npm run atem-kit -- <tag>` here, the version and its icons together (D-438, D-445); the favicon is the colour cursor alone, no black square (D-450), the touch and app icons that same cursor 62 % tall on a black square, never see-through nor in a circle (D-452), and what the kit draws to hold still (link previews, logo files) is that picture too (D-461); Orrery's key in the kit is `orrery` (D-462); the backdrop and the curtain are the kit's carve (v0.18.3, D-475: its canvas the screen px the browser gives it at any page zoom, a cell whole px; v0.18.1, D-467: on a software WebGL it starts at half the px; v0.18.0, D-465: the field in glyphs from obsidian's light and the ASCII forms, given the app's clock, theme and level; the first load's budget 193 KB; D-464: carve cheaper, plain names, pages get the modules without comments; v0.16.0, D-463; obsidian, molten and pass not used yet; D-442, D-443, D-444, D-447, D-449: a canvas may take a new one after `stop()`, as StrictMode does; one gone from the page lets go of its context and gets it back when it returns; on a machine that can't keep up it draws at half the canvas px, then less often) given the app's clock at carve's own pace (`sceneTime() * pace()`, as the product page flows, D-476), theme and level, in `src/backdrop/`; no three.js (D-440); the mascot's sphere is the kit's agent, its moods this app's (D-441).
- Landing (D-477 "Ufuk", replacing D-340's layout): the backdrop whole with a horizon of the ground rising from the foot; bottom left `by` + the kit's colour ATEM word, the kit's name (North Star alone, the colour cursor still, D-489) up to 200 px lined up with the line under it; bottom right Google's way, Microsoft's, the email field open; the legal links top right; no terminal or prompt look; no HUD.
- The field rises into view on a page's first drawn frame, 320 ms (`enterBackdrop`, D-468); measure:loads measures without WebGL where it would be drawn in software (CI), as a machine with no graphics card gets.
- Motion `full | reduced | system` (default full), read through `useMotion().reduced`; background on/off (D-030, D-063).

## Canvas and pieces
- A piece's spine (D-500, docs/specs/piece-spine.md; built 2026-12-17, not pushed; it replaces D-223/D-370/D-372's name in the top edge, D-263's band and D-264/D-393's console pill for framed pieces): a graphite column on the left edge with a strip of the kind's colour on its outer edge and the kind icon in it (D-513), the name up it, tools while pointed at with the rest in `⋯`, the name's room before tools; a stuck lens sits against its plane joined by a seam, a graphite band with a line in the plane's colour (D-513), `unlink` on it when pointed at, and on the line to a lens linked from further off (D-513; D-503, replacing L0's `⇆ 01`); its icons and the kinds' one outline set, "Çizgi" (D-503); no L's round pieces (D-503); edit the spine black, nothing outside the piece or over it (E3), resized from every edge and corner (D-513); small on the screen the spine a 6 px line and the name a flag. Its tools the kit's `Cells`, every one alike at rest and in edit, with no fill (D-513, replacing D-505's block): the glyph dim, only it turning to the strongest ink when pointed at or focused, its word on a tag on a menu's frame beside the spine; only deleting keeps its red (its glyph); `⋯` and the right-click one menu of its tools as squares (`spineEntries`), `link to…` a square that opens the planes nearest first (the kit's `opens`, Escape back), `unlink` its own; the glyph (or flag) the keyboard's one stop per piece, the menu key its right-click (D-503).
- A workspace has one or more canvases (D-302, docs/specs/canvases.md; session 1 built D-305: `canvases/`, `canvasId` on
  pieces and canvas text, `?canvas=`, the breadcrumb's prompt, a camera each, finder `here | this canvas | everywhere`;
  items shared; pieces moved with what's stuck to them, D-306; one piece on several, `pieceSpots/`, `⧉ 2`, D-307;
  plane names with their canvas, threads and following across canvases, ⌥1–⌥9, export/import, D-309; checked, D-311:
  the first canvas is never deleted; deleting a shared piece asks `only from here` or `delete everywhere`, D-313). Each canvas (`/workspaces/<id>`, D-174): backdrop by its pieces (D-385), no pages, no view tabs; 1.0's views
  come back as pieces (D-177, D-248). Settings keep you, general, people and export.
- Pieces (D-176): `pieces/{id}`, x/y/w/h in canvas px, a name. The side nav's `+` puts one at the screen's middle or the
  nearest clear spot, in edit mode (D-238); drawn oldest first, the newest on top (D-310). Drag pans, the wheel zooms round the pointer (0.1–4); over a plane too,
  out of focus (D-186). Fit (side nav, `0`; at once on a workspace's first open in a tab) frames all planes (D-202).
- Grid marks (D-332): a plane's grid is faint dots every 25 px (`--grid-mark-shape`), not `+`.
- Edit mode (D-180, D-182, D-183): a press on a piece is its own; only in edit mode does it move, resize (snapped to the
  canvas's 25 px grid, alt free, ≥ 325 × 200), take a name or get deleted; edit stays on until pressed off. Deleting
  asks in the hazard confirm (`src/ui/patterns/HazardConfirm.tsx`: a window with its head red, no tape since D-482; cancel
  focused; ⌘Z brings it back).
- Planes (D-180, D-181, D-189): never "board" again (`kind: 'plane'`); terminal look, the name in the top edge, the console
  the console in the bottom edge (D-347: `focus edit`; editing: `delete done`, no size), no
  name or zoom in it (D-186); old looks (D-179) replaced by the surface, Marks and resize above.
- While zooming only the canvas's (or a focus's view's) transform changes; what's at screen size settles 120 ms after
  it stops (D-278, D-280), hidden till then except piece names (`data-zooming` on the world, `data-screen-sized` on
  each, D-293). A pan, on the canvas or in a focus, redraws and restyles nothing inside the world; per-step values never go on an
  element that holds the contents (D-279).
- A write draws what it changed (D-287): unchanged docs and cards keep their objects; `useWs()` redraws a component only
  when a field it read changes (`useWsNow()` for handlers); cards, table rows, matrix heads and kanban tasks are memoised
  on what they show, their handlers through a ref, a piece's frame too (D-288). The workspace's code is its own chunk
  (fetched ahead, one reload after a deploy); Firebase and React are files of their own that keep their names
  across deploys (D-288).
- Piece names (D-223, D-365, D-379): in the top edge of every piece, 14 px close to 18 px far on screen, `--fg` caps weight 500,
  after the kind's tab, a solid cell in its colour with a drawn icon and word (`▦ PLANE 01 PAZAR`), under 50 % zoom only the icon (D-370); `…` first, then the
  tab's word goes, all of it on hover. Sections on a canvas never smaller on screen than 24 px, always a step over the pieces' names (D-379). Zoomed out a piece's name grows down onto it, a section's out of it, so they part (D-372). A framed piece's name past 70 % of its width takes the whole top edge, flush left, as the console does the bottom (D-375). No space before a piece name's tab, in either (D-375). Edit mode: a cyan-framed
  field, a `>` and `17/80`.
- Focus (D-184, D-185, D-189): `[focus]` or a double-click (D-198) makes a plane the view (`?focus=<id>`); the plane
  spreads like ink, cell by cell on the 9 px grid (820 ms in, 700 out, Esc or `[unfocus]`), its view gliding to its fit
  as the ink spreads and home as it draws back, the page easing graphite ↔ black with it (D-297); reduced motion: no
  transition. In focus: the focus dock, a tab on the bottom edge's middle, `[unfocus]
  esc` last; the breadcrumb ends with the plane's name; no `+`; the plane's own view (`planeCam`), fitted on arrival
  (D-186). The right of the screen stays free, except what's beside it (D-211) and the right panel.
- Finder (D-196, D-200, D-201, D-236, D-495): ⌘F or the side nav's compass, a window of one size: the field on a slim paper head,
  what to look through (all, canvas, tasks, docs, talk, notes) and where (here, this canvas, everywhere); the list by
  where things live, the preview filling the right side close on the match; Talk by what's loaded (names, last
  messages), notes played from it. Nothing typed: lately, the places (a plane's own folded, D-200), the pages; Enter goes, gliding there, into a plane's focus first (D-201).
- Right panel (D-219): every panel on the right is a terminal column flush with its space's right edge, 400 px to start (its left edge dragged 320–800, one width for all, kept in the browser, never over the foot's dock, D-378), full
  height, bare on the ground under the main screen (D-387), kind + `[×] esc`, an Inter title, `01 NAME ──` sections, a `[verb]` foot; cell by cell.

## Cards and links on planes
- Card types made by people (D-499, docs/specs/card-types.md; phase 1 done 2026-12-17: the six are the Founder pack as data, code asks the type, never its name, check:kit's `typeName` at 0; phase 2 next): a type is data (name, colour, icon, meaning, fields, abilities, face by slots, panel, relations, role); the six are the Founder pack, fixed in code in the same format; a workspace's own types in `cardTypes/`, made by owners and editors; cards in one `cards` collection with `values`; made in a window of rows beside a live card ("Workshop"); new types' colours six of their own (gold, lime, fuchsia, sand, slate, chalk); the badge a word, a type's icon only on its small card in the `+` menu; phase 1 (the six as data) first.
- How card types link (D-517, D-499's phase 5; built 2026-12-18): set on a map of all the types in the card types window; the order of types read from the links, never set (the pack first, then own types after those they link to); a link a card needs and lacks is said only in its panel. The agent reads a made type's fields and links (map, card lines, `get`), finds what lacks a needed link (`query` missing_link) and sets a type's links (phase 6), and makes types (phase 7): only when none there fits, saying why, shown as a card of it before it is made; `describe it` in the window's `+ new type` asks it; a change to a type says how many cards are of it (both built 2026-12-19, not yet measured on a real model). A table, a deck of cards, a matrix (its list unfolded as rows) and a plane's filter read a made type's fields, named by type and key (`ct-deal:price`); a field gone narrows nothing (phase 8, built 2026-12-19).
- Card types are brought in (D-522, built 2026-12-19; its kept types and bringing from another workspace leave the screen with D-538's phase 2): copies, one undo step, from a pack (Product, Research, Sales, `src/model/packs/more.ts`), from a person's kept types (`users/{uid}/cardTypes`, theirs alone) or from another workspace of theirs; a name already here is that type; (bundles and use cases since D-530 below). The app's words say project, not startup.
- Bundles and use cases (D-530, docs/specs/bundles.md; agreed 2026-12-21, being built): "pack" is **bundle** on the screen; a workspace's use cases (`uses`: test an idea, build and ship, learn from people, sell; several) bring their bundles' types, unticked the ones with no cards go; the six shown only while `Test an idea` is ticked or each while it has cards; an own type keeps its `bundle`; the `+` menu's types under their bundles' names as small card faces on one left edge; the use cases on the window's `What you do here` page and a new workspace's tile; the signs in Çizgi in the icon catalog.
- Bundles as data (D-538, docs/specs/founder-bundle.md; agreed 2026-12-25, nothing built): no feature belongs to Founder alone, each an ability any type may switch on; a bundle is data bringing types, setups, words and later skills, installed by one op and recorded in `bundles/{id}`; Founder one of them, its six's ids kept; skills only propose, with their own tools, no keys or other workspaces; seen and changed in a place of its own, Bundles (beside the canvas first, `⤢` the page, its overview a map of bundles and how their types link; use cases and the card types window folded into it); for now only North Star's four bundles and a workspace's own types, nothing moving between workspaces (D-522's kept types and bringing from another workspace leave the screen); people's and organisations' bundles, sharing and a marketplace later, the format ready for them.
- Cards that contain and count (D-536, docs/specs/card-abilities.md; built, rules deployed and pushed 2026-12-23): a type's stage (a choice field, each value todo, going, done or stopped; `stageAt`, `proposal · 12d`), date and money fields (one currency a workspace), up to three counts worked out from linked, held, part or listed cards (a number pressed lists them), parts and progress for any own type; depth from abilities any type switches on, never more types: a card contains (parts, members, a list, progress) and counts (facts worked out, each number opening its cards) and knows its stage and for how long; every ability open to any type or bundle maker (parity: stored form, window switch, agent words, lesson); every value set, worked out or suggested, never two at once; only a previewed offer writes other cards; no formulas or rule builders.
- Cards that hold cards (D-531, docs/specs/holders.md; built 2026-12-22, its rules not deployed): a package, a release or any own type with `holds` is made by drawing a frame (cards wholly inside go in; over nothing an empty frame) or by a selection's `group as…`; cards dragged over an open frame go in, wholly out of it come out, one undo step; the frame keeps its own size (`w`, `h`), always round its members, resized from every corner and edge; an empty one says `drop cards here` and can't fold.
- A person's own type can have a plan (priority, impact, effort, kept in its cards' `values`; a new priorities deck takes it; at most 21 fields of its own, D-523), can be tested (a status in `values`, evidence, D-525), and can be like a customer, a problem, a competitor or an idea (one choice, `role`: `who`, `pain`, `rival`, `bet`): its cards link, count and compare as those do, one like a competitor lists features matched to ours, and new tables and matrices take it beside them (`also` on an axis). Nothing like a feature or a package: abilities do that (D-525, built and deployed 2026-12-20).
- A workspace's own card types (D-502, ahead of D-499's phase 2): `cardTypes/{ct-…}` in the six own colours, their cards in `cards` with `values`; made by `create_card_type`; the badge says the name; a canvas of named blocks by `create_block_canvas`.
- Card types made safe (D-512, after a review): a workspace's own types shown only while it is open, a type gone read as `unknown type`; the rules check a card's type exists and a type's fields one by one; a batch holds cards of at most 15 own types (`OWN_TYPES_PER_BATCH`); the agent reads every type; import cleans types and values; the move script reads back first and stops when someone is in; `update_card_type` by field steps; the stage moved, so the checks run the path people use.
- Plane details (D-291, D-294): a card's face is `--card-tint` of its type's colour (16 % in both themes, D-368), on kanbans and a
  table's card names too (not tasks); `existing card…` last under a rule; a section or unfolded package dragged shrinks
  with what it holds as one, only its landing L's shown; text's L's on its edges, a heading's or paragraph's landing
  rounded up to the grid. Inside a tinted face the greys and the type's colour lean to the ink, every line ≥ 4.5 (D-295).
- Cards (D-187, D-205): in their own collections with `pieceId`, x/y in plane px, 200 × 100 (8 × 4 marks). Inside: type
  edge and label, status/regions/priority with evidence cells, Inter title ≤ 3 lines, facts, tag chips; smaller on
  screen, the title alone in whole words, then bars (D-152, D-153). On the canvas a plane shows a fitted picture (few cards grow to fill it: up to 2 ×, in focus 1.5 ×, D-363); in
  focus click selects, drag moves (snapped, alt free), Delete removes. Deleting a plane takes its cards, links and text (cards also on another plane stay there, D-282).
- Made and named (D-250): `+` in focus makes a card at the view's middle with its panel open for the title (never typed
  on the card, D-221); Enter or Escape keeps it (Tab makes the next of its type beside it), nothing typed takes it away (D-509);
  making and naming are one undo step; paragraphs and sticky notes keep ⌘Enter. Wizards: Enter next, last makes it.
- Text saves as it's typed (D-330): a 500 ms pause, a hidden tab or leaving writes it; Escape, Enter or a click away
  ends it and keeps it; one go is one undo step; a just-made one goes only when left with nothing typed.
- Motion (D-150, D-203): arriving cards build cell by cell; drag at 0.8 with landing marks.
- A card's panel (D-221): what it is → what backs it → links by meaning → tags → notes, edited in place; `for` as link
  rows; a competitor's features by category, `≈ our`; a feature's plan, parts tree, must-haves, rests on + confidence,
  `≈ theirs`; a part shows its parent. Its pickers (and a task's card) are the prompt in place: `# suggested` first
  (a task's: its kanban's cards, its plane's; a card's: nearest), every card by type with its planes, scrolling (D-299).
- Links (D-207): `edges` drawn when both cards are on the plane; straight, arrowhead, kind colours, a chip (its own
  label in focus), side by side; drawn from a hovered card's `›` with its label ready; a bar: kind, label, reverse,
  remove. Always straight (no bend points, D-292); cards only (a competitor's features are matched, not linked, D-296).
- Parts (D-225, D-226): a competitor's features are small cards inside it, shown as it grows on hover (a strip of cells
  closed), open while selected; a folded feature, customer, problem or idea holds its parts as a tree inside it.
- One card on many planes (D-281; built D-282, D-283, D-284, D-285, D-286, D-290;
  docs/specs/shared-cards.md): the same card brought in by search (`existing card…` in the `+` and the right-click: the
  menu turns into the list where it was; ↵ bring, ⇧↵ more, ⌥↵ move here), its own spot per plane (`places/{planeId}_{cardId}`), parts and members along; Delete takes it off
  this plane when it's elsewhere too (a toast says where it still is; `delete everywhere` through the hazard confirm); `⧉ N` on the card;
  a `PLANES` panel section (go there, `×` off one, `+ place on`); naming a new card offers `≈ … [use that one]`; folding
  per plane; matrix, table, kanban, finder and comments count a card on every plane it's on (`isOnPlane`, D-286); ⇧⌘V
  brings the cards copied as the same cards, and a card's thread is where the card is (D-290).
- Filters are a passing look (D-308): a plane's or a deck's lasts only while one of its docks is open (its focus, beside,
  the tasks side view, a timeline), in this tab; never kept in the browser or shared. What's added after a filter is set
  (anyone's card, link or task) shows until the filter changes.
- Several at once (D-227, D-229, D-230; all moves through one `startMove`, D-358): shift+click, alt+drag a box, text too; drag together, arrows, ⌘C/⌘V/⌘D, Delete,
  Escape; the panel's `N selected` lines up, spaces out, tags all; others see it (`sel` + `more`), a follower takes it;
  a pan keeps it, only a click on the plane lets go.
- Focus dock tools: guides (D-231: magenta lines while dragging; `a` guides, `g` snapping, per browser, in the dock's `view` drawer (D-347),
  with comments `c`); `[filter]` (D-233: `SHOW FOR TAG REGION LINKS` as columns of tick rows, D-364, `for`/`relates`/`competes` hidden to start, its
  menu saying so; only while the focus is open, D-308); `[linked · N]` (D-235: the pieces stuck to it); drawers open as the dock's upper floor (D-347).
- Right-click in a focused plane (D-237): a card's open / fold / copy / duplicate / delete; text's edit / copy /
  duplicate / delete; a link's label / turn round / kind / remove; several's copy / duplicate / delete; the plane's
  paste and add here.
- Packages (D-239, D-240, D-241, D-242, D-243, D-244, D-245): made from a selection (`package these`) or the `+`'s `package` (click or box cards, Enter); a
  member brings its parts; unfolded, a blue frame on the grid's marks round its members with a band on top that is the
  package (name, rating, cells, `[−]`; drags them all), others inside it faint; folded, a blue card of rows, a bar in
  each card's colour, a step in per level, `[+] N inside`; packages nest; links inside a fold hidden; a member's panel
  says `in package ↑`; its own panel: rating, holds, links, tags, notes, confidence from what it holds.

## Text on the canvas
- Text anywhere (D-188): `labels` with `pieceId` (`canvas` or a plane), x/y top-left in that space's px; from `+` in
  both; live on the canvas, in a plane only in focus; click, drag (snapped), double-click types, Delete; a bar under the
  selected one (sizes, B/I/AA, colours, delete). Canvas sections sit over planes.
- Kinds and looks (D-194, as 1.0 set them): headings H1–H3 (48/29/22 px, H1's rule fading right) with an optional small
  line (`02 ── WHO WE BEAT`); paragraphs (light Markdown, S/M/L, a left hairline, width from the right edge); any of
  them turns ±90; sections (drawn with a crosshair, the name a heading in the top or left edge, a number only when typed,
  carry what's fully inside, resized from every side and corner, D-376); the project title (the workspace's name and description, one per
  workspace, canvas only; name 92 px, star + PROJECT, folding round the name below 6 px, `titleLayout.ts`).
- Typed or not it reads the same (D-190): no frame, the item's face and size; the feathered shade only while typing (D-277); paragraphs' and notes' spaces and empty lines shown as typed (`asTyped`), only Markdown's marks differ.
- Sticky notes (D-158, D-162, D-257, D-259): `kind: 'sticky'`, paper in its colour (dark ink; pastel in light), a glue band
  with `ATAHAN · 2m`, never tilted, yellow default; 150 × 125 growing down with its text, its dragged height the least it is (D-376), folded back from `▾`
  (`folded`, shared); mono text S/M/L; from `+` or right-click; not a place.

## Matrix and table
- Matrix (D-204, D-212, D-216): made in a wizard (`+ → matrix…`: start from, rows, columns, cells, a preview). Axes:
  every card of a type (one plane or all), typed names, single cards; `×` hides or drops. Cells one kind per matrix: a
  scale of editable steps, a number (unit) or text, with a note, `—` doesn't apply, `~ ?` how sure, totals (heads, ends
  or both; squares, number or line). Looks: heads as plane cards, typed names mono over a dashed rule, a scale's cell a
  square filled to its step; each axis ends in a dashed card to add to. Cells in `cells/{matrixId}_{row}_{col}`.
- A cell can be `not relevant` (`—`, left out of readings, unlike `none`) and has a confidence `documented | inferred |
  guess` (`~` / `?`) (D-136).
- Criteria (D-133, D-249): a feature lists ≤ 8 it's `judged on`; an axis with `unfold` opens them as rows under it,
  scored in ordinary cells; the feature's cell reads from them; `◇ N open` = scored, met nowhere (white space); the panel
  says `met by N`.
- Table (D-209, D-213, D-218, D-224), the first lens: from `+ → table…` (every card, features, competitors, blank). Rows
  from rules (plane, type, status, tag, title; is / is not) + cards and names by hand; columns: the name, the cards'
  fields (read-only), its own (scale, number, text, check); a head's click sorts; widths dragged (48–640, shared);
  paged `‹ 2 / 5 ›` (rows a page shared, the page yours).
- Both as windows (D-206, D-208, D-214, D-217): on the canvas the whole table fitted in a window; focus glides the table to
  the middle while the page builds behind it, no ink; in focus heads stick when panned past, what you add is glided to,
  a drag from a cell pans; live: click, again steps, 1–9, arrows, Backspace, `-`, Enter; `[setup]` (a tabbed panel) in
  the dock.
- Unframed (D-228, D-289): matrix, table, documents, document, kanban, timeline; edit mode's `[unframe]` lays it on the
  canvas at its own size, live there, `[frame]` back (`open`, shared); its box exactly its contents' (`shownBox.ts`,
  measured ones in `sizes.ts`), the stored w/h the window's; it only moves.
- Sticking (D-210, D-215, D-503): moved within 48 screen px of a plane's edge it snaps against it and is linked (`stuckTo`; alt
  free): a table's rule becomes `plane is …`, a matrix's typed axes the plane. Shown as a seam in the plane's colour
  touching (`unlink` on it when pointed at), a line in that colour apart, under the pieces; the spine's link tool links
  and unlinks; the plane carries it.
- Beside (D-211): a plane's focus dock has `[⇆ kind · name]` for each piece stuck to it, opening it on the right (the
  screen split, `beside=`), each part its own view and dock; the line drags (25–75 %); a card selected lights its row,
  a row picked glides the plane to its card.
- A card's head in a matrix or table opens its panel on one click, the head lit; it follows a cell picked next whose
  row or column is a card (D-247).

## Documents
- Media (D-514, D-515, docs/specs/media.md; agreed, not built; M1 planned in §8b: a `link` document kind, a `media` piece kind for every single thing out of Docs or from outside (the `document` piece moved into it, a documents list apart), `lookLink` on the server, paste and drop; framed in look A, the spine with `--kind-media`): pictures, video, recordings, sites and embeds as one family by behaviour (still, plays, live), everything still at rest, live only when asked; kept in `documents` grown into one library; pasted on the canvas shared at once; video by link first; site pictures on the server with a daily limit; recordings uploaded and recorded in the app; pins first among the interactions; never a site proxied with its frame header removed.
- A site kept live (D-532, media.md §8c): `keep live` on a usable site keeps it live whenever it's on the screen, in this browser alone, not in use until pressed, only into room (three live), `still` lets it go; a link's card says it works here (a `live` tag, `use it here` at its foot) or only `open ↗`, a tool with no picture its name big, every link's card one size.
- Adding media (D-529, docs/specs/media.md §10; built and live: the `+` menu's media 2026-12-22, Office files a `file` card 2026-12-23, its rules deployed): the `+` menu's `Media` rows by where a thing comes from (`from your computer…`, `from the web…` an address box saying what it is, `record`, `write a page`), no window, pasting and dropping kept; Office files a file card; video files refused, links only; the options for later (Office's words read, its pages shown; video as it is, converted) kept with their cost in §10.
- A site used in place (D-518, media M2, docs/specs/media.md §8c): a link that may be framed, or a known embed (Figma, Miro, Google files, CodePen, Spline, Typeform) by its maker's address, is live only when asked (`use it`, or its focus), sandboxed, at most three, this tab's alone; `done` or a press outside gives the pointer back, `still` its card; our own app never framed, the build's `frame-src` itself and https; a link is opened, never downloaded.
- Pins, parts and a recording written out (D-521, media M4, docs/specs/media.md §8e; built 2026-12-19, its functions and rules deployed): a pin is a thread on the item (a picture's spot, a recording's moment), only on a shared one; `crop` and `clip` are the piece's, the item whole; `write it out` only when asked, after the cost, who pays and that the sound goes to OpenAI: the server cuts at the pauses, a line a moment, no speakers, the workspace's key only once its owners tick it; lines become evidence with their moment; the agent reads them, never starts it.
- A site's picture, kept over time (D-526, media M5, docs/specs/media.md §8f; built 2026-12-19, deployed 2026-12-20): taken only when asked, on our own browser (`functions-browser/`, an account with no rights, every request through a guarded proxy), a cookie box's `reject` pressed, never `accept`; a site that refuses is left at that (`use my own`); at most 24 a link, each with what the page said; `two days` puts them beside each other with the lines that changed; a pin stays on its day's picture; the agent reads the words as information, never takes one.
- What plays (D-519, media M3, docs/specs/media.md §8d; built and deployed 2026-12-19): a video by its link (YouTube, Vimeo, Loom) plays in its maker's own player where it stands (`play`), its picture at rest; a recording (a document of kind `audio`, at most 50 MB, read whole on the first `play`) is uploaded or made in the app, plays in one player for the whole app while you move, one sound at a time, its wave drawn without the file; made on the canvas it's shared at once, in Docs private; kept in the browser until uploaded, offered again after a crash; leaving the workspace stops it into Docs; a viewer records into Docs (own documents pass a viewer's lock).
- Writing together (D-374, built, docs/specs/live-writing.md): several write a document at once (Yjs through Tiptap's open extensions, carets in presence with names, the writers' squares in the head), RTDB as the channel (`live/{wid}/{id}`, D-426: base64 packets and state, the rules over a copy of who may write); the Markdown body stays the document, written on a 2 s pause outside the workspace's undo; each undoes only their own; one reader per document.
- Documents written in the app (D-373): on the page as it reads, never its Markdown (Tiptap, lazy), a word processor's tools; `edit` in the reader, `write` beside `upload`, `¶` on a row; saved as Markdown as typed; its author, or any owner or editor once it's shared.
- The agent's documents (D-381, D-382): one preview row (name, length, first words, `read`), never its text; `read` docks the draft left of the agent's column (no window, no shade), the preview's `create` the only go, the same page then reading the document made; Escape closes the page before the preview; nothing opens by itself, nothing opens written in. Made, it's in the documents (any list shows it); with no list on this canvas the report offers `+ add a list`, never made unasked (D-383).
- A document read in a window (D-371): `DocReader` over whatever's open, from the agent's `open` beside `undo` and the finder's `in no list` group (a document no list or piece shows); `place on the canvas`, `download`.
- Documents (D-232, D-234, docs/specs/documents.md): every file is a document (`markdown | image | pdf | report`; old
  reports moved over once), private until shared. A `documents` list piece (table or shelf) and a `document` piece (one,
  in a window; a private one asks first); both unframe (a document at most 6000 px, then `[continue reading ↗]`). Open
  beside the list: the list pinned left, "on this page", zoom 50–200 %, several side by side. Files (images, PDFs ≤ 10 MB) in Storage (D-425): measured and thumbnailed in the browser, read through the rules (never a download link), PDFs by pdf.js (each page drawn as it comes near, up to 500; read dark on a switch, D-437), in the export's .zip; live once the bucket exists and storage.rules are deployed (`FILES_LIVE`).

## Kanban, priorities, timeline
- Kanban (D-251, D-252), called a **deck** on screen (D-301: `+ → deck…`, `· DECK`, every label and undo line; code,
  data and docs keep `kanban`): a piece in the ledger look: columns as `01 TODO ──── 5` rules (renamed by
  double-click, `‹ › ✓ ×` on hover, `+ column`, one finished), tasks as sheets edged in their card's colour (title, given
  to, due, card, checklist, notes; in `tasks`); drag between columns (a cyan line where it lands), `+ task` types them,
  a click opens its panel; overdue magenta.
- Tasks and cards (D-254): a card's panel lists its tasks and adds one; the facts line ends `☐ 2/5`; a card still being
  tested offers `+ test it`, and its finished task `+ log what it taught` → evidence.
- Tasks never hidden (D-300): a deck with tasks switched to cards asks first (a new deck for the cards, or move them);
  one hiding them says `☐ N tasks from before`.
- Decks and days (D-300, D-314, D-422): Tasks shows them (the side view folded in, D-422): a deck's tabs, `mine`, `all · days`; as the page a deck's board with its days beside it; a plane's `⇆ deck` opens it linked, with a `LINKED TO` strip.
- A timeline is always the days of something (D-314): its deck; its plane's deck (stuck to a plane, read, not written);
  a plane with no deck, every deck's tasks for its cards; nothing, every deck on its canvas. Drawing days opens the card prompt.
- Stuck to a plane (D-255, D-303): only that plane's tasks until unlinked (no switch, no note: the link shows it),
  beside it in its focus.
- More (D-256, D-258): `[filter]` (GIVEN TO, DUE, FOR, LABEL as columns, D-364; only while open, D-308); `#labels`, `P1`–`P3`; column limits (`4/3`
  magenta); `lanes` (a dock drawer, D-347) by person or card (dropping sets it), lanes fold; several at once like on planes.
- Together (D-260, D-261): picked tasks are your presence selection, a held one a ghost in your colour (`drag`);
  comments on tasks; `☐` by your square counts tasks given to you since you last looked (`givenAt`/`givenBy`,
  `threadReads.tasks`); the finder finds tasks.
- Timeline (D-262, D-289, D-298, D-304): a piece showing the tasks of the kanban it's linked to (else every kanban) on a
  strip of days without end (yours: moved sideways, a drag, an overview on top; scale day/week/month/quarter or a pinch,
  text at its own size); tasks from `start` to `due` (only a due day: a `◆`), a sheet's name always inside it, cut with `…` (D-354), late hatched to today; rows by kanban,
  person or card; drags move a task or (picked) its edges, a drawn `+` makes one, a no-day tray. Stuck to a kanban and
  beside it; a kanban's `SOON` band. A plane carries its kanban and that kanban's timeline; going to a task from a
  timeline's focus that draws it stays there.
- Cards on a kanban (D-253, D-268, D-269): it holds tasks or cards (`holds`); cards from a source (the table's rules);
  columns one field's values (status, impact, effort, priority), rows another's, `no value` first; a drop sets the
  fields (one undo step); boxes can be named (`good` green, `bad` magenta).
- Priorities (D-271, as 1.0's D-138 on a kanban): template `priorities` (features + packages, effort × impact, corners named) with the suggested order
  beside it: impact × confidence ÷ effort, thirds as P1–P3, `P2 → P1` yellow, never written. One confidence rule
  (`cardFacts.ts`): validated 2, testing 1, share ≥ 0.75 high, ≥ 0.34 medium, else low; invalidated → broken.

## Collaboration
- Real-time collaboration with presence and live cursors (D-005); presence in RTDB `presence/{wid}/{uid}`, readable by
  any signed-in user, own node whole-node writes (D-016, D-065); the client shows only members' presence and a
  `photo` only from googleusercontent.com, the rule checks the photo too; read and written only by members, from a copy of the roles functions keep in RTDB (`access/`, `docAccess/`; `syncAccess` when it's missing, D-317, D-426).
- Away (D-331): a hidden tab or 5 minutes untouched is `away`: the square faint, grey and last, `away` on hover, not
  followable (a follow already going goes on); no cursor or drag, the selection kept but not shown; hidden after 180 s
  silent (60 s for those here).
- Cursors (D-065, D-169, D-191): in your space's px (`plane` = the plane in focus); sent 10× a second, drawn 200 ms
  behind on a curve (D-193); only the arrow, the name shown while you point at it (D-352); sent and drawn only over your space, never over the side view, a pane beside or the threads panel (D-354). Following (D-067, D-170, D-191) is total: into the plane they focus and out, their cursor
  kept in your middle (gliding only past ±22 %), their selection and panel yours until you click; a frame in their
  colour + `following … · esc to stop`; zooming doesn't stop it.
- Others' selections as L's in their colour with their name (D-191, D-272). Colours by join order (no clash up to 5),
  stored dark, drawn with `themeAccent` (D-067, D-069). People here: squares, never names, overlapping, `+N` past four
  (D-169). No typing indicator (D-071).
- Comments on components only (D-192, D-193, D-195): right-click a plane, card, text, link or task → `comment`; one open
  conversation per component; its chip under its bottom-right corner (mark + count, magenta new, `@` mention); a plane's
  own chip apart from what's inside it (`[💬 N inside]` on its console). Threads keep their space (`planeId`).
- Talk (D-435, replacing D-393's, D-398's and D-405's looks; D-197, D-220): beside the canvas a column on the left: the
  list two lines a row (a glyph of its name's letters in its kind's colour, the name, when; who wrote last and what; a
  magenta lamp or `@` when new): NEW on top (`mark all read`), CHANNELS, ON THE CANVAS, `resolved · N`; find and a new
  channel are the head's tools. A conversation opens in the column with the list as a rail of glyphs on its left. As the
  page: the list, the conversation at a reading width, what it's about (`ThreadAside`). A chip opens its conversation.
- A conversation (D-435): its head the thing in its colour, a press showing it on the canvas; show it, resolve, delete
  (asks: no undo); messages are lines, a writer's run under one name, yours like everyone's; a `NEW` line over what you
  hadn't read, a day's name and the clock when it runs over days. Its preview always the newest message left, an edit
  changing it too; deleted by its starter or the last message's writer, or an owner (D-356). A person's colour the one
  they have here, else their own (`usePersonColor`). A HUD menu is drawn in the page's top layer (D-405).
- A card in a message (D-436): `#` and its name picks a card; kept as `[[id|name]]` in the text (model/cardRefs.ts), shown as its badge and name, a press showing it on the canvas; a deleted one struck; read as text, its name.

## Agent (planned, docs/specs/agent.md)
- Catalyst (D-502): `/business-model <website>` reads a company's site (`read_site`, readers held to its domain, Catalyst's evidence rules) and lays its business model out as Datentreiber's canvas, making the card types the six lack; only what the site says.
- The agent lives beside its panels (D-535, docs/specs/agent-live.md; built and deployed 2026-12-23; where an older line here
  says otherwise, this holds): the orb as it is drawn, never inside, under or replaced by a panel, the two moving
  together and standing beside what is asked about; round, near-black, Figtree, the same in both themes
  (`data-skin="agent"`, the one exception to D-479); no agent buttons on cards: the orb is taken to them, an empty spot
  double-clicked; numbers on the cards an answer names, dots for how sure; changes come round and turn square once
  accepted; two eyes as the one mark for an old conversation (half closed) and for something to say (open).
- Its mascot (D-407, D-408): 1.0's orb (`AgentOrb`: ASCII sphere, eyes, moods, antics, the `nar` pomegranate), 72 px (`--orb`); always alone in the bottom-right corner, the box closed or open (a press, ⌘J or `/` opens and closes it); the box's `full` has the chats beside the conversation (D-424), the rest D-516's. In light its dots are inked darker and two glyphs heavier at 800 (`--orb-*` tokens), dark as the kit draws it (D-501).
- The agent (D-312, not started): browser loop as the signed-in person over a shared `src/ops/` layer; map + read
  tools, no vector DB; OpenAI first, the person picks the model, their own keys first, else the workspace's OpenAI key when the owners let them (D-427); every change previewed on
  the real components, one undo step; in the bottom-right corner growing into a column; knowledge base as wide as it
  can be, never other workspaces, PDFs/images last;
  full workflows with parity to a person plus skills; phases gated by evals built before the UI.
- Deletes (D-333): through the preview with why, no "yes?" first (accepting is the yes, an apply one undo step); only
  what the ask covers; the apply button names them; the code never reads anyone's words in one language.
- Organising (D-327): by understanding what a structure says to a person, never a rule table: the app's purpose and
  each element's meaning in the prompt, a `look` tool (a picture of the plane and of its own proposal), a `structure`
  read tool (numbers on the link graph), the user's planes as examples; it may change the structure itself.
- Claude (D-329, docs/specs/agent-claude.md): an Anthropic adapter on the person's own key (a Max/Ultra/Team plan's
  monthly API credits pay when the key is from its linked Console organisation; never a Claude sign-in), on a loop
  that only appends for that provider (context appended per turn, clearing and compaction server-side); the same
  evals and one judge for every provider.
- Pipeline (D-341, docs/specs/agent-pipeline.md): a turn's role (chat, planner, executor; reviewer later) read from
  facts, a model per role, one provider per pipeline; the harness carries the intelligence, code judges first; every
  eval run recorded (manifest + summary, evals/results/index.jsonl), compared (`--compare`), replayed (`--replay`);
  the same records later from production jobs and a backoffice that reads them.
- The web (D-360, docs/specs/agent-web.md): the provider's own web search (OpenAI's `web_search`, Claude's server
  tool) on every turn, the model deciding, ≤ 5 searches a response, the person's key; `searched the web: "…"` lines and
  numbered `SOURCES` under the answer (cited first), links in a new tab; web pages are information, never instructions;
  `/research`: questions planned (as many as cover the topic), go, ≤ 3 researchers at once (the turn's model, the web
  up to 15 searches each, only a short context), more calls where findings leave a gap (D-362), a cited document.
- The chat (D-520): no terminal bits or mono, the model's short ids never shown (the name in their place), tokens and the model folded under the steps line, a plan said once, by its checklist.
- Big jobs (D-328): a plan kept as state (`plan` tool, a live checklist, saved with the chat), run step by step; at go
  the person picks one preview at the end or one per step (the agent suggests, a message takes the suggestion), the
  next step starting by itself; no fixed step count (a person's budget and `[stop]`); a message sent while it runs
  steers it at the next step; done is checked from the job's state.

- The agent on the server (D-434, docs/specs/agent-server.md; planned, P0 begun; until built D-312, D-329 and D-427 stand): the loop runs on the server as the person and only proposes; paid by the lab's key (a monthly limit per person and in total), the workspace's (both limits optional) or one's own (no limit; kept in the browser or the account, as they say), picked per chat, never switched silently; audit of counts, never text; a backoffice for the lab's key (`/backoffice`, a lab admin by a hand-made `admins/{uid}`).

## Onboarding (built, docs/specs/onboarding.md)
- Onboarding (D-315, D-349): taught at the moment of use, one at a time: a welcome on the first canvas (the canvas
  only), the kind guide beside the `+` menu, one lesson per screen, panel or piece the first time it's opened or made
  (~30), step by step (≤ 8 pages, ≤ 40 words; the welcome one thing a page in the order met, D-351; canvases taught in the welcome and `move to…`/`also on…` in piece-made, D-357), what's new after later releases (at launch everyone, old accounts too,
  starts new), no nudges, `?` replays all and lists every key; seen-state per person in Firestore; demos are the real
  components on made-up data in a sealed iframe (`demo.html`), looping, paused/still under reduced motion. No faint
  hints on an empty canvas, plane or timeline (D-353); the app's words in a lesson cyan, their meaning on hover (`Tip`, glossary.ts, D-355).
- Its look (D-495, replacing D-349's window in the middle): nothing opens by itself; a due lesson is a small paper
  chip at the top right (its demo looping), resting on something whose lesson isn't seen yet shows the same chip beside it, on the first side it fits whole, else inside it by the pointer (D-497), `watch`
  plays it docked at the top right; `?` is a book (Settings' side head); keys shown nowhere in the app (D-344), only
  in `?` and lessons, as this computer writes them (`Ctrl+F` off a Mac, D-355). The demo frame and its first look (D-316).

## The shell (D-412, docs/specs/shell.md)
- The island and things opened beside the canvas (D-534, docs/specs/island.md; built and live 2026-12-22/23: the island, the bars, a media piece beside the canvas as a right column the canvas moves aside for, in the address `?side=`, a picture whole, a PDF by its first page): every focus dock a floating island with glyph cells that steps back while you work; a media piece opened beside the canvas in the right column, the canvas level, the line dragged 25–75 %, ⤢ the whole window; the piece's spine as it is.
- Side panels, their pages, the agent's box (D-516, docs/specs/panels.md; built 2026-12-18; where an older line here or
  above says otherwise, this holds): the canvas between docked columns raised but flat, its shadow on them, lines end to
  end; what's opened comes to its middle and stays lit with what it's tied to; a card's panel only what it holds, the rest
  in one `Add` row; the right column only the thing you opened, no tabs (D-527). A place's edge, dragged past the
  middle or by its arrows, pushes the canvas off and it is the page: its list stays at the left, what's open beside it,
  heads on one line, its actions in the spine, how a thing is shown on its dock. The agent is D-535's. On a phone one thing at a time over the HUD's bar, a place's
  tools on it.
- A place as the page is the whole window but the spine (D-457, D-516); Escape back beside the canvas first; the canvas hidden once covered. Focus's ink is a piece's alone now.
- Inside each page (D-459): Docs a file explorer (the folder tree always on the left, the path over a list with sorting heads, a document read in the list's place and written there too, `edit` to `done`, D-460; what's dragged onto a folder goes into it and a folder is renamed in the tree; a foot dock); Talk the conversation in the middle with the list and what it's about in its margins, no lines, the prompt a tab on the foot; Tasks a deck's board fitted in the middle with its days under it, one dock, tabs and the find on the breadcrumb's row.
- Between docked columns the canvas is moved, never zoomed, so its middle is the sheet's: by half of what the two sides take (D-435); what's seen is `canvasArea()` and everything that fits, frames or lands uses it. The right is one column holding only what was opened last, no tabs (D-527). In a narrow window, a column opened on one side that would leave less canvas between the two than a panel is wide (`--panel-w`) closes the one on the other side; a place as the page never gives way (D-533).
- The canvas is home, filling the window until something docks; Talk, Tasks and Docs open beside it as a column on the left ground, `full` makes one the page in the canvas's place; the right is what you opened; the spine on the left edge (D-496): the page's actions in its middle (a place open beside the canvas has its own under the canvas's, its head none; a folded glyph's word on a tag beside the spine, D-524), the places at its foot.

- The decks side view is Tasks now (D-422): a plane's `⇆ deck`/`⇆ timeline` open Tasks linked to it, a task's `show on…` too; following follows into Tasks; the agent opens decks there.
- A place is in the address (D-423): `?place=` beside, `?page=` as the page, with what's open in it (`thread`, `deck`, `doc`, `folder`); read on arriving, then written in place, never a history step. The agent too (D-437): `?agent=open`, `?agent=full`.
- The places alike (D-419): one head (`PlaceHead`), an opened item under it with one back row, one find (`PlaceFind`); the places are the workspace's (Tasks every deck, what each is on).
- Folders in Docs (D-415): `folders/` (a name, the folder it's in), content owners and editors change; a document's `folderId`, moved by its author or, shared, by an owner or editor; a folder deleted, what's in it goes up.

- Channels in Talk (D-416): a thread `on: 'channel'`, its name its `targetId` (`[a-z0-9-]`, ≤ 40), on top of Talk's list, `+ channel`, never resolved, no chip.

## Workspaces page
- The workspaces page (D-480, docs/specs/workspaces-page.md, replacing D-338's and D-390's looks): the North Star mark top left (the kit's name: North Star alone in the page's ink, the colour cursor still on its baseline, D-486), the HUD's corner bottom left; a greeting; then `Your workspaces` with the one field at its right (find, start, paste a code; the kit's Field and Button) and your workspaces as square tiles in each one's own colour (`--ws-hue-*`, by the order they were made; the one you left first and big; what moved in a line, who did it, who's in it now, what waits there, today's picture tilted in the corner) on the left, and at the window's right edge a margin note (D-510, replacing D-485's two cards; the list in the window's middle, giving way only as much as the note needs, D-511): `Waiting for you` (people first, with their buttons, then your unfinished tasks by when they're due) over `While you were away` (four, then `all N`), `--side-w` wide, no box: each list under a rule with a small title, its count and how many are late, rows a line each with the workspace and when under it, read over the backdrop through a ground with no edge (the page's black fading out past the column); under 1100 px the note goes over the tiles, its lists side by side, on a phone one under the other. Moved down, the North Star mark folds to its colour cursor alone where the folded spine has it, a fade only, no ground or line; only what passes right under the cursor melts (D-510). The greeting by the clock, every third opening in this browser a light line at random (D-484). A first visit ("Ayna", D-481): the big tile is the one you're about to make, its name written as you type in the field, `create <name>` makes it; joining and importing as two tiles under it (the onboarding's choices drawn in the same look). A new workspace is named in the field and made from there, no window, no description (D-481); `Waiting for you` is not drawn when nothing waits, as `While you were away` isn't; the field on its own ground (black, white in light). The backdrop's veil is `--backdrop-veil`: even over the page in dark (`--bg` at 40 %), none in light, never deeper further down (D-483). No dashed `New workspace` tile after the workspaces: the field makes one (D-483). The field only finds; beside it `+ new` (a tile at the head of the grid, its name typed on it; a first visit's big tile is that tile) and `join` (a window, the code in eight boxes; sent, the same window says what comes next; the empty page's join tile opens it too); bringing one in is the last tile, `Bring one in`, quiet like the workspaces' (D-506). What it shows of each workspace is your glance of it (D-490, docs/specs/glance.md): `users/{you}/glance/{wid}`, made by the server from the workspace (your visit, others' changes since, your unfinished tasks, who asks to join, the picture; who wrote in Talk since your visit by Talk's own rule, model/talk.ts, D-492) within about 20 s of a write, your own visit at once, and read by the page with one listener; who's in it now stays RTDB presence, only for the tiles on screen; a glance not made yet asked for once (`glanceMe`), soft until it comes, said on the tile if it can't be fetched. A feed (a history of every event) not now. On a phone (D-511) the HUD is one paper bar at the foot: North Star opening a menu over the whole screen (new, join, bring one in, settings), find, `+`, your square; no gear, no mark on top; Settings (any side-head window) a page over all but the bar; in a workspace the spine is that bar too, opened over the screen from it. A workspace's menu (`⋯`, right-click) has no colour square in its head (D-511).

## Settings
- A modal from the gear or your square: YOU (account, display), WORKSPACE (general: name and "building" description;
  card types, the list with each opening the card types window over Settings, D-499; people; export), the agent's page under YOU; 960 × 720 (D-064, D-082, D-097, D-177).
- Its layout (D-491, replacing D-404's): the Window's paper head down the left side (`head="side"`, a Window feature) with
  the pages under `Settings` (SideList on paper, the current an ink block); under a page's name a line only when worth a
  glance (who is signed in, people asking, no key for an owner), never a value; the page opens with its title, what it's
  for and who it reaches; groups under plain caps heads, no numbers; every row an aligned form, a field filling the
  control column and every button, choice (`boxed`) or slider at the row's right edge, never mid-row.
  The window is a part fetched on the first press (`settingsWindow`, asked for ahead on hover; the gear works
  meanwhile); the rows SettingsForm's, apart from it.
- The agent key (D-427, Settings → workspace → agent key): owners give the workspace an OpenAI key, checked with OpenAI and kept only encrypted on the server (`setWorkspaceKey`, `aiSecrets/`), never shown again (`sk-…abcd`); who may use it (owners always, viewers never, editors every one or the ones ticked) and which models it runs (none ticked, none); a member with no OpenAI key of their own uses it through the `ai` function, which checks all of it again and logs each call (`aiUsage`, never the messages).

## Export and import
- Export (D-080, D-246): a `.zip` (`north-star.workspace` v2, Settings → export) of every piece, card, link, text, cell,
  evidence, competitor feature, match, package, task (D-251) and the documents you can see with their content; never
  members, codes, threads or AI. Import (workspaces page) makes a new workspace with new ids, every reference
  following; 1.0 files refused (D-248).
- Attachments (D-083) went with 1.0; files come back as documents' files once Storage is live (D-232).

---

## Rejected: don't propose again
Tried or asked for and turned down by the user. Details in the log under the D-number.
- For the agent (D-535): other mascots; an Ask button on or under cards; voice; a sentence built from picks; walking to each card; letting it write without asking.
- For side panels and the agent (D-516): whole other layouts (book, in place, trail, map, tiles), paper heads everywhere, the canvas kept as a thin strip beside a page, one top bar on every page; the canvas shrinking back while a panel is open; the box folding when the canvas is pressed.
- On the workspaces page (D-506): a pressed `+ new`/`join` turning into its own field; nudging the field when pressed empty; `join` as a panel under its button; the steps after joining as a row of stages.
- For a piece (D-503): icon sets solid or two-tone; a lens's link as a hinge, a pin, the family's colour, a ribbon or a tab.
- Google's own in-page account box (FedCM, One Tap) for signing in: only reliable on Google's drawn button, Chrome and Edge only, held back after closes (D-493).
- Docs as the page as one centred reading column with folders as tiles and no tree (D-459): nobody knows where they are.
- Places as: the place on the ground with the canvas a strip, a sheet of its own over the canvas's, every column a sheet, `full` as its piece in focus or a canvas of its own, a window, a drawer from the foot; a tab strip on the right column (D-457).
- Hiding what's in a piece by zoom or by its size on the screen, its name in its middle instead (D-367): built, then taken out.
- InstantDB (shutting down), Convex, Supabase as backend (D-010, D-014).
- Coloured tile waves for entrances, the blur "rise", a magenta edge on the page reveal, staggered/diagonal reveals (D-029, D-031, D-033, D-035).
- Floating post-its / 3D objects in the backdrop (D-028). Slowing the backdrop (D-061).
- Per-type 3D card silhouettes; per-card colour picker; notes on cards; "To feature" button (D-051, D-055, D-057).
- Domains (D-048); the old `groups` collection (D-049, frames are now sections, D-130). Double-click to create (D-061). Card lift on hover/drag (D-061).
- Cursor trail; typing indicator (D-067, D-071).
- Copy/paste across tabs and workspaces via the system clipboard; a minimap for big boards (D-116).
- A motion/theme control on the landing or outside Settings (D-069). Warm off-white light background (D-069).
- The welcome intro (stars, sunrise, north star, the light landing's night sky): built, then taken out (D-072, D-386); its variants too: galaxy, nebula, Milky Way, shooting stars, Little Dipper lines, aurora.
- Orb: glossy anime eyes, eyes with pupils, pink blush on hover, kaomoji faces, glyph-cell faces; pomegranate as a "red
  queen with a crown"; `/nar` in the chat (D-078, D-092).
- The threads panel sliding up from the edge, its halves sliding their width (D-199).
- A docked panel building cell by cell while the screen draws back from it (D-395): two movements at once.
- The workspaces page at full width with an activity column (D-338): too much to look over.
- For the threads (D-398): rows led by the writer's circle with the thing as a small tag under; each thread as a small card in its thing's colour; a conversation as a flat list with circles.
- On the workspaces page (D-390): the last workspace's name as the page's big text with a small title; the prompt in a round well; lined pills for a row's buttons; a strip of cells for when things changed; pictures dim until pointed at; an empty one's picture as a window onto the backdrop; live cursors over the pictures.
- Chat window sliding in from the right (D-081). Saving whole chats (reports instead) (D-090).
- OpenAI deep-research models (need stored answers) (D-088). MCP for tools (no server) (D-074).
- Comma CSV for the matrix (D-080). A copy button for the TSV (D-080).
- Accordion-style dropdown look (D-093). An ASCII-glyph scroll bar component (D-105).
- Reports as a centred column; `show more` paging; a report opening by itself (D-093, D-102, D-106).
- Links routed by the app as right-angle elbows with lanes: lines shifted as others showed and hid, shape not the user's (D-155).
- Bend points on links, the user's own (1.0's D-155): not wanted, links stay straight (D-292).
- Links to a competitor's features; dropping a link on a small card (D-207/D-225's *Not yet*): not wanted (D-296).
- The table's paging and spacing leftovers (last page's height, arrows onto the next page, a viewer's `+` column, the
  faint `untitled`): not important (D-296).
- Competitor features as squares, spines or a strip beside the card; parts as nested dots, a tree or a frame; a separate competitor page (D-164).
- A real blur behind the open feature list (drew the board twice a frame and lagged) (D-173).
- Melting drips (ASCII running down the screen and from under the box) in the delete confirm: too much (D-182).
- A `!! FAULT 0x…` line on the confirm: not needed (D-183).
- Focus that zooms: the plane scaling up with its marks, the canvas behind scaling and fading, warp streaks; the marks slid
  about and it looked bad (D-185). Nothing on the right of the screen during or in focus (kept free for something else),
  except what's stuck to the plane, opened beside it (D-211).
- Piece surfaces tinted by kind, an ASCII texture, smoked glass, light paper (D-263). A scale readout on framed pieces (D-267).
- The console in the corner (or on the edge) nearest the pointer; focus in the top edge as a window title bar (D-264).
- Framed as a 3D block with a hatched thickness and unframed in a clearing of cells; unframed printed on a light sheet (D-267).
