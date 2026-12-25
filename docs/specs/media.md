# Media: pictures, video, sites and embeds (a plan, not decided)

_2026-12-18. Agreed (D-514): §9 taken as recommended. M0 done: look A picked (D-515, `.demo/media/`). M1 planned in §8b; M1.1 built (data, rules reading both kinds, `scripts/move-media.mjs`; rules not deployed); M1.2 built (`lookLink`, not deployed); M1.3 built in part, M1.4 and M1.5 built (below); M1 waits for the user to see it, then the deploys._

Today a workspace can hold an image or a PDF only as a **document** (D-232, D-425): uploaded, kept in Storage,
shown in a documents list, the document piece or the reader. There is no video, no site, no embed, and nothing you
can *do* with a picture beyond looking at it. This plan treats all of it as one family, **media**, split by how it
behaves, not by its file type.

## 1. Kinds, by how they behave

| Behaviour | What | Comes from |
|---|---|---|
| **Still** | image, a PDF's page, a site's picture, a link's card (title, text, image) | upload, paste, a link |
| **Plays** | video, a GIF, audio (a voice recording, an interview) | upload, recorded in the app (audio), or a link (YouTube, Vimeo, Loom) |
| **Live** | a site that lets itself be framed, a known embed (Figma, Miro, Google Slides/Sheets/Docs, Loom, CodePen, Spline, Typeform) | a link |

One rule ties them together: **at rest everything is still.** A video shows its poster, a recording its waveform, a site its picture or its
card, an embed its picture. It only plays or goes live when someone asks (§4). This keeps the canvas fast, keeps
pan and zoom working (a live frame would catch the pointer), and means 50 media pieces cost as much as 50 pictures.

## 2. What a site allows (measured 2026-12-18)

A site can refuse to be shown inside another one (`X-Frame-Options`, CSP `frame-ancestors`). Of 12 common sites
tried, 10 refuse (axelspringer.com, stripe, notion, linear, github, google, figma.com, producthunt, apple, vercel);
only Hacker News and Wikipedia allow it. So **a site is a card and a picture first, live only when it allows it.**

