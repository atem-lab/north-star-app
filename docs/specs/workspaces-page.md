# The workspaces page (D-480; before it D-338, D-390)

The page after sign-in (`/workspaces`). Its job is to take you back to work and say, at a glance, what waits for you
and what happened while you were away. Every workspace is seen at once. Chosen from five looks tried on the
situations stage (`?look=`, the demo worktree): the colour tiles ("renk"), then made square, centred, on the kit's own
field and button (D-480).

## 0. The page today (D-480; §1, §2 and §7 below are the looks it replaced)

- **The backdrop:** under the page, through one even veil, `--backdrop-veil` (D-483): `--bg` at 40 % in dark, none in
  light, never deeper further down.
- **The HUD:** top left the North Star mark (`<Hud mark />`: the kit's name, `@atem-lab/kit/name.css`, North Star alone in the page's ink with the favicon's colour cursor still on its baseline, D-486); you and
  settings bottom left, as on every page. No breadcrumb, no `workspaces` word. Moved down (the page's scroll past 0,
  D-510), the name fades out and the colour cursor alone fades in where the workspace's folded spine has it (a
  `--spine-narrow-w` square at the window's corner, the same size), `--dur-fast`, no ground, no line, nothing moving;
  only what passes right under the cursor melts (a round mask on the page), so nothing overlaps it.
  On a phone (≤ 640 px, D-511) the HUD is one paper bar at the foot instead (the spine's paper): North Star, pressed,
  opens the menu over the whole screen with no margin (new workspace, join with a code, bring one in, settings); find
  (to the field) and `+` new at its right, your square last; no gear, no mark on top; the page keeps its foot clear. Settings opens as a page over everything but the bar.
- **Width:** the page is centred up to `--page-wide`, the same gutter both sides (`--space-12`; `--space-4` under 760
  px); the margin note (`--side-w`) at the window's right edge, the list in the window's middle; the page gives way
  on the right only as much as the note needs (nothing on a wide window, at most the note's width and its gap; D-511,
  the user: the list shrank on every load with room to spare); under 1100 px
  the note goes over the tiles, its two lists side by side, under 760 one under the other.
- **The head:** the greeting (`Good morning | afternoon | evening, <first name>`; every third opening in this browser a light line at random instead, never the same twice in a row, counted in the browser only, `views/workspaces/greetings.ts`, D-484; a first visit `Welcome`) in Mona
  Sans at `--text-hero`, nothing under it (no counts: the right column says what waits), a first visit too. The one field, at the right of
  `Your workspaces` level with it, on every visit, the first too, and still at the right when it wraps under it
  (WorkspaceFind.tsx: the kit's Field and Button, the field on a ground of its own: black in dark, white in light, so
  the backdrop never shows through): typed, a list under it (your
  workspaces by name with their colour, `Start "<name>"`, `Ask to join <code>`), ↑ ↓ pick, ↵ goes, ⌘↵ a new tab; its
  button says what ↵ does (`open`, `create`, `ask to join`); empty, `new workspace` brings the keys to the field. A new
  workspace is named in the field and made from there, with no window and no description (D-481; it's written later in
  Settings → workspace). Notes (a request sent, an import with parts left out)
  under the field.
- **Left, `Your workspaces` (no count):** square tiles (pieces.tsx), auto-filled at `--size-sm` and up, each in its colour.
  - Its colour: `--ws-hue-1…7` (yellow, cyan, magenta, green, blue, then the diff's orange and lime), given in the
    order the workspaces were made, invites after (glanceWords.ts' `workspaceHues`); the same colour on its tile, its
    tasks, its rows on the right and its row in the field's list.
  - The one you left: first, as wide as the column, filled with its colour, its words in the ground's colour; its name
    `--text-poster`, its description, the line, `open <name>`; its picture big at the right.
  - Every tile: its name, `⋯` at its right edge (and right-click: open in a new tab, rename, invite code, leave, delete), one line for
    what moved while you were away (`Ayla worked on 8 cards and Jonas on 2 tasks.`; the big one names three people,
    the rest one, `and N others`), else what was written in Talk (`Lale wrote in a conversation that mentions you.`,
    D-492), else `Nothing new since you were there, 6d ago.` or `You haven't opened it yet.`;
    the faces of who moved it; who's in it now (a beating lamp, first names); marks: `N new for you` (tasks given since
    you looked + people asking), `N new in Talk` or `mentioned you in Talk` (D-492), `N tasks of yours late` (magenta), `you can read it` (a viewer); its canvas's picture
    (WorkspacePicture, as it was) tilted in the corner, half off the tile. Nothing moved: the tile is fainter.
  - The last tile is `Bring one in` (a .zip), quiet beside theirs. Beside the field (which only finds) `+ new` and `join` (D-506): `+ new` puts a tile at the head of the grid in the next workspace's colour, its name typed on it (Enter or `create` makes it, Escape drops it); `join` opens a window with the code in eight boxes; sent, the same window says so and what comes next (an owner lets you in; it waits under Waiting for you), `done` closes it. A first visit's big tile is the new tile, always there; its join tile has a `join` button.
- **Right, a margin note (ForYou.tsx, D-510, replacing D-485's two cards):** no box, no paper head; each list under a
  2 px rule in `--fg-strong` with a small title (Mona Sans, `--text-md`), its count in grey and, for what waits, `N
  late` in magenta; rows a line each, the workspace and when under it; behind the note a ground with no edge, the
  page's black at `--mix-near` fading out a gutter past it on every side, so the backdrop's waves never take the words.
  Colour only in the workspaces' squares, the late marks and the avatars.
  - `Waiting for you`. People first, each a row as a task's (its workspace's square, its title, its line) with its plain
    buttons under the words: your address to confirm (`confirm it`), an invite (`join`, `decline`), people asking to join one of yours
    (`open`; let them in from its settings → people), your own request (`withdraw`, `data-learn="pending-row"`). Then
    the tasks given to you that aren't finished, grouped `Late` (its head magenta, `since yesterday` in the row's own grey), `Today and tomorrow`,
    `This week`, `Later, or no day`, each a row with its workspace's square, its title, `new` if given since you last
    looked, the workspace's name and its day; a row opens the workspace with Tasks as the page on `mine`
    (`?page=tasks&deck=mine`); a late one's day in magenta. Six shown, `all N tasks` for the rest.
  - `While you were away`: a row for each person in each workspace, newest first: their circle in their colour,
    `Ayla worked on 8 cards`, the workspace's square and name, how long ago; and a row for what was written in its
    Talk, by who wrote last (`Ayla and Jonas wrote in 2 conversations, 1 of them mentions you`, D-492); a row opens the
    workspace. Four shown, `all N` for the rest.
- **A first visit ("Ayna", D-481):** `Welcome, <name>`; `Your workspaces` with the field at its right, as always; the
  big tile as the one you're about to make, the colour a first one takes (`--ws-hue-1`) and the sample picture tilted
  in its corner: not typed yet (or what the field has picked is a code, not a new name), a faint `Your first workspace` and `Type its name in the field above`; typed, the name
  written on it as you type and its button `create <name>` (making it at once); a press on the tile brings the keys to
  the field. Under it two tiles: `Join a teammate's` (cyan, a code's shape `ABCD-EFGH` faint) and `Bring one in`
  (blue, `choose file`), in `data-learn="workspaces-empty"`, where the onboarding's choices draw; on the right only
  `Waiting for you` (an invite or a request, if any).
- **The right column when empty:** `Waiting for you` is not drawn when nothing waits, as `While you were away` isn't
  when nothing moved. With nothing in the right column the page takes the whole width, its list in the window's
  middle from its first frame (never on the left while the page is still coming); it makes room on the right only once
  something is drawn there (the user, 2026-12-15: the list moved left with nothing beside it): then, only where the
  window is too narrow for both, the list slides over, 600 ms in-out, the lists fading in, the second a beat later
  (D-510, D-511).
- A tile shows it's pointed at by lifting (the one you left keeps its colour); no Marks (PieceCard's `bare`). Its words
  let a press through to the card, only its buttons take their own.
- Under 760 px one column: the cards under the tiles; the big tile's picture hidden.
- **Reads, added to §3:** the tasks given to you that aren't finished: the same `tasks where assignee == you` query
  as the new-task count, less those in a deck's finished column, read from the decks (`pieces` by id, ≤ 10 a query;
  `useMyTasks`). Nothing shows until the decks are read.

## 1. Layout before D-480 (top to bottom, `--page-w`, centred; the look was D-390's)

```
Workspaces 05                                        ← hero title, count magenta mono
> find, start a new one, or paste an invite code…                    import .zip   ← PromptField, as wide as the page
╭──────────────────────────────────────────────────╮
│ [picture of its first canvas] │ CONTINUE · OWNER  │
│                               │ Pazar             │
│                               │ its description   │
│                               │ SINCE YOU LEFT·2H │  ← only when something changed; names in their colours
│                               │ Ayşe 8 cards…     │
│                               │ (2 new tasks) (2 ask to join)   ← what waits for you in it, in words
│                               │ 3 people ● Ⓐ here now       ⋯ │  ← the card itself opens it
╰──────────────────────────────────────────────────╯
NEEDS YOU ───────────────────────────────── 04       ← one list, a row each, only the ones that apply
│ (3 new tasks) given to you…  2 in Pazar · 1 in …            open → │
│ ● 2 people ask to join Pazar                                open → │
│ ● Kitchen robots  invited you · 4 people             [join] decline │
│ ● QRST-UVWX  you asked to join                             withdraw │
OTHERS ─────────────────────────────────── 04
╭ picture │ name      role ╮ ╭ picture ╮ ╭ picture ╮   ← one that changed since you left is two columns wide:
│         │ SINCE YOU LEFT │ │ name    │ │ name    │     its picture, then who changed what; the rest small
╰─────────┴────────────────╯ ╰─────────╯ ╰─────────╯
START ANOTHER ───────                                      ← only while you have one (D-345)
╭ NEW ╮ ╭ JOIN ╮ ╭ IMPORT [choose file] ╮
```

- **Typed**: the body gives way (cell by cell) to ledger rows: `01 Name` (the match lit cyan), new-for-you, people,
  role, last visit, under it the since-you-left line; then always `+ new workspace "…"` (also when you have one by that
  name: two ideas may share a name; the match stays first, so ↵ opens it), and `ask to join ABCD-EFGH` beside it when
  it could be a code (four and four of the codes' letters, no 0 O 1 I L): first when typed with its dash, else after
  `+ new` (an 8-letter name stays a name). ↑↓ pick, ↵ goes, ⌘↵ opens in a new tab,
  Escape empties it; none of it written on the page. Cleared, the body comes back.
- **Typing anywhere** on the page (not in a field, no window open) types into the prompt.
- **A `.zip` dropped anywhere** imports it (a cyan dashed frame says so while dragging).
- **First visit** (no workspaces): `Workspaces 00`, the placeholder `name your first workspace, or paste an invite
  code…`; a `01 START` piece: a sample canvas of shapes only (a heading and its fading rule, a plane with its grid and
  card shapes, a deck's columns, a table's rows; bands in kind colours, no words), `Your first workspace`, one line on
  what a workspace is, `HOW IT STARTS` 1–3; then the three ways in. No buttons that only move the focus to the prompt;
  `choose file` stays (it opens the picker).
- **A workspace's menu** (`⋯` on the continue piece, right-click on any piece or row): the prompt menu (D-222) with
  open, open in a new tab, rename (owners, editors), copy invite code (owners), leave (anyone but the last owner),
  delete (owners, through the hazard confirm). Rename and new workspace open a Window: name (≤ 80) and, for new, "what
  are you building" (the description, D-082).

## 2. Cards (D-390; they were drawn as the canvas's pieces until then)

Round with a line (`PieceCard`: `--radius-menu`, `--bg-raised`, no shadow, no band), Marks on hover (far, dim) and on
the keyboard's pick (close, cyan) following the round corner. A card's name, when it has one, is a mono caps label on
top inside it, in its tone (new magenta, join cyan, import blue); no number, no role cut into an edge: a workspace's
role stands beside its name. Everything enters cell by cell (`Appear`).

- **People in colour.** A name in since-you-left is in that person's colour (their own, from their id). Who's in it now:
  a cyan lamp that beats (still under reduced motion), up to three circles in their colours (`Avatar`), `here now`.
- **What waits for you, in words** (`Chip` `soft`): `2 new tasks` yellow, `2 ask to join` magenta, in the list's row
  and on the workspace's own card. Never a glyph and a number.
- **A row's buttons in ink** (inside D-384): `open →` strong, `join` the one filled, `decline` and `withdraw` magenta.
- **Nothing pictured**: faint dots. The made-up canvas is only the first visit's START.

## 3. Data

Since D-490 (docs/specs/glance.md) the page reads **one listener** for every workspace: your glances,
`users/{you}/glance/{wid}`, which the server makes from what's below and keeps (`refreshGlance`, functions/src/glance.ts,
within about 20 s of a write; your own visit at once). What a glance is made from:

| What | Where |
|---|---|
| Your workspaces | `workspaces` where `memberIds` has you: the page's own listener |
| Your last visit, tasks seen | `workspaces/{wid}/threadReads/{you}` (`visited`, `tasks`) |
| The picture | `workspaces/{wid}/summary/main`, copied into the glance |
| Since you left | `changes` since your visit, newest first (≤ 500 read), others' only; up to 10 people kept, past that `and more` |
| Your tasks | `tasks` where `assignee` is you, not in a finished column (≤ 50 kept); new: `givenAt > tasks`, `givenBy != you` |
| Asking to join | how many `joinRequests` name it (owners only) |
| Names in since-you-left | `members/{uid}` for the people in it |
| Talk since you left | `threads` written in since your visit (≤ 300 read), Talk's own rule for new (model/talk.ts), D-492 |
| Here now | RTDB `presence/{wid}`, read by the page itself, only for the tiles on screen (not through the server) |

**`threadReads/{uid}.visited`** (number, ms): written when the workspace opens and again when you leave it (unmount,
hidden tab), at most once a minute. The page orders by it, newest first; never visited → `createdAt`.

**`summary/main`** (one doc per workspace, only that id):

```
{ by: uid, at: ms, n: cards on the first canvas's planes,
  pieces: "k x y w h;…"   ≤ 60 pieces of the first canvas; k one letter (p plane, m matrix, t table, d documents,
                           o document, k kanban, l timeline); x y w h integers 0–1000 in the pieces' bounding box
  cards:  "i t x y;…"     ≤ 300 cards on those planes; i the piece's index in `pieces`, t one letter (c customer,
                           p problem, r competitor, i idea, f feature, k package), x y integers 0–100 in the plane }
```

Numbers and letters only (`[a-z0-9 ;]`), never a title. Written by an editor's or owner's browser from what it has
loaded (src/model/summary.ts makes it, src/data/summary.ts writes it): when the string differs from the last written,
at most every 5 minutes, and once on leaving. Viewers don't write it. Rules: members read; owners and editors write
`main` with exactly these keys, `by` themselves, `at` near now, the strings capped and matching; owners delete (the
workspace's cascade). Not exported (it is made again on the next visit).

## 4. Onboarding

`workspaces-empty` v5 (D-481): its two choices are the ways in under the big tile on a first visit, drawn by the
coach in that row's box (`data-learn="workspaces-empty"`) as the page's own tiles are, their words the page's: `join`
(paste the code in the field) and `import` (a .zip someone exported; the picker); starting one is the big tile itself.
`join-pending` anchors your request's
row on the right (`data-learn="pending-row"`). `workspaces` v3 (D-480) teaches the tiles, the field, a workspace's
menu and the right column; releases.ts' `2026-12-14-workspaces` says the page is new.

## 5. Not yet

- The summary of a canvas other than the first; a picture made of a big canvas's text.
- Since-you-left lines that name what changed (the log has no text, D-312).

## 6. After the first look (the user, 2026-11-01)
- No `continue` button: the piece opens it. Since-you-left only when something changed. No key hints on the page at
  all (the placeholder says what the prompt does; keys are onboarding's to teach). Every piece has its `⋯` (right-click is not known to everyone), no frame
  round it. The import piece ends the others. The backdrop shaded only under what's read (title, prompt, rules), not
  under the whole column. A picture's drawing clipped to each piece, its margin clear of the cut-in name.
- Two kinds of card, one system: a **workspace card** (a picture over a strip: name, facts, `⋯`; the import card at the
  end of the others is one too, its picture `DROP A .ZIP`, its strip `choose file`), and an **info card** (name cut in,
  a title, one line, its actions in the bottom-right corner: needs-you, the three ways in). An empty or not yet
  pictured workspace's picture is the made-up canvas, faint. The import card's words the same everywhere.

## 7. The round look (D-390, 2026-11-17)
What the user picked on a port preview, and what they turned down, is in D-390. Kept from §6: no `continue` button, no
key hints, a `⋯` on every card, the backdrop shaded only under what's read. Changed from §6: the import card is gone
(`import .zip` at the prompt's end; the three ways in still hold `choose file` while you have one); needs-you is a list,
not info cards; an empty workspace's picture is dots.
