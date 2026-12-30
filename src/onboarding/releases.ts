// What came in each release (D-315, onboarding.md §7): someone whose seen-state is older than a release gets its
// "what's new" once, one page per item, and the items' lessons are armed (shown on first use as `NEW`). Newest first.
// A release is a group of user-facing decisions, not a version number (the app has none). At launch the list holds
// only `launch` (onboarding itself, nothing to show as new: everyone starts as new, Q-026); every later release adds an
// entry here with the features it brought, and bumps those lessons' `v` in lessons.ts (CLAUDE.md, D-315).
// Plain data, no value imports (scripts/check-lessons.mjs loads it in Node).

export type ReleaseItem = {
  title: string
  // Its tab in what's new, when the title is long (`decks`); else the title, cut at a word to fit.
  tab?: string
  line: string
  // A demo scene (`src/demo/scenes/<scene>.tsx`).
  scene?: string
  // The lessons it arms.
  lessons: readonly string[]
  // `[show me]`: closes what's new and does this (events.ts / the coach know each action).
  go?: { label: string; action: 'side-view' | 'crumb-prompt' | 'finder' | 'guide' }
}
export type Release = { id: string; date: string; title: string; items: readonly ReleaseItem[] }

export const RELEASES: readonly Release[] = [
  {
    id: '2026-12-31-six-words',
    date: '2026-12-31',
    title: 'Test an idea, in your words',
    items: [
      // D-538 phase 4 step 4.3b (the user, 2026-12-30): the six change their words and look; fields later.
      { title: 'Rename the six', tab: 'bundles', line: 'In Bundles, `edit` on a customer, problem or any of Test an idea’s types changes its name, meaning, colour and sign.', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-30-six-as-data',
    date: '2026-12-30',
    title: 'Test an idea, as any bundle',
    items: [
      // D-540 (the user, 2026-12-30): the six's panels as any type made from data.
      { title: 'One kind of panel', tab: 'panels', line: 'Customers, problems, ideas, competitors, features and packages now show their links and fields as every other card type does.', scene: 'card-panel', lessons: ['card-panel'] },
    ],
  },
  {
    id: '2026-12-30-rated-by',
    date: '2026-12-30',
    title: 'A plan of your choosing',
    items: [
      // D-538 phase 4 step 1 (the user, 2026-12-30): a type's plan chooses its fields, as a package's impact and effort.
      { title: 'Rated by', tab: 'rated by', line: 'A type with a plan can keep only some of priority, impact and effort: tick them under `rated by`.', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-30-bundle-skills',
    date: '2026-12-30',
    title: 'Skills in bundles',
    items: [
      // D-538 phase 3 steps 1–2: a bundle's skills, their limits, and Test an idea's eight moved into its file.
      { title: 'Skills', tab: 'skills', line: "Test an idea's agent skills, like /compare and /swot, come with it: on its page, and in the agent's / menu while it's here.", lessons: ['bundles'] },
    ],
  },
  {
    id: '2026-12-29-bundles',
    date: '2026-12-29',
    title: 'Bundles, beside the canvas',
    items: [
      // D-538 phase 2 step 3: Bundles as a place, its map, a bundle's page, a type's pane.
      // D-538 phase 2 step 4: the ways in. Step 5: the card types window, Settings' page and use cases gone into it.
      // Step 6: the matrix, table and deck templates that name Test an idea's types are its setups.
      // Step 7: a bundle's words in the lessons' glossary and the agent's map while it is installed.
      // Step 8: what is installed travels with a workspace's file.
      { title: 'Brought in whole', tab: 'brought in', line: 'A workspace brought in from its file keeps the bundles it had: one without Test an idea comes in without it.', lessons: ['bundles'] },
      { title: 'Words', tab: 'words', line: "A bundle's own words, like segment or pipeline, show their meaning in lessons while it's here; the agent reads them too.", lessons: ['bundles'] },
      { title: 'Ready-made', tab: 'ready-made', line: "Matrices, tables and decks made for a bundle's types come with it: listed on its page, offered while it's here.", lessons: ['bundles'] },
      { title: 'All in Bundles', tab: 'all here', line: "Card types are made, changed and linked in Bundles now; `back to Sell's` puts a changed one back. The card types window is gone.", lessons: ['bundles', 'card-types'] },
      { title: 'Ways in', tab: 'ways in', line: "A card's `edit its type…` opens its type in Bundles; the `+`'s `more types…` shows what to add. A new workspace opens beside Bundles.", lessons: ['bundles'] },
      { title: 'A place for bundles', tab: 'bundles', line: 'Bundles opens from the left edge: a map of the card types here and to add. Add a bundle, take one out, change a type.', lessons: ['bundles'] },
    ],
  },
  {
    id: '2026-12-25-several-values',
    date: '2026-12-25',
    title: 'Fields, must-haves and faces for any type',
    items: [
      // D-538 step 1.1: a made type's field may hold several values, or a web address; a plane's filter narrows by them.
      // D-538 step 1.6: one rule for confidence and progress, the six's and every type's.
      { title: 'One rule for how sure', tab: 'sure', line: 'A type with a plan is as sure as the tested cards linked to it. Features and packages show how much inside is done.', scene: 'priorities', lessons: ['card-types'] },
      // D-538 step 1.5: a made type's face: each field by the badge, a row or the foot, in a look; wide cards.
      { title: 'A face of your own', tab: 'face', line: 'Your types show each field by the badge, as a row or at the foot: a word, box, lamp or bar. And `wide cards`.', scene: 'card-type-make', lessons: ['card-types'] },
      // D-538 step 1.4: a made type's list compared with another type, each row ≈ one of its cards.
      { title: 'Compared with, for any list', tab: 'compared', line: 'A list inside a type you made can be `compared with` another type: each row matches one of its cards, and that card lists them.', scene: 'card-type-abilities', lessons: ['card-types'] },
      // D-538 step 1.3: any made type judged on must-haves, as a feature is.
      { title: 'Judged on, for any type', tab: 'judged', line: 'Tick `judged on` for a type you made: its cards list must-haves, and a matrix unfolds them into rows to score.', scene: 'card-type-abilities', lessons: ['card-types'] },
      // D-538 step 1.2: a made type's fields under small heads in its card's panel.
      { title: 'Fields under heads', tab: 'groups', line: 'A type you made can put its fields under small heads in its card’s panel: ask the agent to group them.', scene: 'card-panel', lessons: ['card-panel'] },
      { title: 'Several values, and a link', tab: 'fields', line: 'A field of a type you made can hold several values, picked or typed freely, or a web address. The plane’s filter narrows by them.', scene: 'card-type-make', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-23-card-depth',
    date: '2026-12-23',
    title: 'Cards that count',
    items: [
      // D-536: a type's stage, dates and money, counts worked out from other cards, parts and progress.
      { title: 'Where a card is, and for how long', tab: 'stage', line: 'Tick `its stage` on a choice field of a type you made: the card shows its stage and how long it has been there.', scene: 'card-type-count', lessons: ['card-types'] },
      { title: 'Numbers worked out', tab: 'counts', line: '`what it counts` puts numbers on a card from cards linked to it or inside it: open deals, their worth. Press one to list them.', scene: 'card-type-count', lessons: ['card-types'] },
      { title: 'Dates and money', tab: 'money', line: 'Fields can be a date or money now; the workspace counts in one currency, set in Settings.', scene: 'card-type-make', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-23-office-files',
    date: '2026-12-23',
    title: 'Office files',
    items: [
      // D-529 (O2): Word, Excel, PowerPoint and the like kept as a file card.
      { title: 'Office files', tab: 'files', line: 'Word, Excel and PowerPoint files go on the canvas and in Docs as a card: its name, kind and size, and `download`.', scene: 'media-place', lessons: ['kind-guide'] },
    ],
  },
  {
    id: '2026-12-22-media-add',
    date: '2026-12-22',
    title: 'Media from the +',
    items: [
      // D-529 (W4): the `+` menu's media by where it comes from.
      { title: 'Media from the +', tab: 'media', line: 'The `+` adds media by where it comes from: your computer, the web, a recording, or a page you write.', scene: 'media-place', lessons: ['kind-guide'] },
    ],
  },
  {
    id: '2026-12-22-island',
    date: '2026-12-22',
    title: 'Tools that step back',
    items: [
      // D-534: a focus's dock an island of signs that steps back while you work.
      { title: 'Tools that step back', tab: 'tools', line: 'In a focus the tools float at the foot and step back while you work; move the pointer and they come back.', scene: 'plane-inside', lessons: ['focus-plane'] },
      { title: 'Beside the canvas', tab: 'beside', line: 'A picture, a link or a recording opens beside the canvas; drag the line between them, or make it the whole window.', scene: 'media-use', lessons: ['doc-place'] },
    ],
  },
  {
    id: '2026-12-22-holders',
    date: '2026-12-22',
    title: 'Cards that hold cards, drawn',
    items: [
      // D-531: every type that holds cards is drawn as a frame; cards dragged in and out; the frame resized.
      { title: 'Draw a frame', tab: 'draw', line: 'A package, a release or any type that holds cards is drawn as a frame round its cards, from the + or a right-click.', scene: 'kind-package', lessons: ['package-made'] },
      { title: 'In, out, and bigger', tab: 'in & out', line: 'Drag a card into a frame to put it in, out to take it out; pull its corners and edges for room.', scene: 'package', lessons: ['package-made'] },
    ],
  },
  {
    id: '2026-12-22-sites',
    date: '2026-12-22',
    title: 'Sites kept live',
    items: [
      // D-532: a site that works on the canvas can be kept live, in this browser.
      { title: 'Which sites work here', tab: 'live', line: 'A link’s card says `live` when its site works on the canvas, with `use it here` at its foot; one that doesn’t has `open` alone.', scene: 'media-use', lessons: ['doc-place'] },
      { title: 'Keep a site live', tab: 'keep live', line: 'A site that works on the canvas can stay live: `keep live` on its left edge, and it’s there whenever you look, in this browser.', scene: 'media-use', lessons: ['doc-place'] },
    ],
  },
  {
    id: '2026-12-21-uses',
    date: '2026-12-21',
    title: 'Say what a workspace is for',
    items: [
      // D-530: use cases bring bundles of card types; the + menu by bundle.
      { title: 'What you do here', tab: 'uses', line: 'Tick what a workspace is for: test an idea, build, learn from people, sell. Each brings its card types; a new one asks too.', scene: 'kind-types', lessons: ['card-types'] },
      { title: 'Types by bundle', tab: 'bundles', line: 'The + menu shows card types as small cards under their bundles’ names, in new signs.', scene: 'kind-types', lessons: [] },
    ],
  },
  {
    id: '2026-12-20-type-like',
    date: '2026-12-20',
    title: 'Your own types, at work',
    items: [
      // D-525: a made type tested, and like one of the six.
      { title: 'What it is like', tab: 'like', line: 'Make a type like a customer, a problem, a competitor or an idea: its cards link, count and compare as those do.', scene: 'card-type-like', lessons: ['card-types'] },
      { title: 'Test your own types', tab: 'test', line: 'Tick `can be tested` on a type: its cards get a status, and evidence for and against.', scene: 'card-type-plan', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-20-left-edge',
    date: '2026-12-20',
    title: 'Every tool on the left edge',
    items: [
      // D-524: a place's tools under the canvas's, the glyphs' words on a tag.
      { title: 'Talk, Tasks and Docs too', tab: 'tools', line: 'Open one beside the canvas: its tools stand on the left edge, under the canvas’s. Point at an icon to read its name.', lessons: ['docs', 'side-view'] },
    ],
  },
  {
    id: '2026-12-19-type-plan',
    date: '2026-12-19',
    title: 'Your own types, planned',
    items: [
      // D-523: the plan ability and the `who` role for a made type.
      { title: 'Rank cards of your own type', tab: 'plan', line: 'Tick `has a plan` on a type: its cards get a priority, an impact and an effort, and a new priorities deck takes them.', scene: 'card-type-plan', lessons: ['card-types'] },
      { title: 'Cards for more than customers', tab: 'for', line: 'Make a type like a customer: cards can be for a segment or a team, and a plane’s filter shows only theirs.', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-19-docs-folders',
    date: '2026-12-19',
    title: 'Folders you can drag',
    items: [
      // D-459's tree: dragged and renamed.
      { title: 'Drag into a folder', tab: 'folders', line: "As the whole window, drag a document or folder into another; on a phone, use its row's arrow. The tree's pencil renames a folder.", lessons: ['docs'] },
    ],
  },
  {
    id: '2026-12-19-type-packs',
    date: '2026-12-19',
    title: 'Ready card types',
    items: [
      // D-522, card-types.md phase 9: packs, a person's own library, types from another workspace.
      { title: 'Packs for your kind of work', tab: 'packs', line: 'Product, research or sales: pick one as you make a workspace, or `+ bring types in` from the card types window.', scene: 'card-type-bring', lessons: ['card-types', 'workspaces'] },
      { title: 'Your own, in every workspace', tab: 'your own', line: '`keep` a type you made, then bring it into any other workspace. You can also take types straight from one you are in.', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-19-site-days',
    date: '2026-12-19',
    title: 'How a site looked',
    items: [
      // D-526, media M5: a site's picture, kept over time.
      { title: 'A site’s picture, kept', tab: 'picture', line: '`take its picture` on a link keeps the page as it looks today. Take it again later: both days beside each other, and what changed.', scene: 'media-days', lessons: ['site-days'] },
    ],
  },
  {
    id: '2026-12-19-media-words',
    date: '2026-12-19',
    title: 'Closer to pictures and recordings',
    items: [
      // D-521, media M4: a conversation on one spot or moment.
      { title: 'Pins', tab: 'pins', line: 'Right-click a picture or a recording’s wave and `comment`: the conversation stays on that spot, or at that moment.', scene: 'media-pins', lessons: ['doc-place'] },
      // D-521: a piece showing a part of its thing.
      { title: 'Only a part of it', tab: 'part', line: '`crop` a picture or keep a `part` of a recording: this piece shows only that, the whole stays in Docs.', scene: 'media-part', lessons: ['doc-place'] },
      // D-521: a recording written out, its lines as evidence.
      { title: 'A recording, written out', tab: 'written', line: 'Open a recording and `write it out`: read it, find in it, and use its lines as evidence on a card.', scene: 'media-words', lessons: ['doc-place'] },
    ],
  },
  {
    id: '2026-12-19-types-everywhere',
    date: '2026-12-19',
    title: 'Your card types, everywhere',
    items: [
      // D-499, card-types.md phase 8: the deck, the table, the matrix and the filter read a made type.
      { title: 'A deck of your own type', tab: 'decks', line: 'In a deck’s `setup`, pick a choice of a type you made: its values are the columns, and a drop changes the card.', scene: 'card-type-lens', lessons: ['card-deck'] },
      { title: 'Tables, matrices, filters', tab: 'lenses', line: 'A table shows your types’ fields, a matrix scores their cards and lists, and a plane’s filter narrows by their choices.', scene: 'plane-filter', lessons: ['table', 'matrix', 'focus-plane'] },
    ],
  },
  {
    id: '2026-12-19-media',
    date: '2026-12-19',
    title: 'Video and recordings',
    items: [
      // D-519, media M3: a video by its link.
      { title: 'Video by its link', tab: 'video', line: 'Paste a YouTube, Vimeo or Loom address on the canvas: it stands as its picture, and `play` starts it right there.', scene: 'media-video', lessons: ['doc-place'] },
      // D-519, media M3: recordings.
      { title: 'Recordings', tab: 'recordings', line: 'Drop a sound file on the canvas, or record one from the `+` or in Docs: it plays on while you work.', scene: 'media-recording', lessons: ['doc-place', 'docs'] },
    ],
  },
  {
    id: '2026-12-19-describe-type',
    date: '2026-12-19',
    title: 'Card types in your own words',
    items: [
      // D-517, card-types.md phase 7: a type made by the agent from its description, shown first.
      { title: 'Describe a card type', tab: 'describe', line: 'In `card types…`, `+ new type`: say what you want to keep, and the agent shows you the type before it’s made.', scene: 'card-type-make', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-18-live-sites',
    date: '2026-12-18',
    title: 'Sites that work on the canvas',
    items: [
      // D-518, media M2: a link used where it is.
      { title: 'Use a site in place', tab: 'use', line: '`use it` on a link opens its site right there: Figma, Miro, Google files, and sites that allow it.', scene: 'media-use', lessons: ['doc-place'] },
    ],
  },
  {
    id: '2026-12-18-panels',
    date: '2026-12-18',
    title: 'Calmer panels',
    items: [
      // D-516 steps 2 and 3: the opened card in the middle and lit, its panel only what it holds.
      { title: 'What you open, in the middle', tab: 'cards', line: 'Open a card: it comes to the middle, what it’s tied to lit. Its panel shows what it holds; `Add` has the rest.', scene: 'card-panel', lessons: ['card-panel'] },
      // D-516 step 5: a place's page.
      { title: 'A place, pulled open', tab: 'places', line: 'Drag the edge of Talk, Tasks or Docs past the middle: it pushes the canvas off and takes the whole window. `esc` puts it back.', scene: 'side-view', lessons: ['side-view', 'docs', 'comment'] },
    ],
  },
  {
    id: '2026-12-18-media',
    date: '2026-12-18',
    title: 'Pictures and links on the canvas',
    items: [
      // D-515, media M1: a picture or an address pasted or dropped on the canvas, in gold.
      { title: 'Paste a picture or a link', tab: 'paste', line: 'Paste a picture, or a web address on its own, on the canvas: it goes where you look, for everyone here.', scene: 'media-place', lessons: ['doc-place'] },
    ],
  },
  {
    id: '2026-12-18-card-abilities',
    date: '2026-12-18',
    title: 'Card types that hold more',
    items: [
      // D-499 phase 4: a type of your own may hold cards (as a package) and keep a list inside its cards.
      { title: 'Cards that hold cards', tab: 'holds', line: 'Tick `holds cards` on a type of your own: its cards pick others as members, as a package does.', scene: 'card-type-abilities', lessons: ['card-types'] },
      { title: 'A list inside a card', tab: 'list', line: 'Tick `a list inside`: each card of the type keeps its own rows, like products or people, added in its panel.', scene: 'card-type-abilities', lessons: ['card-types'] },
      { title: 'How your types link', tab: 'links', line: '`how they link` in the card types window: drag a type of your own to another, and say whether every card needs that link.', scene: 'card-type-map', lessons: ['card-types'] },
    ],
  },
  {
    id: '2026-12-18-quiet-edges',
    date: '2026-12-18',
    title: 'Quieter pieces',
    items: [
      // D-513: a piece's edge graphite with a strip of its colour, its tools as a menu's squares, unlink on the line too.
      { title: 'Quieter edges', tab: 'edges', line: 'A piece’s left edge is graphite now, its colour a thin strip and its icon; its tools look the same in edit.', lessons: [] },
      { title: 'Resize from every side', tab: 'resize', line: 'In edit a piece resizes from every edge and corner, its left side too.', lessons: [] },
      { title: 'Unlink from the line', tab: 'unlink', line: 'Point at the line between a plane and a piece linked from further off: `unlink` waits in its middle.', lessons: ['piece-made'] },
    ],
  },
  {
    id: '2026-12-18-one-behaviour',
    date: '2026-12-18',
    title: 'Every button alike',
    items: [
      // D-508: a table's cell gets a matrix's bar; Escape one rule while typing.
      { title: 'A bar under a table’s cell', tab: 'cells', line: 'Click a cell of a table’s own column: a bar under it sets its step, types, clears or ticks it, as in a matrix.', lessons: ['table'] },
      { title: 'Escape keeps what’s new', tab: 'typing', line: 'Escape while typing keeps something new you typed, and puts back what was there if you were changing it. ⌘Z brings the typing back.', lessons: [] },
    ],
  },
  {
    id: '2026-12-17-ws-new-join',
    date: '2026-12-17',
    title: 'Start or join, plainly',
    items: [
      // D-506: `+ new` a tile named where it reads, `join` a window for the code, a .zip the last tile.
      { title: 'New, join, bring one in', tab: 'start', line: '`+ new` puts a tile first: name it there. `join` asks for a teammate’s code in a window. `Bring one in` is the last tile.', lessons: ['workspaces'] },
    ],
  },
  {
    id: '2026-12-17-card-types',
    date: '2026-12-17',
    title: 'Card types of your own',
    items: [
      // D-499 step 3.1: `card types…` makes a workspace's own types; their cards made from the `+` as the six's.
      { title: 'Your own card types', tab: 'types', line: '`card types…` at the foot of a plane’s `+` makes a type: a name, a colour, a sign, fields. Its cards come from the `+`.', scene: 'kind-types', lessons: ['card-types', 'own-card-made'] },
    ],
  },
  {
    id: '2026-12-17-retype',
    date: '2026-12-17',
    title: 'A card can change its type',
    items: [
      // D-499 step 3.5: a card given another type from its panel or right-click, asked first, one undo step.
      { title: 'Another type', tab: 'type', line: '`change type` in a card’s panel makes it another type. It says first what carries over; the rest goes into its notes.', scene: 'card-retype', lessons: ['card-panel'] },
    ],
  },
  {
    id: '2026-12-17-seam',
    date: '2026-12-17',
    title: 'Stuck pieces sit together',
    items: [
      // D-503: a stuck piece sits against its plane with a seam in the plane's colour; new icons; no corner L's on pieces.
      { title: 'A seam, not a gap', tab: 'seam', line: 'A piece stuck to a plane now sits right against it, joined by a seam in the plane’s colour. Point at it to unlink.', scene: 'stick', lessons: ['piece-made'] },
      { title: 'Clearer icons', tab: 'icons', line: 'Every kind of piece and every tool on its left edge has a new, plainer icon, all drawn alike.', lessons: [] },
      { title: 'One menu for a piece', tab: 'menu', line: 'A piece’s `⋯` and right-click hold the same tools as squares; `link to…` finds a plane by name. Tools say their names when pointed at.', lessons: ['canvases', 'piece-made'] },
    ],
  },
  {
    id: '2026-12-17-piece-edge',
    date: '2026-12-17',
    title: 'A piece wears its tools',
    items: [
      // D-500: a piece's name and tools on a coloured edge down its left side, `⋯` for the rest; edit adds nothing outside it.
      { title: 'Tools on a piece’s left edge', tab: 'edge', line: 'A piece’s name runs up its coloured left edge; point at it and its tools come out there. Small, its name flies as a flag.', scene: 'console-appear', lessons: ['welcome', 'piece-made'] },
      { title: 'Edit looks like done', tab: 'edit', line: 'In edit its left edge turns black and the name is typed there. Nothing is added round it: what you size is what you get.', scene: 'edit-done', lessons: ['piece-made'] },
    ],
  },
  {
    id: '2026-12-16-spine',
    date: '2026-12-16',
    title: 'A column on the left',
    items: [
      // D-496: the breadcrumb and the left edge's tools become one paper column, the spine.
      { title: 'Everything on the left, in one column', tab: 'left', line: 'Where you are on top, the canvas as a cover, what you can do in the middle, Talk, Tasks and Docs at the foot.', lessons: ['canvases'], go: { label: 'see the canvases', action: 'crumb-prompt' } },
    ],
  },
  {
    id: '2026-12-16-find-learn',
    date: '2026-12-16',
    title: 'Find more, learn quietly',
    items: [
      // D-495: the finder's window, Talk and notes found too; lessons as a chip at the top right; `?` a book.
      { title: 'A finder that finds more', tab: 'finder', line: 'Cards, tasks, documents, Talk and notes, grouped by where they live, with a big preview of each.', lessons: [], go: { label: 'open the finder', action: 'finder' } },
      { title: 'Lessons wait for you', tab: 'lessons', line: 'A lesson no longer opens over your work: it waits at the top right, and resting on something shows its own.', lessons: [] },
      { title: 'The guide is a book', tab: 'guide', line: 'Press ? for every note by area, what you haven’t seen yet, and every shortcut.', lessons: [], go: { label: 'open the guide', action: 'guide' } },
    ],
  },
  {
    id: '2026-12-15-talk-away',
    date: '2026-12-15',
    title: 'Talk on the workspaces page',
    items: [
      // REFACTOR-PLAN D3: what was written in Talk while you were away, and folders in what moved.
      { title: 'Talk while you were away', tab: 'workspaces', line: 'A workspace’s tile and While you were away now say who wrote in Talk since your last visit, and when it mentions you.', lessons: ['workspaces'] },
    ],
  },
  {
    id: '2026-12-15-settings',
    date: '2026-12-15',
    title: 'Settings, laid out anew',
    items: [
      // D-491: the pages down a paper column, a line under one when something waits there; every setting an aligned row.
      { title: 'What waits, at a glance', tab: 'settings', line: 'Settings’ pages run down its left side; a line under one says when something waits there, like someone asking to join.', lessons: ['settings'] },
    ],
  },
  {
    id: '2026-12-15-new-workspace',
    date: '2026-12-15',
    title: 'Naming a new workspace',
    items: [
      // D-481: a new workspace is named in the field and made from there; no window, no description asked for.
      { title: 'Name it where you type', tab: 'new', line: 'Type a name in the field and press create: the workspace opens at once. Say what you’re building later, in its settings.', lessons: ['workspaces-empty'] },
    ],
  },
  {
    id: '2026-12-14-workspaces',
    date: '2026-12-14',
    title: 'Your workspaces, anew',
    items: [
      // D-480: the workspaces page as coloured tiles beside what waits for you and what moved while you were away.
      { title: 'Your workspaces, anew', tab: 'workspaces', line: 'Each workspace has its own colour. On the right: what waits for you, your tasks by when they’re due, and what others did while away.', lessons: ['workspaces'] },
    ],
  },
  {
    id: '2026-12-14',
    date: '2026-12-14',
    title: 'Sign in by email',
    items: [
      // D-474, sign-in.md §7 step 4: the email link switched on live (VITE_SIGN_IN_WAYS=google,email).
      { title: 'Sign in by email', tab: 'email', line: 'Besides Google, you can sign in with a link sent to your email. The same address is the same account.', lessons: ['settings'] },
    ],
  },
  {
    id: '2026-12-11',
    date: '2026-12-11',
    title: 'How you sign in',
    items: [
      // D-474: Settings → account says how you sign in; signing in again (to delete it) goes that way. The other ways in
      // get their own line once they are switched on live (sign-in.md §7 step 4).
      { title: 'How you sign in', tab: 'account', line: 'Settings → account says how you sign in, and deleting your account asks you to sign in again that same way.', lessons: ['settings'] },
    ],
  },
  {
    id: '2026-12-03',
    date: '2026-12-03',
    title: 'A place, the whole window',
    items: [
      // D-457: Talk, Tasks and Docs take the whole window as the canvas does, spreading from their column.
      { title: 'A place, the whole window', tab: 'places', line: 'The arrows in Talk, Tasks or Docs give it the whole window, as the canvas has; `esc` puts it back beside the canvas.', scene: 'side-view', lessons: ['side-view', 'docs', 'comment'] },
      // D-459: what's inside each page: Docs an explorer, Talk round its conversation, a deck with its days under it.
      { title: 'Inside each page', tab: 'pages', line: 'As the whole window, Docs is a tree of folders under a path, and a deck in Tasks has its days under it.', scene: 'side-view', lessons: ['side-view', 'docs'] },
      // D-460: a document is written on Docs' page, where it's read.
      { title: 'Write on the page', tab: 'write', line: 'With Docs as the whole window, `edit` writes a document where you read it; `done` goes back to reading.', scene: 'side-view', lessons: ['docs'] },
    ],
  },
  {
    id: '2026-11-25',
    date: '2026-11-25',
    title: 'Talk, made anew',
    items: [
      // D-437: a PDF read dark; the agent's page in the address.
      { title: 'Dark pages, a page kept', tab: 'pdf', line: 'A PDF reads dark with `dark pages` over it. A reload or a link keeps the agent open, as the page too.', lessons: [] },
      // D-436: a card named in a message.
      { title: 'A card in a message', tab: 'cards', line: 'In Talk, `#` and a card’s name puts the card in your message; a press on it shows it on the canvas.', scene: 'threads-panel', lessons: ['comment'] },
      // D-435: Talk's list, rail and page.
      { title: 'Talk, made anew', tab: 'talk', line: "Each row says who wrote last and what. An open conversation keeps the others on a rail; as the page, what it's about stands beside.", scene: 'threads-panel', lessons: ['comment'] },
      // D-435: one column on the right, the canvas in the middle of what's left.
      { title: 'One column on the right', tab: 'right', line: 'A card and the agent share the right by tabs. The canvas stays in the middle of what the panels leave, and fit too.', lessons: [] },
    ],
  },
  {
    id: '2026-11-23',
    date: '2026-11-23',
    title: 'Images and PDFs',
    items: [
      // D-425: documents' files in Storage.
      { title: 'Images and PDFs in Docs', tab: 'files', line: 'Upload images and PDFs to Docs: an image shows at its own shape, a PDF page by page. They travel in an export too.', lessons: ['docs'] },
    ],
  },
  {
    id: '2026-11-19',
    date: '2026-11-19',
    title: 'Bigger or smaller',
    items: [
      // D-417: one interface size for everything, replacing the hud size.
      { title: 'One size for everything', tab: 'size', line: 'Settings → display → interface size makes the text, buttons, panels and menus bigger or smaller together, 75 to 150 %.', lessons: ['settings'] },
      // D-422: the decks side view folded into Tasks.
      { title: "A plane's deck in Tasks", tab: 'tasks', line: "A plane's `⇆ deck` opens its deck in Tasks, beside the canvas, linked to the plane. Follow someone and you see their Tasks too.", lessons: ['side-view'] },
      // D-423: a place in the address.
      { title: 'Links to a place', tab: 'links', line: "Talk, Tasks and Docs are in the page's address, with the conversation or document open: a reload keeps them, a link opens them.", lessons: [] },
      // The touch pass (2026-11-20): pinch, and a phone's Fit.
      { title: 'Two fingers', tab: 'touch', line: 'On a phone or tablet, two fingers zoom the canvas and a plane in focus. Fit takes in a whole canvas on a phone too.', lessons: [] },
    ],
  },
  {
    id: '2026-11-18',
    date: '2026-11-18',
    title: 'Threads, new first',
    items: [
      // D-416: channels in Talk.
      { title: 'Channels', tab: 'channels', line: 'Talk has channels now: conversations on nothing, for the whole team, on top of the list. `+ channel` starts one.', scene: 'threads-panel', lessons: ['comment'] },
      // D-415: folders in Docs.
      { title: 'Folders', tab: 'folders', line: 'Docs keeps documents in folders: make one, rename it, move a document into it. Deleting a folder moves what was in it up.', scene: 'side-view', lessons: ['docs'] },
      // D-412: the places beside the canvas.
      { title: 'Talk, Tasks, Docs', tab: 'places', line: 'Bottom left: Talk, Tasks and Docs open beside the canvas; `full` makes one the page. The canvas fills the window until something docks.', scene: 'side-view', lessons: ['comment', 'side-view', 'docs'] },
      // D-405: the threads' list and a conversation drawn anew.
      { title: 'New first', tab: 'threads', line: 'The threads list puts what’s new on top, resolved ones at its foot. A conversation shows its card, each message in its writer’s colour.', scene: 'threads-panel', lessons: ['comment'] },
    ],
  },
  {
    id: '2026-11-16',
    date: '2026-11-16',
    title: 'Rounder, with a line',
    items: [
      // D-387: a look, not a feature, so it arms no lesson.
      { title: 'Panels under the canvas', tab: 'look', line: 'Windows and menus are round now. A side panel opens under the canvas, which lifts and draws back for it.', lessons: [] },
      // D-393: the threads on the ground. D-398: the list by place, a conversation in bubbles. D-402: their button in the HUD's corner.
      { title: 'Threads beside the canvas', tab: 'threads', line: 'The threads button is bottom left, above your square. The list opens left, grouped by place; a conversation right, your messages on your side.', scene: 'threads-panel', lessons: ['comment'] },
      // D-404: a look, not a feature, so it arms no lesson.
      { title: 'Settings, tidied', tab: 'settings', line: 'In Settings every control sits at the right edge of its row, and the close stays put while the page scrolls.', lessons: [] },
      // D-390: the workspaces page.
      { title: 'What changed, everywhere', tab: 'workspaces', line: 'Every workspace that changed while you were away says who changed what. New tasks and people asking to join are written on its card.', lessons: ['workspaces'] },
    ],
  },
  {
    id: '2026-11-15',
    date: '2026-11-15',
    title: 'A calmer look',
    items: [
      // D-384: a look, not a feature, so it arms no lesson.
      { title: 'A light for what’s on', tab: 'look', line: 'Buttons lost their grey boxes. A small light before a word shows what’s on; an icon lights up itself.', lessons: [] },
    ],
  },
  {
    id: '2026-11-05',
    date: '2026-11-05',
    title: 'Resize from any side',
    items: [
      { title: 'Every side, every corner', tab: 'resize', line: 'Sections and sticky notes resize from every side and corner; paragraphs and the title from both ends.', scene: 'section', lessons: ['section-draw', 'sticky-made'] },
      { title: 'Panels as wide as you like', tab: 'panels', line: 'Drag a right panel’s left edge to set its width; this browser keeps it.', scene: 'card-panel', lessons: ['card-panel'] },
    ],
  },
  { id: 'launch', date: '2026-10-29', title: 'Onboarding', items: [] },
]

// The newest release's id: what a new person's `lastRelease` starts at.
export const NEWEST = RELEASES[0].id

// The list the coach reads: RELEASES, except in dev with `?release=sample` (Coach.tsx swaps in releases.sample.ts for
// the flows and shots; that branch is stripped from production, so the sample never ships).
let inUse: readonly Release[] = RELEASES
export const releases = (): readonly Release[] => inUse
export const newest = (): string => inUse[0]?.id ?? NEWEST
export const setReleases = (list: readonly Release[] | null) => void (inUse = list ?? RELEASES)
