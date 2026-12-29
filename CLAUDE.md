# CLAUDE.md

North Star (formerly "Mind-Map") is a visual, real-time collaborative startup-ideation workspace (ideas, features,
competitors, comparison matrix) with a 3D ASCII design language. It is a static React SPA (its backdrop from @atem-lab/kit)
on GitHub Pages, backed by Firebase (Auth, Firestore, Realtime Database). The only server code is a few Cloud
Functions in `functions/` for the assistant's shared workspace key (D-079).

## Session start: always
1. The memory bank is auto-loaded into context via these imports (no need to read them manually):
   - @memory-bank/state.md
   - @memory-bank/todo.md (everything still open, one T-line each)
   - @memory-bank/open-questions.md
   - @memory-bank/decisions.md (current rules by topic; the full entries are in `decisions-log.md`)
   Not auto-loaded, read on demand: `memory-bank/todo-later.md` (small faults, later ideas, unsure items),
   `memory-bank/decisions-log.md` (every D-xxx in full: why, alternatives, user quotes),
   `memory-bank/state-history.md` (what was done and verified, session by session) and `memory-bank/decisions-1.0.md`
   (1.0's rules, for when a deleted feature comes back). Grep them by D-number.
2. Consult `/docs` as needed:
   - `docs/PRODUCT.md`: what we're building (entities, views, flows)
   - `docs/ARCHITECTURE.md`: stack, backend, data model, collaboration, AI, export/import
   - `docs/DESIGN.md`: the 3D ASCII design language, tokens, motion
   - `docs/ROADMAP.md`: phases
   - `docs/COMMANDS.md`: every npm script in full (flags, run times, baselines)

## Session end, or after meaningful progress: always
- Each thing has one home (D-539): finished work → a `## Done (…)` section in `state-history.md` (state.md keeps at most
  one line); open work → a `T-xxx` line in `todo.md` (small or later ones in `todo-later.md`), deleted there once done;
  a rule → `decisions.md`; detail → `/docs`. `state.md` is only the snapshot (date, live, now, blockers, notes), under
  15k chars with no line over 600. Never write a build history or a "the user to see it" into decisions.md or state.md.
- A new decision gets its full `### D-xxx` entry appended to `decisions-log.md`, plus one line in the right topic of
  `decisions.md` (edit the line it replaces; a rejected idea goes under "Rejected"). Older log entries it contradicts
  get fixed in place, or shrink to a `Superseded by D-xxx` stub: no two entries may disagree. An answered question moves out of
  `open-questions.md`. Then run `npm run check:memory`.
- A new uncertainty gets a `Q-xxx` entry in `open-questions.md` with a recommendation.
- If a decision changes a spec, update the relevant `/docs` file in the same change.

## Commands
One line each; flags, run times and baselines in [docs/COMMANDS.md](docs/COMMANDS.md). A baseline only shrinks (`-- --write`).
- `npm run dev` (real Firebase, port 5288), `npm run dev:emu` + `npm run emulators` (local, test users, functions too)
- `npm run test:rules` after any change to `firestore.rules` / `database.rules.json`; then ask the user before `npm run deploy:rules` (D-322; Storage: `deploy:storage`)
- `npm run build` (typecheck + build), `build:functions`, `deploy:functions`
- `npm run check:memory` after editing memory-bank/ (D-539)
- Checks the hooks and CI run, by hand when needed: `check:tokens`, `check:kit` (D-326, D-391), `check:gallery` (D-324), `check:lessons` (D-315), `check:repeats` (`-- --names` is the fast part; D-391), `check:bundle` (D-451, D-458), `situations:inventory -- --check` (D-472)
- In headless Chrome, CI's own jobs, by hand when they matter: `check:flows` (D-455; a fault found by hand gets its failing flow first), `check:situations` (D-472), `check:gallery:live`, `check:scenes` (D-401), `measure:loads` (D-458; before and after any change to what loads); `-- <name part>` runs some
- `npm run situations`: the app on Firebase in memory, port 5290, seeded and failed by the address (`?person=`, `?data=`, `?fault=`; docs/specs/situations.md §4)
- `npm run atem-kit -- <tag>`: moves to a tag of @atem-lab/kit with its icons (D-445)
- `?onboarding=reset` on the address: this tab sees onboarding as a new person (dev only; `?onboarding=real` leaves it)

## Hard rules
- Git (D-539): push only from `main` in this folder. A push from another worktree is followed at once by merging
  `origin/main` back into local `main` (never copied commits left behind, never a rebase of shared history).
- The rules below are enforced, not asked for (D-339): after every Write/Edit under `src/`, `.claude/settings.json` runs
  `scripts/ui-rules-hook.mjs` (tokens, kit, gallery, lessons, a name declared twice, memory bank) and a refusal comes back as the tool's
  feedback: fix it before going on, never work round it. Commits run `scripts/commit-rules.mjs` (`.githooks/`, set by
  `npm install`): the same checks, and a staged component without its `X.gallery.tsx` or without a lesson change needs a
  `Gallery: …` / `Lessons: …` line in the message saying why. A rule the checks can't see yet: add it to the check.
- AI keys (D-434): a person's own key is kept where they chose: in their browser's storage, from where it goes to our
  server only with a message and is deleted there when that run ends (`aiSecrets/run_{id}`), or in their account
  (`setOwnKey`, `aiSecrets/user_{uid}_{provider}`). A workspace key (D-079) is sent once to `setWorkspaceKey`, the lab's
  to `setLab`. Every key kept on the server is sealed in `aiSecrets/`, which no client can read, opened only in the
  agent's worker, and never returned to any browser (only `sk-…abcd`). Never log or store a key anywhere else, never put
  one in a task, a checkpoint or an error, and never put message text in the usage log or the ledger.
- The ASCII post-processing effect must never cover readable or editable text.
- All DB access goes through `src/data/`. Permissions are enforced by `firestore.rules` and
  `database.rules.json`, not by the client. Change a rule and the data shape together.
- Defaults are always **dark theme, full motion, background animation on** (D-063, D-069), whatever the OS says. Never change
  them, and never add a theme/motion/background control outside Settings (the landing has none). Signed-in users change them
  in Settings → display; the choice is saved in that browser.
- Reduced motion and light theme must always work when chosen: every animation reads `useMotion().reduced` /
  `isReducedMotion()`, CSS colours come from tokens (light values under `[data-theme='light']`), WebGL colours from `usePalette()`.
- Tokens (D-325, docs/specs/tokens.md): no raw value in CSS or TS. Sizes, colours, type, spacing, layers and durations
  are tokens (`src/styles/tokens.css`; in TS the token itself, or `tokenPx()` for pixel math). A constant that isn't a
  token has one home by kind: `src/model/world.ts` (canvas and pieces' geometry), `src/model/limits.ts` (text lengths and
  list sizes, kept equal to firestore.rules by tests/unit/limits.test.ts), `src/ui/foundation/feel.ts` (drag threshold, zoom),
  `src/ui/foundation/motionTokens.ts` (durations, D-326). Import it; never redefine it. A new constant used in two places, or one
  that is a design or feel choice, goes to its home. `npm run check:tokens` must pass; a line that truly must name a
  number says why with `// tokens-ok: …`.
- Do not start work that depends on a `blocking` open question without asking the user.
- Kit (D-326, docs/foundation-audit-2026-10-31.md): UI is built from the kit in `src/ui` (Button, Label, Rule, Field,
  PromptField, Checkbox, Tabs, Options, Chip, CountBadge, Empty, Spinner, Window, WizardShell…); a need it doesn't meet
  grows the kit first. Outside `src/ui`, a raw `<button>`/`<input>`/`<textarea>`, an own `role="dialog"` or portal, a
  hand-drawn bracket or caps label in CSS fails `npm run check:kit` past its baseline (scripts/kit-baseline.json, only
  shrinks: `-- --write` after moving an area); one that truly must stay says why with `// kit-ok: …`.
- Icons (D-528): every icon comes from the catalog in `src/ui/icons/` (`icons.tsx` by meaning, `kinds.tsx` the kinds),
  drawn in "Çizgi"; look for its meaning in the gallery's `Icons` page first, draw a new one there, never in place
  (check:kit's `rawIcon`; a picture that isn't an icon says `// kit-ok: a picture…`).
- Gallery (D-324, docs/specs/gallery.md): a new component in a covered folder (`src/ui`, `src/views/workspace`, `src/views/workspaces`, `src/onboarding`), or a real change to one,
  ships in the same change with its `X.gallery.tsx` beside it; `npm run check:gallery` must pass.
  The gallery is dev only: never in a build input, never imported by the app.
- Loading (D-451, docs/specs/loading.md): code and data load at their moment: first (the landing and the session
  check), right after (the workspaces page, Firestore), when opened (settings, the agent, editors, importing). A new
  dependency or feature starts at "when opened", as a part (D-458, `src/state/part.ts`): declared in a `*.parts.ts`
  file beside what uses it (the only files that may write `import()`; check:kit's `laterCode`), used with
  `part.load()` in a handler or drawn with `<PartView>`, which says what stands there while it comes; Firestore and the Realtime Database are reached only through `src/data/store.ts`, never from
  `src/data/firebase.ts` or the landing. A screen's own data shows it; what hangs off it fills in after.
  `npm run check:bundle` must pass.
- Waiting (D-453, docs/specs/waiting.md): black and white at rest; colour that moves means work. Something that waits
  shows it with the kit's parts only: `Light` round the thing that works (`<Button working>` for a button, which keeps
  its word: never "saving…"), `Spinner` (the cursor in colour) in a line of text, `ended="well" | "ill"` for how it
  went (a ring, no tick or cross; a failure stays and says why). The main button has no colour at rest. What isn't
  there yet is `Soft`; long work in the background goes to `src/state/work.ts` (drawn at the foot). `check:kit`
  refuses a waiting word written by hand ("loading…").
- Onboarding (D-315): every new user-facing feature, or a real change to one, ships in the same change with its
  lesson in `src/onboarding/lessons.ts` (words, trigger, scene; a changed feature bumps its lesson's version) and a
  line in `src/onboarding/releases.ts`; `npm run check:lessons` must pass. Until onboarding is built, add or change
  the lesson in `docs/specs/onboarding-lessons.md` instead. Not the agent (D-312) while it's being built: its lessons
  and demos are written once its UI is done, since a lesson's demo is drawn from the finished components.
