# Commands

Every npm script worth knowing, in full: what it does, its flags, how long it takes, where its baseline lives.
CLAUDE.md lists them one line each and points here.

- `npm run dev` (real Firebase, http://localhost:5288, set in `vite.config.ts`), `npm run dev:emu` + `npm run emulators` (local, test users; builds and runs the functions too)
- `npm run test:move-six`: the move of D-538 phase 4 step 5 (scripts/move-six.mjs) on the Firestore and RTDB emulators
  (about half a minute). The script itself: `node scripts/move-six.mjs --workspace <wid> | --all [--go] [--live]`, a
  dry run unless `--go`, the emulators unless `--live` (asked first, D-322); a run that writes keeps a journal in
  .demo/move-six/, which `--back <journal>` undoes.
- `npm run test:rules`: run after any change to `firestore.rules` / `database.rules.json`, then ask the user before
  `npm run deploy:rules` (D-322; storage-less until Blaze, `deploy:storage` apart)
- `npm run check:gallery`: every component in a covered folder has its `X.gallery.tsx`, and the gallery stays out of
  the app and every build (D-324); the gallery itself: `/gallery.html` on the dev server
- `npm run check:gallery:live`: the gallery's examples that press, drag or right-click, run in headless Chrome; a step
  that finds nothing fails it (~3 min, so by hand and in CI's own job, not on every write; `-- <path part>` runs some)
- `npm run check:scenes`: every lesson's scene (src/demo/scenes) played to its end in headless Chrome, on the demo as it is built; a step that finds
  nothing, or an error on the page, fails it (D-401; about a minute, by hand and in CI's own job); `-- <name part>` runs
  some; `check:scenes:full` is the long one with pictures (needs DEMO_URL and PUPPETEER_CORE)
- `npm run check:flows`: what a person does, step by step (tests/flows/*.flow.mjs), with real keys and clicks in headless
  Chrome on the demo realm's stages (src/demo/flowStages.ts), the clock moved only by the flow, and what writes in the
  app on the situations' stage (Firebase in memory, no emulators: D-455, D-494; ~1 min, CI's own job); a fault found by hand gets its failing flow first; `-- <name part>` runs some, `FLOWS_DEBUG=1` prints each step
- `npm run check:kit`: hand-made UI outside src/ui no more than scripts/kit-baseline.json (D-326); and behaviour written by hand
  where a shared home exists (D-391: a window key or pointer listener, a frame loop, localStorage, a cut at a typed
  number in model/ops/data, a raw element in the kit's patterns), today's in the baseline, new ones refused; the dev
  pages (src/demo, src/gallery, every example) are read too (D-400), counted apart
- `npm run atem-kit -- <tag>`: moves to that tag of @atem-lab/kit (the shared backdrop, mark and agent, not src/ui's kit)
  and brings its icons from the tag's release into public/, index.html asking for a changed one with a new `?v=`
  (D-445); without a tag, only the icons of the tag installed
- `npm run measure:loads`: what each moment loads (D-458, docs/specs/loads.md): the app's build on the emulators in
  headless Chrome, a small and a big seeded workspace, cold and warm, local and slow; code KB, listeners and documents
  read held by scripts/loads-baseline.json (only shrinks: `-- --write`), times printed; `-- --list` every listener and
  file, `-- <name part>` some moments (about two minutes, by hand; run it before and after any change to what loads)
- `npm run check:bundle`: what each moment downloads (D-451, D-458): a later moment's code reached by static imports from
  src/main.tsx is refused with the chain that brings it; after a build, the gzipped size of the first load, of each
  later moment and of each part against its budget (scripts/bundle-baseline.json, only shrinks: `-- --write`, which
  also takes a new part in); `-- --list` prints what is in each
- `npm run check:repeats`: an exported name declared in two files, copied blocks (jscpd), unused files and exports
  (knip), no more than scripts/repeats-baseline.json (D-391); `-- --names` is the fast part the hook and commits run,
  the whole runs in CI's own job (~10 s, tools in its own cache); `-- --write` lowers the baseline, `-- --admit names`
  takes one in on purpose
- `npm run situations`: the app on Firebase in memory (http://localhost:5290, D-472, docs/specs/situations.md §4),
  seeded and failed by the address: `?person=owner|editor|viewer|new|invited|asking|lab-admin|signed-out`,
  `?data=pazar|none`, `?fault=<door>:<name part>:<how>`, settings `?theme=&motion=&size=&background=&kept={json}` (e.g.
  `/workspaces/pazar?focus=p-lunch&person=viewer`); every situation seen and played at /gallery.html#view=situations there
- `npm run check:situations`: every `*.situation.ts` (src/situations/situation.ts) opened on that stage in headless
  Chrome, its steps and what every situation holds (docs/specs/situations.md §5); a full run writes what they cover to
  tests/situations/covered.json (CI's own job, ~1 min); `-- <name part>` runs some, `SITUATIONS_DEBUG=1` prints each step
- `npm run situations:inventory`: what the app has (paths, parts, data, calls, fetches, actions, places that say a
  failure, a wait or an empty, and the generated route × person × setting × device) and which situations cover it
  (D-472, docs/specs/situations.md §8); `-- --check` (CI) refuses a new one with no situation, the baseline
  scripts/situations-baseline.json only shrinks (`-- --write`; `-- --admit <id part>` on purpose); `-- --list` every id
- `npm run check:memory`: the memory bank agrees with itself (log numbering, every standing decision has a line in
  decisions.md or decisions-1.0.md, nothing superseded cited as a rule) and stays small (D-539: the auto-loaded files'
  sizes and line lengths, no build status in decisions.md, no D-ranges, unique T-numbers); run after editing memory-bank/
- Onboarding again as a new person (dev only): add `?onboarding=reset` to the address; that tab gets an empty test
  seen-state, the real one untouched; `?onboarding=real` or a new tab leaves it (docs/specs/onboarding.md §5.3)
- `npm run build`: typecheck + production build; `npm run build:functions`, `npm run deploy:functions` (needs the Blaze plan)
