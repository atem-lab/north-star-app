# Project State

_Last updated: 2026-12-30 (main pushed to 1a747fcc; D-538 phase 4 step 1 pushed, step 2 built locally)._

A snapshot, not a history. Open work is in [todo.md](todo.md) (and [todo-later.md](todo-later.md)); what was done and
how it was checked is in [state-history.md](state-history.md) (grep by D-number); standing rules are in decisions.md.
Keep this file under 15k chars with no line over 600 (`npm run check:memory`): a finished thing moves out, an open one
is a T-line in todo.md, never a paragraph here.

## Phase
- 1.0 done and dropped (D-177, D-248). 1.5 is live: one or more canvases per workspace with pieces (planes, matrix,
  table, documents, media, decks, timeline), card types made by people and bundles (D-499, D-530), Talk, Tasks and
  Docs beside the canvas (D-412), the spine (D-496), the agent beside its panels (D-535).

## Live
- https://north-star.atem-lab.com/ (D-430); every push to `main` deploys (repo `atem-lab/north-star-app`). The product
  page and legal pages are on atem-lab.com (repo `atem-lab.github.io`, its own session; D-429, D-433).
- On Blaze since 2026-11-23; all functions deployed (D-537's sign-in functions 2026-12-27).
- Rules: Firestore, its indexes and RTDB last deployed 2026-12-30 (D-538 phase 4 step 3; test:rules 1163/0; before that phase 2, `bundles/`, 1157/0; before that 2026-12-27, test:rules
  1147/0); Storage 2026-12-20 (D-525). `deploy:rules` leaves Storage out.
- Git: `main` pushed 2026-12-30 to 9e2d9822 (D-538 phase 4 step 3). Push
  only from `main` in this folder; after a push from another worktree, merge origin back into `main` at once.

## Now
- Bundles as data (D-538): phases 1–3 done and pushed; phase 4 (Founder as data) steps 1–3 pushed and deployed; steps 4.1 (the six from their file, D-540) and 4.2 (a status in values) built, not pushed (T-001).
- Media's test in the real app: part 7 left (T-003), then comments and the media leftovers (T-004–T-006).
- Security (D-537) deployed and pushed, its old half out; what's next is private (T-007).
- Paused: the agent on the server (T-021), the refactor's letters after D (T-009).
- The user picks what comes next from todo.md's "Next".

## Blockers
- None.

## Known issues
- Agent bugs: their order and status in docs/specs/agent-bugs.md (add new ones there). Other providers: Q-031.
- Two live workspaces hold reports with made-up `createdAt` (T-129); data, not code.
- Emulators only: after a Storage URL fetch a tab's next Firestore write can queue ~55 s; the 6th page load in one
  Chrome tab stalls ~60 s (use a new tab per few loads); a Firestore emulator left running for days can stop sending
  one workspace's updates (restart it).

## Notes for future sessions
- Visual or animation checks: headless Chrome via puppeteer-core, installed in the scratchpad (`npm i
  puppeteer-core@24`, never in the repo), `/Applications/Google Chrome.app/Contents/MacOS/Google Chrome`,
  `headless: 'new'` (`ignoreDefaultArgs: ['--hide-scrollbars']` to see scroll bars); wait for
  `window.__curtain.getState().revealed`. Hidden or background tabs (the extension's) pause rAF and throttle timers:
  use headless.
- The app's port 5288 is the user's; use another (`npm run dev -- --port 5179`) and stop your servers when done.
- Several sessions work here at once: check `git status` and file times first; commit only your paths.
- Test data: click Alice, make a workspace; or seed as `test-alice` with the firebase client in node, then open
  `/workspaces/<wid>` after clicking Alice.
- Emulators: `npm run emulators`, stop yours with `kill -INT` (plain `kill` for one left behind with its CLI gone); a
  running one keeps old rules: `PUT 127.0.0.1:8080/emulator/v1/projects/demo-north-star:securityRules` loads them.
  Headless: items draw twice (take the last `[data-task]`); dev mounts twice, never clear on unmount.
- Canvas speed (D-278, D-279, D-287): pieces' contents memoised (keep their props stable); only what's on screen is
  drawn (`visible.ts`); zooming moves only the world's transform, what's at screen size reads the shown zoom
  (`useShownZoom`, in a focus `useSettledZoom`); a pan redraws nothing; read what you show from `useWs()`, in handlers
  `useWsNow()`; nothing written per step on an element that holds the contents. How it was measured: state-history
  D-279, D-287.
- Dev hooks: `window.__kanbanUi`, `__sceneTime`, `__curtain`, `__sweep`, `__onboarding.reset()`; `?onboarding=reset`
  / `real`, `?release=sample`.
- Chrome extension screenshots are scaled (2560 vs 1568 px): clientX/Y × innerWidth/1568.
- Claude Code loads `.claude/settings.json`'s hooks after `/hooks` or a new session (D-339).
