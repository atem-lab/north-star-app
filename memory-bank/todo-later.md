# To do, later and small

Not auto-loaded: read it when picking work or touching the area. Same format and T-numbers as [todo.md](todo.md).
An item moves to todo.md when it's picked. The **Questions** need the user's answer before any work.

_Built 2026-12-27 from every *Not yet* in decisions-log.md, state.md, state-history.md and docs/specs, each checked
against later decisions, git and the code._

## Small faults and leftovers in code (us)
- T-101 · A big piece's nearest clear spot can sit partly past the screen's edge · D-238
- T-102 · A card in no package but inside an unfolded package's frame looks like a member · D-239
- T-103 · Text over a plane doesn't follow the plane to another canvas (only a section's does) · D-306
- T-104 · A deck stuck to a shared plane stays linked after the plane leaves the deck's canvas · D-311
- T-105 · Matrix: reordering rows and columns; others' presence on cells; no cap on a big matrix's cells · D-204, D-228
- T-106 · An unframed table's follow (D-224) doesn't move the canvas · D-228
- T-107 · Deck: `pick on the plane`, a crosshair to pick a task's card on the plane beside · D-299
- T-108 · Timeline: no comments and no presence (others' selection, drag) on its sheets · D-262
- T-109 · A steering message to the agent is drawn after the answer it interrupted, not where it was sent · D-328
- T-110 · The agent's preview pick saved with the chat (a rules change) · D-328
- T-111 · Onboarding's events.ts still sends `empty` on canvas-open and focus-in; no lesson reads it · D-353
- T-112 · A writer's tab that dies within its 2 s pause leaves the document's Markdown stale until someone types · D-374, live-writing.md
- T-113 · Tiptap stores `>` at a line's start as `&gt;` (reads the same) · D-373, D-374
- T-114 · A long section name can reach the top edge's middle resize bar (the handle wins) · D-376
- T-115 · About 15 hand-written `replace(/\s+/g,' ').trim()` left (src/agent/*, findIndex.ts, ops/document.ts) could use `flat` · D-396
- T-116 · Talk: a channel's purpose line; renaming a channel; paging a long conversation (threads.ts loads `limit(300)`) · D-416
- T-117 · Docs: a documents list piece showing one folder; moving a folder by keyboard or touch; the gallery shows no editor on Docs' page · D-415, D-459, D-460
- T-118 · The agent key: owners see `aiUsage` per person this month in the page (only the data layer has it) · D-427
- T-119 · A join request opened from the workspaces page goes into the workspace, not Settings → people · D-480
- T-120 · Hand-made menu frames still in check:kit's baseline (`menuFrame` in 3 files) · D-482
- T-121 · The kit's North Star label turns to capitals inside an uppercase parent · D-486 (kit repo)
- T-122 · `limits/signin_*` documents are never cleaned up · D-504
- T-123 · The spine doesn't use the workspace's own colour (`--ws-hue-*`) inside a workspace · D-496
- T-124 · "away" stays a hidden tab until the server's agent is on · D-535, after D-434
- T-125 · Gallery G4: headless pictures of every gallery address, dark/light × full/reduced · D-324, gallery.md §G4
- T-126 · Sweep leftovers: names in presence are free text (decide Q-030 first); a long reply's thread preview checked only shorter; LinkChips and TaskBoard redraw on any thread change · state-history "Still open from the sweep"
- T-127 · Shared code's small leftovers: the checklist's add field vs AddField on blur, Matrix.tsx's two cell maps, `TitleFields`' own `saved` ref, `Toggle`/`Choices`, others marked "Left:" · shared-code.md
- T-128 · Panels: on Docs opened from its address, a press while its code arrives may be lost · panels-test.md part 5 item 8
- T-129 · Two live workspaces hold reports with made-up `createdAt` and sort wrong (data, not code) · state.md Known issues
- T-187 · Light theme: a competitor's feature rows in its panel untinted (`.cf` rows, CardPanel.module.css, no `--panel-tint`); light's cyan, green and yellow accents read 3.2–3.8:1 as text on white and #f3f3f3, under 4.5 · D-368
- T-189 · Someone with no key of their own is offered every model in the chat's picker (`pickable()`, src/agent/ui/settings.ts); with the workspace key usable it should offer only its `allowedModels` · D-427
- T-191 · A document's title field (DocReader.tsx, `CommitField` in the `well` look) starts a step right of the title as read · D-460
- T-192 · A conversation still "mentions you" after you've read it, since mentions are only ever added (model/talk.ts `freshTalk`, threads.ts `reply()`); count a mention only after your last read · D-492
- T-194 · Documents: insert, paste or drop an image while writing (today `[alt]` only, DocEditor.tsx); comments on a document from its row or reader (`THREAD_TARGETS` has none) · documents.md, comments.md
- T-195 · The agent's preview: removed (struck) items still count in totals, column limits and row counts (preview.ts); a task's old span ghost only when its bar was on screen (PreviewMarks.tsx `takeSnaps`) · agent-run.md S15

## Later and ideas (ask the user first)
- T-140 · Timeline previews B (month calendar), C (load per person), D (roadmap by card); dependencies between tasks · D-304, kanban.md, card-depth.md item 32
- T-141 · Card abilities, next (each its own plan): offers on entering a stage, a target and readings over time, a saved question as a card, owner and person fields, scored by several, a page inside a card; later check-ins, sign-off, expiry, forms, votes · card-abilities.md "Next"
- T-142 · Card depth's open choices: "pieces" vs "evidence", whether a Question/Finding moves its state itself, which bundle type first · card-depth.md "Open choices"
- T-143 · Bundles made by people and organisations, shared, versions, a marketplace (paid bundles, a licence, what kept types become) · D-530, D-538 phase 5, founder-bundle.md §6
- T-144 · Bundles: a welcome when no card type is there · bundles.md step 6
- T-145 · Media later: M6 uploaded video, streaming, listening together (D-519); correcting written-out text, pins on video, PDFs and links (D-521, §8e); a site's picture on a timer, a phone's width (D-526); Office words read, Office pages shown, video files as they are or converted (§10)
- T-146 · Comments: pins (`point`) on cards and planes once comments are one layer · comments.md §5
- T-147 · Finder: every message found, a word index on the server, planned first · D-495
- T-148 · Glance: the 20 s window; `moved` up to ten people, `tasks` up to fifty · glance.md §7
- T-149 · Workspaces page: a summary of another canvas than the first, a picture of a big canvas's text, lines naming what changed · workspaces-page.md §5
- T-150 · The address: Talk's draft and a place's find in it; a link to a thread you can't read opens Talk with nothing picked · D-423, shell.md
- T-151 · Board readability: a section as a summary tile past a zoom; a "story" layout, a lane per problem · usefulness.md "Later"
- T-152 · check:bundle: a budget for the demo, if wanted · D-494
- T-153 · Mono leaves the whole app (never in new UI meanwhile) · D-495, memory no-mono-new-ui.md
- T-154 · The Claude adapter's diff map (what changed instead of the whole map each turn), with its own eval · agent-claude.md "Open"
- T-155 · Other providers: ChatGPT's sign-in, a local harness through an MCP bridge · Q-031
- T-156 · Seeing errors and who did what (Sentry or our own sink, audit logs, App Check), planned first · Q-040
- T-157 · Author fields bound to their writer, once undo can skip them · Q-030
- T-158 · The agent working alongside (questions as comments, jobs that keep running) past D-535 · agent.md Phase 10
- T-159 · Agent bugs: the open ones in their table · agent-bugs.md
- T-160 · Spam guard on atem-lab.com's forms beyond the hidden field (App Check), if spam comes · D-429
- T-180 · Others' moves of cards, text and pieces glide into place instead of jumping (1.0 had it) · D-194

## Questions for the user (each decides whether there's work)
- T-181 · In a plane's focus, open beside it a table or matrix that isn't stuck to it (and how to pick it)? Following someone: open what they have beside their plane too, or stay on the plane? · D-211
- T-186 · Far out (~10 %), should H1–H3 headings keep a smallest size on screen as section names do; does a section drawn tight inside another touching its name matter? · D-365, D-372
- T-190 · In the agent's prompt, `#` and a card's name to name a card, as in Talk, or is taking the orb to the card enough? · D-436
- T-193 · The lesson chip's pager with two lessons due is built (D-495), never looked at: see it in the real app · D-495
- T-197 · Past 300 conversations written in since someone's visit, a tile undercounts the oldest (`GLANCE_THREADS_READ`); fine, or raise it (more reads)? · D-492
- T-198 · A plane's right-click menu scrolls its last row into view ~1.2 s after it opens, so a press aimed early misses (seen by kind-more's scene, 2026-12-29) · us · D-538 phase 2 step 5
- T-199 · Bundles' map of links (`edit links`) needs more than 960×600: a type block falls off screen there · us · D-538 phase 2 step 5

_The unsure list was checked against the code on 2026-12-27: T-182, T-183, T-184, T-185, T-188 and the rest of T-180, T-181, T-191, T-194, T-195 and the old T-196 (a type's fields on the card face, D-538 step 5) were found done or gone._