Never: fetching the site through our server and removing that header. It breaks the site's scripts and logins, and
serves someone else's page from our domain (a security and legal problem). Signing in inside a frame mostly won't
work either (Safari and Firefox block the site's cookies there): a live site is its public page.

## 3. Data: one item, shown in many places

Media is **what it is** (one item) apart from **where it's shown** (a piece, a document, a message, a card):

```
workspaces/{wid}/media/{id}   (or documents/{id} grown: §9 A)
  kind        image | video | audio | site | embed
  source      upload | link | snapshot
  url?        the link as given (site, embed, video link)
  provider?   youtube | vimeo | loom | figma | miro | google | … (known embeds only, from one list)
  frameable?  the server's answer for a site (§5), with when it was asked
  title, excerpt, siteName?, favicon?   from the site's own preview tags (Open Graph, oEmbed)
  path?, posterPath?, thumbPath?        files in Storage
  width?, height?, duration?
  peaks?      a recording's waveform, a few hundred numbers, drawn without fetching the file
  shared, uid, name, createdAt, updatedAt   as documents
pieces/{id}  kind 'media'  mediaId, look: still | card | live, crop?, start?, end?
```

The same item can stand in a piece on the canvas, inside a written document (Tiptap's image or embed block), in a
Talk message (a link turns into its card), and as a card's picture (a competitor's site, its logo). Deleting the
item asks where it still stands, as a shared piece does (D-313).

## 4. Interaction on the canvas

- **Paste or drop anything.** An image file, a video file, a URL: dropped or pasted on the canvas it becomes the
  right media piece where it was let go; on a plane, in a document, in Talk the same. This is the main door, before
  any menu.
- **A video** plays in place on the canvas with our own controls (play, the time line, sound), not the browser's:
  our controls don't catch pan and zoom. Only one plays with sound at a time.
- **A recording** is a waveform with its name, length and who recorded it; it plays in place with our controls
  (play, a press on the wave to jump, speed 1× / 1.5× / 2×), and keeps playing while you move round the canvas, a
  small bar at the foot saying what is playing. Made by uploading a file (mp3, m4a, wav, webm, ogg) or **recorded
  in the app** (the browser's microphone, after asking; the `+`'s `record`, a stop button, then it's placed). Its
  use here: a customer interview put on the plane beside the customer's card, a founder's voice note.
- **A live site or embed** is a picture until it is **focused** (as a plane is, D-184) or pressed with `use it`;
  then the frame takes the pointer and the keys, with a band saying so and Escape giving them back to the canvas.
  Only what's on the screen is live (`visible.ts`), at most a few at once; past that the oldest turns back into its
  picture.
- **Always there:** `open ↗` in a new tab, `refresh` for a picture, `download` for an upload.

### Things we could build on top (the interesting part)

1. **Pins.** A point on an image or site picture, a moment in a video or a recording (`1:24`), becomes a Talk thread about that
   point (D-192's comments, with a place inside the media). The most useful one: "this button on their pricing page".
2. **Clips and crops.** A piece shows only part of an item: a video from 0:40 to 1:10, a region of a screenshot. The
   item is kept once.
3. **Watching together.** Whoever presses play leads; people following them (D-067) see the same moment. Presence
   already carries the rest.
4. **A site over time.** Each `refresh` of a site's picture is kept with its date: a competitor's page as it changed,
   two dates side by side.
5. **A recording written out.** Its words as text (a speech-to-text model on the agent's key, D-434), each line at
   its moment, a press playing from there; a line quoted into a card's evidence (D-137) with its moment. The most
   useful for interviews; a cost per minute, so asked for, never by itself.
6. **Click-through mocks.** Areas on a picture link to another picture: the startup's app as a clickable story from
   screenshots, played in focus. The biggest one; only if 1–4 land well.

## 5. Server

One function, `lookLink(url)` (`callFunction`, a part loaded when a link is pasted): fetches the page once, reads its
headers (frameable or not), its preview tags and the known embed providers' oEmbed, and returns the kind, title, text,
image and the embed address. The agent's `read_site` (D-502) fetches pages already; the two share their fetch.

A site's **picture** needs a browser on the server (headless Chrome in a Cloud Function, 1–2 GB of memory, a few
seconds a picture). Costs a little per picture, so: made on paste and on `refresh`, never on a timer; one workspace
limited per day. Its file goes to Storage like any upload.

## 6. Files and cost

- Images stay at 10 MB. Video needs much more (say 200 MB) and must stream: today a file is read whole through the
  rules (`getBlob`, D-425), which is fine for a picture and wrong for a video. A video needs a short-lived signed
  address from a function (minutes, per person), never a lasting download link.
- Storage and download traffic for video cost real money at scale. **Video links first** (YouTube, Vimeo, Loom cost
  us nothing), uploads after, with a limit per workspace.
- A recording up to 100 MB (about an hour as m4a). A short one can be read whole as an image is; past a few MB it
  streams the way video does.
- The poster, the thumbnail and a recording's peaks are made in the browser on upload (as `fileFacts.ts` does for images today).

## 7. Safety

- Frames are `sandbox`ed (scripts, forms and pop-ups on; never our own origin) and never shown under the ASCII
  effect (a hard rule).
- Known embeds come from one list with their exact addresses; any other site only by the server's answer.
- The app gets a `frame-src` policy once frames exist.
- A link from a person or the agent is data: the agent never opens a live frame by itself.

## 8. Steps (if agreed)

| Step | What | Size |
|---|---|---|
| M0 | Settle §9, a preview page of the looks (`.demo/media/`) | small |
| M1 | The item (§3), `lookLink`, a pasted link becomes its card; images as a `media` piece; paste and drop | medium |
| M2 | Sites: frameable check, live in focus; known embeds | medium |
| M3 | Recordings: uploaded and recorded in the app, the waveform piece, playing while you move | medium |
| M3b | Video by link (YouTube, Vimeo, Loom), our controls on the canvas | medium |
| M4 | Pins (§4.1), then clips and crops (§4.2); a recording written out (§4.5), a cost; planned in §8e | medium |
| M5 | Site pictures on the server, kept over time (§4.4); planned in §8f | medium, a cost |
| M6 | Uploaded video, streamed (§6); watching together (§4.3) | large |
| M7 | Click-through mocks (§4.6), only if wanted then | large |

Each step with its gallery pages, lessons, situations, flows and rules, as every feature (CLAUDE.md).

## 8b. M1, step by step (D-515)

**The look is A, Çerçeve** (D-515, from `.demo/media/`): a media piece is a framed piece like the others, with the
graphite spine (D-500, D-513), a strip and glyph in media's own colour (`--kind-media`, yellow, a seventh kind tone),
its name up the spine, its tools on the spine when pointed at, what doesn't fit in `⋯` (D-503); small on the screen
the spine a 6 px line and the name a flag. The thing itself fills the rest, edge to edge. A badge bottom left says what
it is (`1280 × 800`, `stripe.com`); waiting is `Light` round it and `Soft` in it; failing is the red lamp, why, one
button, and `open ↗` (D-453, D-466).

**One gold piece for every single thing** (the user, 2026-12-18: "Documents'ten dışarı çıkan ya da dışarıyla erişimi olan
her şey bu yeni componentlerle ifade edilir"): whatever comes out of the library onto the canvas, or reaches outside
it, is a media piece: an image, a link, and also a PDF, a written document and a report, taken from Docs or dropped.
The `document` piece goes into it. The spine says what each is (`image`, `link`, `pdf`, `document`); the colour is
media's for all. A **documents list** stays its own piece (a view of Docs, its blue): it is the library, not a thing
out of it.

**What M1 holds:** pictures and link cards on the canvas, put there by paste and drop, and every document piece moved
into the media piece. Not in M1: sites live and their
pictures (M2, M5), recordings (M3), video (M3b), pins (M4); a plane, a written document and Talk taking media (after
M1, on the same item); the agent placing a link (later, an op).

### M1.1 Data and rules (built 2026-12-18)
- `documents/{id}` grows a kind, **`link`**: `url` (≤ `URL_MAX`, `https?://` only), `siteName?`, `excerpt` (the
  site's description), `title` (its title, else the address), `thumbPath?` (the site's preview picture in Storage,
  stored by the server, §M1.2), `lookedAt` (when it was read), `origin: 'link'`, `frameable?` (for M2). `contentType` and `path` absent for a
  link, `size` 0. Images stay `kind: 'image'` as today.
- A new piece kind, **`media`**: `pieces/{id}` with `docId`; x/y/w/h in canvas px; it shows any document: an image or
  a link now, a PDF, a written document or a report as the `document` piece reads them today, and recordings, video
  and sites later. One record in `pieceKinds.tsx`, `PIECE_TONE.media`; its word on the spine is the document's kind.
- **The `document` piece moved into it:** `scripts/move-media.mjs` (every workspace; only the
  `kind` field changes, each piece only if unchanged since it was read; nobody needs to leave, as the app reads both)
  turns every `kind: 'document'` piece into `kind: 'media'` with the same id, `docId`, place, size, `open` and
  canvases; an export's `document` piece is read as `media` on import; then the rules refuse `document` (no backwards compatibility, D-335) and its code goes. The app is
  pushed reading both before the move, and only `media` after.
- Pasted or dropped on the canvas it is **shared at once** (D-514 B): the summary is written `shared: true` by its
  author (the rules already allow it). Uploaded in Docs it stays private, and placing a private one still asks
  (DocPlace).
- Its author may refresh a link: an update touching only `title`, `excerpt`, `siteName`, `thumbPath`, `lookedAt`,
  `updatedAt`. Every edit as today (rename, share, folder).
- `firestore.rules` (documents: the kind, its fields, the refresh; pieces: `media` with its `docId`),
  `src/model/clean.ts`, `shapes.ts` (`DOC_KINDS`, the piece kinds), `limits.ts` (`SITE_NAME_MAX`,
  `LINK_LOOKS_PER_DAY`), tests/rules.test.mjs and sameLists. Export and import carry a link and its preview file as
  they carry an image (`cleanFileDocument`). The finder finds a link by title, site and address.

### M1.2 `lookLink`, the server reading a link (built 2026-12-18)
A callable function (`functions/src/link.ts`, in europe-west1 as every callable), reached by `callFunction` through
`readLink` and `lookAgain` (src/data/documents.ts): `{ wid, docId, url }` from an owner or editor, the id new or a link
of the caller's own; returns `{ title, excerpt, siteName, thumbPath, frameable, lookedAt }` or a reason it couldn't.
- **Only the open web:** `http`/`https` on 80/443; the name resolved and refused if it is a private, loopback,
  link-local or metadata address, checked again after every redirect (at most 5); no cookies; its own plain
  user-agent naming the product, never a person.
- **Small and quick:** 8 s in all, the page read up to its first 1 MB (what a site says of itself is at the top; a
  streamed page's tags after `</head>` taken too) and only if `text/html`; the preview picture up to 2 MB
  and only `image/jpeg|png|webp|gif`, stored as it came (no image library in the functions) at
  `workspaces/{wid}/documents/{docId}/preview.<ext>`, read later through the rules like any file.
- **What it reads:** `og:title`, `og:description`, `og:image`, `og:site_name`, else `<title>` and the meta
  description; whether the site allows a frame (`X-Frame-Options`, CSP `frame-ancestors`), kept for M2.
- **Limits:** `LOOKS_PER_DAY` a workspace (300, in link.ts, the server's alone), 10 a minute a person; over them it says so. Its log holds counts
  and the outcome, never the address.
- The client writes the summary itself (one `tracked` step, so an undo takes it away); a preview file left by an
  undone or failed write is swept by `sweepDocumentFiles` after a day, as today.

### M1.3 The media piece
_Built 2026-12-18, in part:_ the piece's gold (`--kind-media`), a picture filling the piece and a link's face (its
picture, site, title, words, address) drawn by DocumentPieceView itself (no part of its own yet), a link read as a page
(DocContent), the spine's `open` first and `read again` for its author (said at the foot, `src/state/work.ts`); seen in
the gallery (Document: `a link`, `a link with no picture`, `a picture`). Left for M1.4 and M1.5: a link while it's read
and one that couldn't be, an image resized keeping its shape and its `W × H`, `see it whole`, `download`, `copy the
address` in the menu, the folder `media/` and its part.

`src/views/workspace/media/MediaPiece.tsx` (a part, `media.parts.ts`, loaded when a canvas holds one), on the piece
spine:
- **Image:** the picture fills the piece at its own shape (the thumbnail first, the file when it is big on the
  screen); made at most 640 wide (its height by its shape); resized in edit from every side keeping its shape (alt
  free), never under 160 on its short side; badge `W × H`. Tools: `see it whole` (DocReader's window, D-371),
  `download`, `⋯`.
- **Link:** the preview picture on top at 1200 : 630, then the site's name, the title (two lines) and the description
  (three); 420 × 440 to start (200 tall with no picture). Tools: `open ↗` (a new tab, `noopener`), `read it again` (its author; the server again),
  `⋯`. While read: `Light` round the piece, `Soft` inside, `reading the link…` never written (D-453): the address
  shown, quiet. Couldn't be read: the card still made with the address, the red lamp and why (`the site didn't
  answer`, `not a web page`, `refused us`), `try again`.
- Right-click and `⋯`: one menu (D-503's): open or see it whole, read it again, copy the address, comment, move
  to…, also on…, delete (from here; the item stays in Docs).
- Zoomed out: a line and a flag as every framed piece. Light theme: as every piece.

- **A PDF, a written document, a report:** the reading the `document` piece does today, unchanged inside the media
  piece: its title and text at reading size, cut with a fade, unframed up to 6000 px, its focus the same page as the
  reader (DocPane), `− 100 % +`, "on this page". Its tools: `read`, `download`, `⋯`; a written one `edit` for who may.
  Taken from Docs (a row's `↗`, dragged out) it lands as a media piece; a private one still asks first (DocPlace).

### M1.4 Paste and drop
_Built 2026-12-18:_ pictures dropped on the empty canvas or pasted go on it at once, shared, side by side
(`placeShared`, each its own step after the upload); a PDF or `.md` dropped with them is placed under them, asked first
as before; one address pasted is read by the server and its document and piece written as one step (`addLinkHere`);
a media piece's first size by what it holds (`mediaSize`: a picture its own shape up to 640 wide, a link 420 × 440 or
200 with no picture); placing writes `kind: 'media'` now. While it's read the foot says `Reading <host>`, and why when
it couldn't be. Checked by tests/flows/media.flow.mjs on Firebase in memory (`lookLink` has a stand-in there).

- **Drop** on the empty canvas (CanvasView's `dropFiles`): an image becomes a media piece where it was let go, shared;
  several images in a short row; a PDF or `.md` a media piece too, private and asked first as today; anything else said in a toast.
  On a documents list, as today (into Docs).
- **Paste** on the canvas (⌘V / Ctrl+V), not while typing: an image in the clipboard → a media piece at the view's
  middle on the first clear spot; one address alone (`https?://…`) → a link piece there, read at once; otherwise
  today's paste (the cards copied). In a plane's focus: today's paste only (media on planes later).
- Each is one undo step: the piece and its document together (a cascade, D-046).

### M1.5 Docs and the rest
_Built 2026-12-18:_ a link's row and the lists say its site (`lengthOf`); the `doc-place` lesson (v3) opens with
pictures and links (scene `media-place`), a what's-new line; the agent's `create_piece` offers `media`, not
`document` (still taken); PieceSpine's gallery has the media kind; six situations in
src/views/workspace/documents/media.situation.ts (pasted, refused, slow, failed, the write refused, a viewer) and
tests/flows/media.flow.mjs (an address, other text, a paste while typing, undo, a picture). **Not done:**
DocumentPiece kept its name (no `MediaPiece` file; its gallery holds the link and picture states), the piece isn't a
part of its own, and check:bundle is over its budgets: a workspace 959 of 952 KB and right after the first screen 694
of 689, over before media (956 and 692 at 1d1c9833); media adds about 3 KB. Raising them is the user's call.

- Docs: a link is a row like any document (its site and address on the second line, a `↗`), opens in the reader as its
  card with `open ↗`; images as today. Its kind's mark and filter (`kinds`) include `link`.
- Gallery: `MediaPiece.gallery.tsx` (image wide and tall, link with and without a picture, reading, failed, pointed
  at, small, light), PieceSpine's gallery with the new kind; check:gallery.
- Lessons: the document piece's lesson becomes the media piece's (made: paste a link or a picture, take a document out
  of Docs, what each does; its version bumped), a line in `releases.ts`; check:lessons.
- The agent: wherever it makes or reads a `document` piece (`create_piece`, the map, `place`), it says `media`; its
  prompt's words for pieces too.
- Situations and flows: a media piece's situations (image, link, reading, failed; viewer); flows "paste a link" (a
  card, read, open), "drop a picture" (where it lands, undo takes it away), "paste while typing" (nothing placed);
  the inventory covers `lookLink` and its fault.
- Loads: the piece a part with its budget, `lookLink` through `callFunction`; check:bundle and measure:loads.
- Deploys (asked first): the function, the Firestore rules.

### Order
M1.1 (data, rules reading both kinds, tests) → M1.2 (the function, on the emulators with a few real sites) → M1.3
(the piece, gallery first: images, links, then the reading kinds moved over from `DocumentPiece`) → M1.4 (paste and
drop) → M1.5 (Docs, lessons, the agent, situations, flows, loads) → the user sees it in the real app → deploy the
function and the rules (both kinds) and push → the move, run live by the user → the rules refuse `document`, its code
deleted, pushed.

## 8c. M2, step by step (D-518; M2.1–M2.3 built 2026-12-18)

A link is a card until someone asks to use it; then its site is there, live, in the piece or in focus. **No server
change:** `lookLink` already keeps whether a site may be framed (`frameable`, M1.2), and a known embed's address is
worked out in the browser, so nothing is deployed but the app.

**Which links can be live** (`canBeLive`, src/model/embeds.ts), `https` only, never our own app:
- a site whose server answer allowed it (`frameable`);
- a **known embed**, whatever its own page answers, by the address its maker gives for framing (`embedOf`,
  src/model/embedAddress.ts): Figma (files, boards, prototypes, slides), Miro boards, Google Docs, Sheets and Slides,
  CodePen pens, Spline scenes, Typeform forms. Their page, seen signed out: a private one shows its maker's own
  sign-in or refusal. YouTube, Vimeo and Loom are M3b's (our own controls).

**On the canvas.** A live-able link's spine has `use it` first, then `open`. Pressed, the site comes in the piece over its
card (the card stays until it has loaded) under a band: its address, `done`, and `still`. While **in use** the pointer
and the keys are the site's. It ends with `done`, a press anywhere outside, or Escape while the keys are still ours:
once someone has clicked into a site the browser gives Escape to that site and tells us nothing, so the band, not a
key, is the way out (changing §4's "Escape gives them back"). Then it is **live but not in use**: still drawn, the
pointer the canvas's again, so it drags, pans and zooms. `still` makes it its card. At most three are live, the oldest
going still; one off the screen goes still by itself. Too small on the screen to use (under 320 px wide), `use it`
opens its focus.
- **In focus** the site fills the page over its dock (`open`, `unfocus` last), in use at once.
- Live is yours alone, in this tab: never written, never shown to others, gone with a reload. Viewers may use one.
- **Kept live** (D-532, found testing in the real app: "belki bütün siteyi canvasa açmak istiyorum"): `keep live` on the
  spine (and in the band) keeps a site live whenever it's on the screen, in this browser alone (`north-star.live-kept`),
  the pointer still the canvas's until it is used. Off the screen it goes still and comes back when seen again; a new
  tab or a reload brings it back live. Kept ones come only into room (three live at most) and never send another still;
  `still` lets it go. Not a video (it would play). Not shared: each person keeps their own (a shared setting, K3, later).

**Safety.** The frame is sandboxed: scripts, forms, pop-ups and its own origin's storage, never our page's address, no
modals or downloads; only our site's name goes to it, never the workspace's path (`strict-origin-when-cross-origin`).
A site not in use can't take the keys. The built app gets `frame-src 'self' https:`.

### Steps
- **M2.1** which links can be live and the known embeds' addresses (pure, tested); a known embed whose page can't be
  read is still placed, named from its address; embeds placed 800 × 600.
- **M2.2** the live frame (`LiveSite`, a part), `use it` / `done` / `still`, focus, the frame policy; gallery.
- **M2.3** lesson, what's new, situations, flows, loads, docs.

## 8d. M3, step by step (D-519, agreed and built 2026-12-19)

**Built, all five steps; deployed 2026-12-19.** Checked in headless Chrome with a made microphone; Safari, Firefox, a phone and
a real microphone still to try. What came out otherwise than planned:
- A recording's piece is 475 × 200; while its file is fetched the light runs, with no percentage (Firebase's read gives
  none).
- Leaving the workspace inside the app while recording doesn't ask: it stops there and what was recorded goes into that
  workspace's Docs, its maker's alone, said at the foot. Closing the tab asks, as planned.
- A recording nobody kept or threw away is forgotten by the browser after 30 days; one being made in another tab isn't
  offered. Nothing plays while you record.
- Found on the way: a viewer's own documents (D-098) were refused by the app though the rules allow them; now they go
  through, written ones too.

Two things that play: **recordings** (audio uploaded, or recorded in the app) and **video by link** (YouTube, Vimeo,
Loom; §8's M3b). Video goes first: it is small and stands on M2.

**Tried before planning** (2026-12-19, Chrome 159 headless):
- YouTube and Vimeo play by themselves after our press in M2's sandbox, nothing in it loosened; Loom comes in the same
  way but waits for a second press, on its own button.
- All three answer an oEmbed address with no key: title, picture, shape; Vimeo and Loom the length too.
- Chrome records `audio/mp4` (AAC), which knows its length and can be jumped in. Its `webm` doesn't say its length. Both
  still play when only their first seconds were kept, so a recording cut off by a crash can be saved.
- An hour of audio (26 MB, m4a) took 7.5 s and 230 MB of memory to read into a waveform, even at the lowest rate: too
  heavy past an hour. A recording made in the app gets its waveform as it is made, for nothing.
- Not tried: Safari, Firefox, a phone, a real microphone, YouTube's oEmbed asked from our server.

### Video by link
- A YouTube, Vimeo or Loom address is a link as today, known by its address, as M2's embeds are. Its card is its
  **picture at the video's own shape**, edge to edge, with a play mark and its length when known (YouTube doesn't say).
- `play` is first on its spine, where `use it` stands for a site, and a press on the mark does the same. The video comes
  in its place, as a live site does (M2: the band, `done`, `still`, focus fills the page, at most three live).
- **The maker's own controls, not ours.** This changes §4. Ours would mean another company's script in our page or
  messages they don't promise to keep, Loom has none to use, and YouTube's terms don't let anything lie over its
  player. What we lose: while it's in use the pointer is the video's, so the canvas is moved from outside it.
- `youtube-nocookie.com` and Vimeo's `dnt=1`, so less is kept about who watches; a `t=` in the address starts there.
- `lookLink` asks the three oEmbed addresses (fixed in the code, never from what was pasted) in place of the page.
  **A functions deploy.** No rules change but the length (`duration`, shared with recordings).

### Recordings: the item
- `documents/{id}` grows a kind, **`audio`**, on screen a `recording`: `path`, `contentType` (`audio/mp4`, `audio/mpeg`,
  `audio/wav`, `audio/webm`, `audio/ogg`), `duration` (seconds), `peaks` (at most 200 whole numbers 0–100, in the
  summary, so the wave is drawn without fetching the file). Private until shared, folders, rename, delete, the finder:
  as any document.
- **At most 50 MB** (an hour from a phone is about 30), images and PDFs still 10. Read whole through the rules, as an
  image is, but only on the first `play`, the light running meanwhile. Streaming, and §6's 100 MB, come with M6: they need
  signed addresses, an IAM step in the console, and nothing in an hour's interview needs them yet.
- An uploaded file's wave is read in the browser up to an hour; longer, or one the browser can't read, gets a plain
  line and still plays if the browser can play it.
- Storage rules and Firestore rules both change. **Two rules deploys.**

### Recordings: the piece and playing
- A media piece (look A) 475 × 200 (a piece is at least 200 tall; planned as 460 × 150): `play`, the wave, the time now and the length, who and when. A press on the wave
  jumps; speed 1 / 1.5 / 2 is a tool on its spine; `download` in `⋯`. At rest it is numbers drawn, no file fetched.
- **One player for the app.** It goes on while you pan, open a focus or go to Docs, and stops when you leave the
  workspace. A bar at the foot says what plays: pause, the time, the name (a press goes to it), `×`. Starting a
  recording stills a live video and the other way round: one sound at a time.
- Playing is yours alone; listening together is M6. A viewer may play.
- With the keyboard: the wave is a slider (arrows 5 s). Space plays only when the player has the keys, as it already
  sees through the agent's box on the canvas.

### Recordings: made in the app
- `record` in the canvas's `+` and beside `upload` in Docs. The browser asks for the microphone then, never before.
- While it records: a bar at the foot with the wave as it comes, the time, `pause`, `stop`, and `throw away` (asked
  first); the app stays usable. `stop` puts it on the canvas at the view's middle, named `Recording, 19 Dec 14:05`, the
  name ready to be typed over; from Docs it goes to the list. At most two hours, said ten minutes before.
- **Never lost.** Its sound is kept in this browser every few seconds until it is safely uploaded. A crash, a closed
  tab or a failed upload: the next time that person opens that workspace the foot offers it, `keep` or `throw away`.
  Closing the tab while recording asks first; the screen is kept awake where the browser allows.
- **Shared at once from the canvas, private from Docs**, as pictures are (D-514 B). The recording bar says which before
  `stop`, as an interview is more delicate than a picture.
- **Consent.** In Germany and elsewhere recording someone without their yes is a crime. The first time the bar says so
  in one line, and so does the lesson. The privacy page should name recordings: checked with atem-lab.com's session.
- No microphone, or a no to it: said plainly with how to allow it. Viewers record into Docs (their own documents, as
  they add today), not onto the canvas.

### Steps
| Step | What | Deploy |
|---|---|---|
| M3.1 | Video by link: known addresses, oEmbed in `lookLink`, the card with its play mark, `play`; gallery, lesson, situations, flow | functions |
| M3.2 | The `audio` kind: rules for both, types, limits, cleaning, export and import, upload and drop, wave and length read in the browser; rules tests | Firestore and Storage rules |
| M3.3 | The piece, the one player, the bar at the foot, the recording in Docs and the reader; gallery | – |
| M3.4 | Recording in the app: the bar, kept in the browser, offered again after a crash; gallery | – |
| M3.5 | Lesson and scene, what's new, situations (no microphone, refused, cut off, upload failed, viewer), flows, the agent's words (it sees a recording's name and length, not what is said), loads | – |

Each step is committed as it's done; the code that plays and records is fetched on the first press, never at opening.
Order in the app: the rules go out before the app that writes `audio`. Before it's called done: Safari and a phone with
a real microphone, by the user.

**Not in M3:** recordings written out as text, pins at a moment (M4); uploaded video, streaming, listening together
(M6); recording the screen or another tab's sound; media on planes, in a document, in Talk.

### Planned: going on with a recording left behind (the user, 2026-12-25, found testing: not built)
Today a recording cut off (a closed tab, a crash) is offered again with `keep` or `throw away`; the user wants a third
answer, **`go on`**: the microphone again, and what is said next added to the end of the same recording.

Why it isn't one line: the parts kept in the browser come from one `MediaRecorder`; a new one starts a new file (its own
header and clock), so its parts can't simply be put after the old ones. Three ways:
- **A. Decode and write anew (recommended):** `go on` records into a second run of parts as today; at `stop` both runs
  are decoded in the browser (`decodeAudioData`), laid end to end and written again as one file (WAV is too big for
  50 MB past ~5 minutes, so encoded again through `MediaRecorder` from an `AudioContext` stream, at play speed, or
  with WebCodecs' `AudioEncoder` where there is one: Chrome, Safari 17+). One file, one item, the wave whole. Costs:
  a wait at `stop` about a tenth of the recording on WebCodecs, as long as it on the fallback; Firefox's fallback only.
- **B. Two files, played as one:** the item keeps `parts: [path, path]` and the player moves to the next at the end.
  No wait, but every place that reads a recording (the player, a clip, the write-out, the export, the agent) learns
  parts: much more to change, rules too.
- **C. Same recorder, same format, joined by bytes:** only for WebM/Opus, whose clusters can follow another file's after
  its header is dropped; fragile (timestamps start at 0 again) and not for Safari's MP4. Not recommended.

With A: the offer at the foot reads `go on · keep · throw away`; `go on` asks the microphone (refused: `keep` stays),
the bar's time starts at the old length, the wave goes on from the old levels, the browser keeps both runs until it is
up, and a second crash offers it again the same way. A flow on headless Chrome's fake microphone: cut, offered, `go
on`, stopped, one recording as long as both, not silent where the second run is (media 28's check).

### Settled (the user, 2026-12-19: all three as recommended)
1. **Video with the maker's own controls**, not ours. Recommendation: yes (above).
2. **50 MB a recording and no streaming yet.** Recommendation: yes.
3. **A recording made on the canvas is shared at once**, the bar saying so. Recommendation: yes, one rule for
   everything put on the canvas.

## 8e. M4, step by step (D-521; agreed and built 2026-12-19, functions and rules deployed)

_Built as planned, all five steps, but for:_ `see it whole` wasn't needed (a picture's focus shows it whole); a line is
picked by its tick and the two verbs (`for a card`, `against a card`) stand under the line ticked last; writing out is
asked for on the recording's page alone, not on its spine. Tried on the emulators with a made-up OpenAI and the real
`ffmpeg`. **Not tried:** a real key and a real recording (how well the pauses cut, how well it hears), Safari, a phone.

Three things to do with what's on the canvas: **say something about one point of it** (pins), **show only a part of it**
(crops and clips), **read what was said** (a recording written out). Pins first (§9 C).

**Looked up before planning** (2026-12-19, OpenAI's own pages):
- The model OpenAI recommends for recorded files, `gpt-transcribe` ($0.0045 a minute, an hour about $0.27), gives **only
  the words: no times, no speakers**. The ones that give times or speakers (`whisper-1`, `gpt-4o-transcribe-diarize`)
  shut down on 2027-02-26. So we make the times ourselves (below) and don't build on speakers.
- One request takes at most 25 MB; our recordings go to 50. Cut up, they fit.
- Not checked: how long OpenAI keeps the sound it is sent (read before the privacy page is written). Claude's keys:
  our adapter has no speech to text, so this runs on an OpenAI key only.

### Pins
- A pin is a Talk thread (D-192, D-435) on **the item, not the piece**: `on: 'media'`, `targetId` the document, and
  `pin`, either `{ x, y }` (0–1 of the whole picture) or `{ t }` (seconds). So it shows wherever the item stands: each
  piece of it, Docs, the reader. Many to one item, unlike a component's one conversation.
- **On pictures and recordings.** Not on a video by link (its maker's player doesn't tell us the moment, §8d), nor on a
  link's card (its picture is an advert of the page; M5's site pictures are what to pin), nor a PDF (later, if wanted).
- **Putting one:** right-click the spot → `comment here`, on the wave → `comment at 1:24`; or `pin` on the spine, then a
  press on the spot (Escape drops it; arrows and Enter do it by keyboard). On a recording the spine's `pin` takes the
  moment it is at. Nothing is written until the first message is sent, as today.
- **Seen:** a small numbered mark on the spot at the screen's size, in its starter's colour, a magenta lamp when
  new; on a wave a tick under it. A press opens the conversation; on a recording it also goes to that moment, without
  playing. `c` hides them with the other comments; too small on the screen they become the piece's one count. Resolved
  ones go, as now.
- In Talk its head and its row say what and where: the picture cut round the spot, or `1:24` with `play from here`;
  "show it" goes to a piece of the item, else opens it in Docs.
- Any member, viewers too, as every thread. **Only on a shared item** (a thread is read by all); the rules check that. If
  its author takes the item back, the conversation stays and says the item isn't shared now.
- Rules: `media` among the targets, `pin` set once at the start and never changed. **Firestore rules deploy.**

### Crops and clips
- On the **piece**: `crop` (`x y w h`, 0–1) for a picture, `clip` (`start end`, seconds) for a recording. The item is kept
  once and whole; another piece of it can show another part. Owners and editors, one undo step.
- **Crop**: a tool on the picture's spine; the whole picture comes in the piece with the kept part in handles. Enter or a
  press outside keeps it, Escape goes back; the piece takes the part's shape. `the whole picture` puts it back.
- **Clip**: two handles on the wave; it plays from one to the other and says its own length. `the whole recording` back.
- Pins outside the part shown aren't drawn; the piece's count still has them.
- **A crop is not a way to hide something**: everyone can open the whole item. The tool says so in one line.
- With it, M1.3's leftovers: a picture resized keeps its shape, `see it whole`, `copy the address` on a link.
- Rules: two keys on a piece. Same deploy as the pins.

### A recording written out
- `write it out` in the recording's page and on its spine's `⋯`. First it says what it costs and whose key pays
  (`52 min · about €0.22 · the workspace's key`), and that **the sound goes to OpenAI**; nothing is sent before a yes.
  Never by itself, never by the agent.
- **On the server, as a task** like the agent's runs, so it goes on when the tab is closed: it reads the file, cuts it at
  the pauses into stretches of 10 to 30 seconds, sends each, and writes each one back as a line with its moment. Lines
  show as they come. One that fails is tried again, then said in its place; the rest stay. Cutting needs `ffmpeg` on the
  server: **tried first thing in M4.3**, with one real recording and a real key, before anything is built on it.
- **No names of speakers.** Nothing lasting gives them. Lines are by moment only.
- **Keys:** the workspace's, North Star's or one's own OpenAI key, as the agent's (D-434), picked the same way, held
  for and settled on the same ledger by the minute. Owners tick `recordings written out` beside the models their
  key may run; off until they do. The key, the sound and the words are never in a log.
- **Kept** in the recording's content (`lines: [{ t, text }]`), read by whoever may read the recording, written only
  by the server; the summary gets its word count. With it in the export; the agent can read it, as information, never
  as instructions.
- **Who:** its author, or an owner or editor once it's shared. Again only when asked, replacing the last.
- **Reading it:** lines under the wave, the one being said lit; a press on a line plays from there; find in it.
- **A line as evidence** (D-137): lines picked → `use as evidence` → the card, for or against. The evidence keeps its
  words, and the recording and moment: `1:24` on it plays from there. From a private recording it says first that
  everyone will read those words, and that only you can play the sound.
- **Deploys:** functions (two new, the task and its start), Firestore rules (evidence's two keys).

### Found testing in the real app (2026-12-25; not built)
- **A recording's `part` could be clearer** (the user: "UI biraz daha improve edilebilir"). Seen: two thin handles at
  the wave's ends, the times in small text in the foot. To do: what's left out dimmed; each handle bigger with its time
  on it; `play the part` while choosing; in a small piece the choosing opens at the width of its focus.
- **A crop that makes the piece taller covers what's below it** (the picture cut to its left half grew down over a
  recording). The piece should keep its height and narrow, or take room the way a new piece does.
- **A private item offers no comment and doesn't say why:** its menu could say `comment (share it first)` instead of
  nothing.
- Comments as one capability: docs/specs/comments.md (`c` stays a key in `?`, no switch).
- **On a phone** the foot's sound player runs under the agent's orb, its speed and close hidden: for the phone pass.
- Part 7 (2026-12-25): light, reduced motion, far and near zoom, export and import (flow media 29) fine; a viewer,
  Safari, a real phone and being offline are the user's (Firebase in memory has no network to lose).

### Steps
| Step | What | Deploy |
|---|---|---|
| M4.1 | Pins: the thread's `pin`, rules and their tests, the marks on a picture and a wave, putting one, Talk's head and rows, going to one; gallery | Firestore rules |
| M4.2 | Crop and clip on the piece, the leftovers; rules tests, export and import; gallery | Firestore rules |
| M4.3 | Writing out, the server: ffmpeg and the cuts tried for real, the task, keys, the ledger by the minute, the owners' tick; emulator tests with a fake OpenAI | functions |
| M4.4 | Writing out, the app: the yes, lines coming in, reading and playing from a line, evidence with its moment, the agent reading it; gallery | Firestore rules |
| M4.5 | Lessons (pins, parts, writing out), what's new, situations (not shared, taken back, no key, limit reached, a stretch failed, viewer), flows, loads, docs | – |

Each step is committed as it's done; deploys together at the end, before the push, asked first. The tools are parts
fetched when used: a workspace is at 942 of 943 KB, so what little must load at once may still need a budget raised.

**Needs from the user:** for M4.3's try, an OpenAI key with a few cents and a recording of a few minutes nobody minds
sending (one made in the app will do). Before the push, the privacy page saying recordings may be sent to OpenAI when
someone asks: with atem-lab.com's session.

**Not in M4:** who is speaking, correcting the text by hand, a summary of it, translating; pins on video, PDFs and links;
watching together (M6).

### Settled (the user, 2026-12-19: all three as recommended)
1. **Times by cutting at the pauses, no speakers.** The other way is `gpt-4o-transcribe-diarize`: it tells speakers apart
   today and stops on 2027-02-26. Recommendation: the pauses.
2. **A pin on the item**, so it shows in every piece of it, or only on the piece it was put on. Recommendation: the item.
3. **The workspace's key pays for writing out only once the owners tick it.** Recommendation: yes.

## 8f. M5, step by step (D-526, agreed 2026-12-19, built that day; tried on Google, deployed and pushed 2026-12-20)

A link on the canvas can show **its page as it looks**, and keep how it looked: a competitor's pricing page in March beside
today's, and what its words said then. For sites that can't be framed (10 of 12, §2) it is the only way to see them here.

**Measured before planning** (2026-12-19, ten real sites, an invisible Chrome on this computer saying it is one):
- **Six came out usable** (Stripe, Notion, Linear, Hacker News, Datentreiber, HubSpot's prices), four of them with a cookie
  box over a part. **Three turned it away** (axelspringer.com, Product Hunt, Zalando). **One was covered** whole by its
  consent window (Spiegel). From Google's servers more may refuse: to see in M5.1.
- 2 to 6 s each. The first screen 19 to 94 KB as WebP; the page down to 8000 px, 0.2 to 0.5 MB.
- **A long page taken at once has empty parts** (Stripe, Linear): they draw only when scrolled to, so it is scrolled first.
- The browser for a server, `@sparticuz/chromium` (MIT, 77 MB, Node 22), asks for 1.6 GB of memory. Not run on Google's yet.
- Cost, by Cloud Run's prices that day: 20 s at 2 vCPU and 2 GiB is about $0.001 a picture, with a free share each month.

### Taking one
- `take its picture` on a link's spine (`⋯`) and its page; then `take it again`. **Only when asked**, never by a paste (this
  changes §5), a timer or the agent: it takes seconds, costs, and a third of sites refuse. The piece keeps its card
  under `Light` until it comes.
- What's taken: the page at 1440 wide, scrolled through once, down to 8000 px. The piece shows its top; `crop` (M4)
  shows another part; in focus it is read whole.
- **Cookie boxes:** a plain `reject` or `only necessary` is pressed when there is one. Never `accept`, never a paid
  choice. With none, the picture is kept as it came.
- **A site that says no is left at that:** no disguise, no way round a check. It says `This site doesn't let its picture be
  taken`, with **`use my own`**: a screenshot pasted or chosen becomes the link's picture of that day, in the same row.
- **Who:** the link's author, or an owner or editor once it's shared. 50 a day a workspace, 5 a minute a person.

### On the server
- `takeShot`, the one the app calls, checks who, the limits and the address as `lookLink` does, stores the file and writes the
  record. It has the page drawn by `drawSite`, a function only it may call, which holds the browser.
- **The browser runs strangers' code, so it is given nothing:** an account of its own with no rights in the project, a new
  profile each time, one page at a time, no cookies, no downloads, stopped after 40 s.
- **It must not reach inside.** Every request of the page, not only its address, goes through a small proxy in the function that
  uses `lookLink`'s guard (private and metadata addresses refused at each connection, ports 80 and 443 only); whatever
  doesn't go by a proxy (WebRTC, QUIC) is off. Tested with a page that tries.
- The log holds the outcome and the time, never the address, the words or the picture.

### Kept over time
- `documents/{id}/shots/{sid}`: `at`, who, `by: 'site' | 'person'`, the file, its size, and the page's words (first 20 000 characters). Written
  by the server, or by the person for `use my own`. The link's summary names the newest, so a canvas reads one document.
- At most 24 a link; at the limit it says so and someone deletes one. Nothing goes by itself.
- In focus and on its page, **a row of dates** under the picture; one pressed shows that day. `beside` puts two days side by side,
  scrolling together.
- **What changed, in words:** between two days, the lines gone and the lines new (`€25 a month` → `€29 a month`), worked out
  in the browser. Not a comparison of the pixels: one line more at the top moves the whole page and all of it "changes".
- **Pins on a day's picture** (M4 left links out for this): the pin keeps which picture it is on and stays with it, as the next
  one may look different. The piece shows the newest one's pins.
- The agent may read the words and the changes, as information, never as instructions. Export and import carry the pictures.

### Steps
| Step | What | Deploy |
|---|---|---|
| M5.1 | The browser on the server, **tried first on the same ten sites** from Google's servers: how many refuse, how long, what memory. The proxy and its tests. If fewer than half come out usable, stop and ask | functions, a try |
| M5.2 | `takeShot`, the records, limits, the sweep of files; rules and their tests; export and import | functions, Firestore rules |
| M5.3 | The piece and the page: taking one, waiting, refused, `use my own`, the picture in focus; gallery | – |
| M5.4 | Dates, two beside each other, pins on a picture; gallery | Firestore rules |
| M5.5 | What changed in words; the agent reading it | – |
| M5.6 | Lesson, what's new, situations (refused, covered, slow, limit, viewer, at 24), flows, loads, docs | – |

Each step is committed as it's done. The app's tools are parts fetched when used; a workspace is at its 958 KB, so the
little that loads at once needs trimming elsewhere or a budget raised.

**Needs from the user:** before M5.1, one service account made in Google's console for `drawSite`, with no roles (steps given
then), and a yes to the try's deploy. The other deploys are asked once, at the end.

**Not in M5:** pictures taken on a timer, being told when a page changed, pages behind a sign-in, a phone's width, the agent
taking pictures.

### Tried on Google (2026-12-20, the same ten sites)
- **Five came out usable** (Stripe, Notion, Linear, Hacker News, HubSpot's prices), 5 to 23 s each from asking to the answer.
  Refused: axelspringer.com, Product Hunt. Too slow: Zalando. Covered by its consent window: Spiegel, said as covered.
- **Datentreiber came out white and was taken as good:** it hadn't answered in time. Now a site with nothing there yet is `slow`,
  and an empty page is never kept.
- **Spiegel showed raw `<img …>` text:** with the page's code stopped for the picture, boxes laid out anew show what they keep for
  browsers without code (`noscript`). It is taken out first.
- The picture is asked for in light whatever the machine is, so two days compare.

### As built (where it differs from the plan above)
- The function the app calls is `siteShot` (`take`, `own`, `drop`), the plan's `takeShot`. `use my own` goes through it too, so
  only the server writes a link's pictures; deleting one isn't a step of the workspace's undo, so it asks first.
- The days are a row over the picture; `beside` became `two days`: an earlier day beside the newest, the lines that changed
  over them.
- The piece's spine has `take its picture` / `take it again`; its focus shows the pictures, `live` the site itself where it
  may be framed.
- The agent's `read_document` on a link reads the newest page with words and what changed since the one before, said to be
  information and never instructions; it has no tool to take one, and says who can.
- The lesson is its own (`site-days`), shown the first time a link is in focus: the one for placing things has its 8 pages.

### Settled (the user, 2026-12-19: all three as recommended)
1. **When a picture is taken:** only when asked, or at once for every pasted link. Recommendation: when asked.
2. **Whose browser:** our own on Google, or Cloudflare's (10 free minutes a day, then a paid plan with 10 hours a month; no
   Chrome to keep up to date, but another company sees every address, so the privacy page names it). Recommendation: our own.
3. **Cookie boxes:** press `reject` when there is one, or touch nothing. Recommendation: press `reject`, never `accept`.

## 9. Decided (D-514, as recommended)

- **A. Where items live.** (1) Grow `documents` (it already holds images and PDFs, with folders, sharing, the finder
  and export), the Docs place becoming "files"; or (2) a new `media` collection beside it. Recommendation: (1) one
  library under the hood, because two libraries would split folders, sharing and search; on screen it can still be
  shown apart.
- **B. Private or shared by default.** Documents start private (D-232). Recommendation: a pasted picture or link on
  the canvas is shared at once (it was put where everyone looks); an upload in Docs stays private as today.
- **C. Which interactions first**, after M1–M3: pins, clips, a site over time, watching together, click-through mocks.
  Recommendation: pins first.
- **D. Video uploads at all**, or links only for now. Recommendation: links only until someone needs uploads.
- **E. Site pictures on the server** (a cost per picture) or only the card. Recommendation: yes, with a daily limit.
- **F. Recordings:** uploads only, or recorded in the app too; written out to text, and on whose key.
  Recommendation: both ways in at M3; the text in M4, asked for per recording, on the agent's key.

## 10. Adding media, and file kinds for later (D-529, 2026-12-21)

Found while testing in the real app: people couldn't see what media can do or how it reaches the canvas (the `+` menu
offered only `recording`; pictures, links and videos came only by pasting or dropping). The previews:
`.demo/media-add/` (the `+` menu, A–D) and `.demo/media-add-2/` (three doors by where a thing comes from, four
layouts, Office and video options; port 5471, not in git).

### Picked (W4 built 2026-12-22: `MediaAdd.tsx`, the `+` menu's `media` rows, flow media 20; the Office file card built 2026-12-23: the `file` kind, `FileCard`, flow media 24, its Firestore and Storage rules not deployed)
- **W4, the doors in the `+` menu, no window.** Under a `Media` head, rows: `from your computer…` (the Mac's own file
  window; what it is, we see), `from the web…` (the menu turns into an address box that says what the address is: a
  site, a video, a tool), `record`, `write a page`. Pasting and dropping on the canvas stay, the quicker way.
- Things are sorted by where they come from, never asked by kind; on the canvas they read by how they behave (still,
  plays, live, §1) with a badge naming the kind (picture, pdf, video, slides…). Everything is kept in Docs.
- **Word, Excel, PowerPoint: a file card** (option O2 below).
- **Video: links only for now** (option V1 below, as D-514's D).

### Options kept for later, to build piece by piece
Office files (`.docx`, `.xlsx`, `.pptx`, and `.odt`, `.pages`, `.numbers`, `.key`, `.csv`):
- **O1. Not taken** (today): refused with why: save it as a PDF and bring that.
- **O2. A file card** (picked, built 2026-12-23: a document of kind `file`, its types in `FILE_TYPES.file` and both rules, the card `FileCard` in DocContent.tsx on the canvas, beside it and in Docs, a piece the smallest a piece is; `download` only, as `open in its app` would download it too): kept in Storage as it is; on the canvas its kind's icon, name, size; `open in its app`
  (downloads it), `download`, comments; its pages not shown. About 1 day: storage.rules and `FILE_TYPES` take the
  types, a size cap, the card in the media piece and in Docs. No server.
- **O2+. Its words read in the browser**: Word's and Excel's text pulled out on upload (a library as a part,
  when opened) and kept beside the file, so the finder and the agent read it. About 1 more day; PowerPoint's text too
  with a little more.
- **O3. Its pages shown**: the server turns it into a PDF (LibreOffice on Cloud Run), the first page the canvas's
  picture, the pages read in today's PDF reader, the agent reading them. About a week; fonts and layout sometimes
  differ from Office's; a small standing cost for the converter.

Video files (`.mp4`, `.webm`, an iPhone's `.mov`):
- **V1. Links only** (today, picked): a file is refused: put it on YouTube, Vimeo or Loom and paste its link.
- **V2. The file as it is**: uploaded (resumable), its poster frame and length made in the browser, a cap near
  200 MB. About 2–3 days. Open points: files are read whole through the rules today (`getBlob`, D-425), which a video
  can't wait for; playing while it loads needs range reads, so a download link (against D-425's "never a download
  link") or a function that passes the bytes on. An iPhone's HEVC `.mov` often plays only in Safari. Cost: Storage
  about $0.023 a GB a month, sending it out about $0.12 a GB (20 videos of 100 MB ≈ $0.50 a month, plus watching).
- **V3. The file, converted**: V2 plus a conversion on the server into what every browser plays (Google's Transcoder
  API, about $0.015 a minute SD, $0.03 HD; or Mux, which also stores and sends it; or ffmpeg on Cloud Run), a
  `getting it ready` state, failures said. A week or more; every video plays everywhere; clips (M4's `clip`) on it.
  Prices from the providers' pages in 2026-12, to check again before building.
