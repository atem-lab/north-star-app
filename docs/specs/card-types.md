# Card types made by people (and by the agent)

> Since D-530 (docs/specs/bundles.md, 2026-12-21) a "pack" is a **bundle** on the screen, brought by what a workspace is
> for (its use cases), and the Founder six are one of them, shown only while it tests an idea or has their cards. Where
> this spec says a pack is picked or always there, bundles.md holds.

Status: **plan agreed 2026-12-17 (D-499); phases 1, 2 and 3 built and live (every workspace's cards moved into `cards`
and a competitor's features into `items`, live 2026-12-17; Settings' card types list committed, not pushed); a review's
fixes 2026-12-18 (below, after §9's phase 3); phases 4–9 built and pushed 2026-12-19; phase 10 (a plan, and cards for it, D-523) built and pushed that day. Phase 0's preview at `.demo/card-types/`.** Written from a read of how cards work today (model/cards.ts,
model/cardInside.ts, CardPanel.tsx, PlaneCard.tsx, firestore.rules, the agent's prompt and skills). The questions in §10
were answered by the user (D-499).

## 1. The idea in one paragraph

Today North Star has six card types (customer, problem, competitor, idea, feature, package). Each one is written in
code: its fields, its face, its panel, its rules, what the agent knows about it. They fit one use: founders. To grow
past founders, **people should make their own card types**: say what fields a card has, what its face shows, what its
panel shows, whether it holds a list inside it (as a competitor holds its features) and whether it holds other cards
(as a package does). The agent should understand any type from what it is told about it, and should be able to make a
new type itself when the cards there don't fit the work. The six we have become the first **pack** of types, written
in the same format as anyone's, so there is one path in the app, not "built-in" and "custom" side by side.

We start small: **cards on planes only.** Pieces, tasks, text and the rest are not part of this plan.

## 2. Words

| Word | Means |
|---|---|
| **card type** (on screen) / `CardType` (code) | The definition: name, colour, icon, meaning, fields, what it can do, its face, its panel. Changing it changes every card of that type. |
| **template** | A starting point when you make a type ("Simple card", "Card with a list", "Card that holds cards", "Copy of Competitor"). Used once, then the type is its own. |
| **field** | One value a card of that type keeps (a number, a choice, a date…). |
| **ability** | A ready-made behaviour the app already knows how to do, turned on for a type (a status with evidence, parts, a list inside, holding cards). |
| **block** | One part of the face or the panel (a field's row, the list, the members). |
| **relation** | A link kind expected between two types ("an idea *solves* a problem"). |
| **role** | A short known word that says what a type is *for* (`who`, `pain`, `rival`, `bet`, `build`, `group`), so app features and agent skills can work on any type that has it. |
| **pack** | A set of types that belong together (the Founder pack: today's six). |

Why "type" and not "template" on screen: a template is copied once and then forgotten; our types stay live (rename a
field and every card shows the new name). "Template" stays for the starting points.

## 3. What every card has, what is on by default, what is free

This is the core decision. The rule behind it: **a card must always behave like a North Star card** (selected,
moved, linked, talked about, on several planes, undone), so those parts are never optional. What a card *means* and
*holds* is free.

### 3.1 Always there (never turned off)
- **A title.** The type may rename its label ("Name", "Question", "Headline"), not remove it. Everything that lists a
  card (finder, links, matrix heads, table, Talk, the agent) needs one line to call it.
- **Its type's badge, colour and icon** on the face.
- **A place on a plane** (x, y, one card on many planes, D-281), selection, Marks, moving, copy, duplicate, delete,
  undo, right-click.
- **Links** to any other card (at least `relates`), comments and Talk, tasks given for it, the `PLANES` section.
- **Notes** (a long text in the panel; the type can rename its label).
- **Who made it, when, last changed.**

### 3.2 On by default, can be turned off
- **Tags** (`#chips`; off for a type where they mean nothing).
- **Parts** (`part of` a card of the same type, folded as a tree, D-226).

### 3.3 Off by default, can be turned on (abilities)
These are today's special behaviours, made general:

| Ability | Today on | What it gives |
|---|---|---|
| **Status with evidence** | customer, problem, idea | hypothesis → testing → validated / invalidated, evidence for and against, the `!` when they disagree, the confidence rule (cardFacts.ts). |
| **List inside** | competitor (its features), feature (its criteria) | small rows that live only inside this card, each with its own few fields (name + up to 6), grouped by one of them (a competitor's features by category), shown on the face as it grows and in the panel. Optionally *matched* to cards of another type (a competitor's feature ≈ our feature). Optionally *scored* in a matrix (criteria, D-249). |
| **Holds cards** | package | drawn as a frame round its cards (D-531, holders.md), cards dragged in and out, the frame resized; folds them into rows or opens round them on the plane, moves them together, nests, a rating from what it holds. |
| **Plan fields** | feature, package | priority, impact, effort: what decks and the priorities template read. Kept as an ability (not plain fields) because the priorities order and the deck's columns are written for them. |
| **Parts** (D-536) | customer, problem, idea, feature; any own type | `part of` links to cards of its own type, folded inside as a tree (D-226); a card's progress from them. |
| **A stage** (D-536, card-abilities.md) | a tested type's status, a feature's status; any own type's choice field | each value means not started, under way, done or stopped; the card keeps when it moved (`stageAt`) and says `proposal · 12d`; counts and progress read meanings. |
| **Counts** (D-536) | any own type | up to three numbers worked out from cards linked to it (by a kind, of a type), held, its parts or its list's rows: how many, a sum of a number or money field, done of all, optionally only open ones; never stored; a number pressed lists the cards behind it. |

A type can have **any mix** of these. "A card with fields listed on it *and* cards inside it" is just *fields on the
face + holds cards*. This answers the user's question "some fixed kinds of card, or free?": **free, built from
blocks; the templates are the fixed kinds people start from.**

### 3.4 Fully the type's own
- **Name** (one and many: "Business case", "Business cases"), **colour** (from a set of tones made to read in both
  themes, never a free colour), **icon** (from a drawn set, as the HUD's).
- **Meaning**: one or two sentences, what it is and when to make one. Shown in the `+` menu's kind guide and the
  onboarding, and the main thing the agent reads (§7).
- **Fields** (§4.1), **the face** (§4.2), **the panel's order** (§4.3), **relations** (§4.4), **a role** (optional).

## 4. What a type is made of

### 4.1 Fields

Field kinds, first set:

| Kind | Stores | Notes |
|---|---|---|
| short text | text ≤ 200 | |
| long text | text ≤ 20000 | the panel only, or the face cut to N lines |
| number | number + a unit word | € / months / users |
| choice | one of a list | each option may have a tone (a lamp on the face) |
| choices | some of a list, ≤ 20 | built for made types (D-538 step 1.1): ticked among its values when it has some, else typed freely as tags (≤ 60 each), the words other cards hold offered; on the face one after another; a plane's filter has a column for it, a card staying when any of its values is picked; never in a list's rows; never turns. Regions are this, with their known names (D-145), and keep their own REGION column until D-538's phase 4 |
| scale | a step 1..N with named steps | as the matrix's scale |
| date | a day (`YYYY-MM-DD`) | built (D-536): said `in 5d`, `3w ago`, then its day |
| money | a number in the workspace's currency | built (D-536): `€1,200`, `€18K`; the currency in Settings → general |
| link | a URL | built for made types (D-538 step 1.1): only http or https, `acme.com` kept as `https://acme.com/`; the face says the site's name, the panel `open` in a new tab; turns into text |
| check | yes / no | |
| person | a member | as a task's "given to" |

A made type's face (D-538 step 1.5): each field `head` (by the badge), `face` (a row), `foot` or `panel`, in a look (`row`, `word`, `chip`, `lamp`, `text`, `bar`; which fit each kind and place in model/faceLooks.ts), and its cards may be wide (12 grid steps); the looks and `wide` in the type's `face` map.

A made type's list may be compared with another type (D-538 step 1.4): `compares` on the list, each row's match `ours` on its `items` doc; the card matched lists the rows matched to it.

A made type may be judged on must-haves (D-538 step 1.3): `judged` on the type, its cards' `criteria` as a feature's (at most 8), unfolded by a matrix into rows its cell reads from.

A made type's fields may stand under groups in its card's panel (D-538 step 1.2): `groups` on the type, a field's key → its head; a section for each group in the order each first comes, those in none under `details`.

Each field has a **stable id** (`f_k3x9`), a label, a hint, and is optional. The stored value is keyed by the id, never
the label, so renaming never loses data.

**A reference to another card is never a field.** It is always a link (an edge), with a relation (§4.4). So the graph
the canvas draws, the filters, Talk and the agent read stays one thing.

Not in the first set (later, if asked): formulas ("payback = cost ÷ gain per month"), files, rich text in a field,
required fields.

### 4.2 The face

The face keeps one fixed anatomy (D-358's `CardFace`, so every card on a plane still reads as one family); the type
fills its slots:

```
┌───────────────────────────────┐
│ [BADGE]  status lamp · 1 value │  head: the badge, then at most one choice field as a lamp or word, one small value
│ Title, up to 3 lines           │  title: always
│ label   value                  │  body: blocks, in the type's order:
│ label   value                  │    - field rows (label + value), up to 2 (OWN_FACE_ROWS_MAX)
│ ▸ list inside (by group)       │    - the list inside (as the competitor's today)
│ ▸ parts / members              │    - parts tree or members (folded)
│ #tag #tag      € 40k  ☐ 2/5    │  foot: tags, up to 3 fields as small facts, tasks' count
└───────────────────────────────┘
```

- **Width**: 8 grid steps (today's) or wide, 12 steps. **Height** grows with the body, snapped to the grid (as a
  folded feature or an open competitor grows today).
- Each field shown on the face picks one **look** that fits its kind: `word`, `chip`, `lamp`, `row` (label + value),
  `text` (cut to 2 lines), `bar` (a scale or a number against a max).
- Far out and zoomed out nothing changes: the title pill, then bars (D-152).
- **Not offered:** free placing by pixels, fonts, sizes, own colours per field. That is how the canvas stays one
  language with 30 people's types on it.

### 4.3 The panel

Made from the type in this order, the person can drag the type's own sections:
what it is (the fields not on the face, then the face's) → the abilities' sections (status and evidence, the list
inside, members, plan) → its relations' link sections (§4.4) → other links → planes → tasks → tags → notes → talk.
This is today's panel (CardPanel.tsx's `if (card.type === …)` chain) written once from data.

### 4.4 Relations and the flow

A relation says what links are *expected* between two types:

```
{ from: 'idea', link: 'solves', to: 'problem', here: 'solves', there: 'solved by', expected: true }
```

It gives, in one place, what is hard-coded in five today:
- the link kind a drawn link gets (`defaultKind` in model/edges.ts);
- the link sections of both panels ("solves" on the idea, "solved by" on the problem), with their `+ problem`;
- the cards suggested first in a picker;
- the agent's checks: `expected` and none there → "a business case for no idea" (today's skills `unlinked` list);
- **the flow**: the order of types in a workspace (today "customer → problem → competitor → idea → feature", D-045),
  read from the relations alone, never set by hand (D-517). Lists, the `+` menu, the finder and the agent read it.

Link kinds themselves stay the eight we have in this plan (a new link kind is a later step: its colour and group are a
design job, D-394's `LINK_KINDS`).

### 4.5 Roles

Some app features are written for one meaning, not one type: the FOR filter (customers), the confidence rule, the
priorities template (features + packages), the agent's skills (Mom Test on customers and problems, lean canvas from
problems and segments). They stay working on renamed and new types through a **role**: `who`, `pain`, `rival`, `bet`,
`build`, `group`, or none. A person makes a *Segment* type with the role `who`: the FOR filter works on it as on customers. A type with
no role is simply left out of those features. The agent reads roles too (§7).

## 5. Data

### 5.1 Where types live
- `workspaces/{wid}/cardTypes/{typeId}`: one doc per type (name, plural, tone, icon, meaning, role, fields, abilities,
  face, panel order, relations, the pack it came from, version). Read with the workspace's first tier (cards can't be
  drawn without it), one listener, a few small docs.
- The six are the Founder pack, in code (`src/model/packs/founder.ts`), in the same format, **fixed**: not editable,
  not deletable, never copied into a workspace (D-499). One registry gives the app the pack's types and the
  workspace's own, so every part reads a type one way. Other packs, and changing the six, come later.
- Per workspace first. A person's own library and sharing a type between workspaces come in phase 9.

### 5.2 Where cards live (the big change)
Today: six collections (`customers`, `problems`, …), each with its own fields and its own rule. With types made by
people that can't hold: rules can't know a field someone made a minute ago.

**Proposal: one `cards` collection.**
```
cards/{id}: { type, pieceId, title, x, y, tags?, folded?, body?, values: { f_k3x9: 40000, … },
              validation?, memberIds?, createdAt, updatedAt }
```
- What every card has stays top-level, checked by the rule as today. A type's own fields go in `values`.
- The rule checks `values` loosely (a map, at most N keys, total size); Firestore rules can't loop over a map. The
  client cleans `values` against the type on every write (clean.ts) and reads them through the type (a value whose
  field is gone or whose kind changed is not shown). Who may write is still the rule's job, unchanged. This loosens
  D-335's "each kind takes its own fields" for `values` only: a decision to write down (§10).
- The list inside becomes one `items` collection (`items/{id}: { cardId, values, createdAt }`), today's
  `competitorFeatures`; `comparisons` become matches between an item and a card.
- Ids stay the same in the move, so links, places, threads, tasks and evidence keep pointing at the right card;
  `edges.fromType/toType` become type ids.
- **Live data moves once** (a script run by hand per workspace, its own undo-less step, tried on a copy first), then
  the six collections and their rules are deleted (no backwards compatibility, D-335). Export stays v2 (step 2.6): the
  file keeps the six in their own collections whichever way a workspace keeps them, and own types travel in
  `cardTypes` and `cards`.

### 5.3 Changing a type that has cards
- Rename anything: free, live.
- Add a field: free.
- Delete a field: asks ("34 cards have a value"), removes them as one undo step (batched, D-369).
- Change a field's kind: only safe turns, as built (ownTypes.ts' `SAFE_TURNS`: short ↔ long text, number → short or
  long text, choice → short or long text; long → short cuts what cards hold in the same step); else make a new field.
- Delete a type: the window and the agent offer it only with no cards, or after moving its cards to another type. The
  rules can't count cards, so a card whose type is gone meanwhile reads as `unknown type`: drawn as a plain card, never
  thrown on, and it can be given another type or deleted.
- **Change a card's type** (new; today impossible): fields matched by label and kind, the rest kept in notes; asks.

### 5.4 Limits (into model/limits.ts, the same in the rules)
30 types a workspace (OWN_TYPES_MAX), 24 fields a type (OWN_TYPE_FIELDS_MAX), 40 values a choice
(OWN_TYPE_OPTIONS_MAX), each at most 40 letters (OWN_TYPE_OPTION_MAX), 2 face rows (OWN_FACE_ROWS_MAX), an id at most
`ct-` and 40 (OWN_TYPE_ID_MAX); 200 rows in a card's list later, with phase 4.

## 6. Making a type (the screen)

_Since D-538 phase 2 step 5 (2026-12-29) the card types window is gone: a type is read and changed in Bundles' type
pane (the same body, TypeBody.tsx), made from `Made here`'s `+ new type`, linked on Bundles' map (`edit links`, the
same map, TypeMap.tsx); Settings' card types page is a way there; `keep` and bringing in from another workspace left the
screen (founder-bundle.md §2). What follows is how it was built._

A window (the kit's `Window`, a part fetched when opened, D-451), from three doors: the `+` menu's last row
`new card type…`, a card's right-click `edit its type…`, Settings → workspace → card types (the list).

- **Left:** the workspace's types in the flow's order (read from the links, D-517), `+ new type`.
- **Middle:** the type, top to bottom: name and plural, colour, icon, meaning; fields (add, drag, each a row with its
  kind and where it shows: face / panel); abilities as switches; relations ("Business case *for* Idea"); role.
- **Right:** a live sample: the real `PlaneCard` with made-up values (far, near, open) and its panel under it. What you
  change you see at once.
- Start: `from a template` (Simple, With a list, Holds cards, Copy of …) or `describe it` (the agent writes the first
  draft, phase 7).
- The look follows the current rules: no mono, no terminal marks, the paper head, square, Inter and Mona Sans.

A preview page in `.demo/card-types/` with two or three directions for this window and for custom faces comes before
it is built (§9, phase 0).

## 7. The agent

### 7.1 Understanding types (phase 6)
- The system prompt's hard-coded lines about the five types (src/agent/prompt.ts, lines 34–35, 75, 86) are generated
  from the workspace's types: for each, its name, meaning, role, fields (kind and options), abilities, relations, in a
  short form. Past a token budget, only names and meanings, with a `get_card_types` tool for the rest.
- `create_card` / `update_card` take `type` and `values` by field label; ops/validate.ts checks them against the type
  and says what's wrong in words the model can fix.
- Skills say **roles**, not type names ("a `pain` card with no `who`"); the `unlinked` check reads `expected`
  relations, so it works on a "business case with no idea" without new code.
- Example the evals hold: a workspace with a *Business case* type (meaning: "why a bet is worth the money: cost, gain,
  payback; made for an idea before building it"; fields cost €, gain per year €, payback months, risk low/medium/high,
  decision go/later/no; relation *for* an idea, expected). Asked "which ideas are ready to build?", the agent reads the
  business cases and their decisions. Asked "make a business case for the delivery idea", it fills the fields from
  the workspace and leaves unknown ones empty with a note.

### 7.2 Making types (phase 7)
- Ops: `create_card_type`, `update_card_type`. They go through the preview like every change (D-312, D-333): the
  preview shows the type as the sample card and its fields, and the cards it would make with it; accepting is one undo
  step.
- When: the agent first checks if an existing type's meaning fits (also near names: "Supplier" vs "Vendor"). Only when
  none fits does it propose a new type, and says why in one line ("Your bike-marketplace idea needs suppliers with a
  stock and a price; no type here holds that."). It never changes a type that has cards without showing how many.
- Evals: makes a type only when needed, never a duplicate; its types are small (few fields, the right kinds, a
  meaning); then uses them.
- The agent on the server (D-434) is paused by the user; the agent's phases here run on the browser loop as today, and
  move with it when it is switched on.

## 8. What other parts of the app do with any type

| Part | Phase | With any type |
|---|---|---|
| Plane, cards, links, packages | 3–4 | everything (this plan's heart) |
| `+` menu, kind guide, finder | 3 | types in the flow's order; the finder searches values too |
| Table | 8 | any field as a column (read-only, as card fields today) |
| Matrix | 8 | "every card of a type" as an axis; a list inside unfolded as rows (criteria today) |
| Deck of cards | 8 | columns and rows by any choice field |
| Filters (FOR, REGION, TAG) | 8 | by any choice / choices field; FOR by the `who` role |
| Priorities | 8 | types with the plan ability |
| Export / import | 2 | types travel with the cards (v2, step 2.6) |
| Onboarding | 3, 7 | a lesson for the type window and for the agent making a type |

Built in phase 8, but for priorities and FOR by a made type, which came after phase 9 (D-523, phase 10 below).

## 9. Phases

Each phase ends usable, checked (gallery, flows, situations, check:bundle, measure:loads where it loads), committed,
and seen by the user before the next starts. 1 and 2 change nothing on screen.

**Phase 0: decide and see (no app code).** _(§10 answered 2026-12-17, D-499; the preview built at `.demo/card-types/`, port 5471: faces on a plane, the type window in three directions (A workshop, B on the card, C in sentences), colours and icons; picked 2026-12-17: the faces as drawn, window A "Workshop", the six new colours only, the badge a word with no icon; a type's icon only in the `+` menu, each type there a small card in its shape and colour with its icon on it, D-499.)_ The user answers §10. A preview page (`.demo/card-types/`) with: the type
window in two or three directions, custom faces (a simple card, a card with field rows, a list inside, holding cards,
both), the tones and icons for new types. The user picks. A decision (D-xxx) written.

**Phase 1: the six as data (one path, no look change).** `CardType` and the Founder pack in code, the same format §4
describes. Every place that asks `card.type === 'competitor'` (about 70 files today: views 16, ops 14, model 14,
agent 17, data 6, onboarding 4, io 1) asks the type's definition instead: its abilities, face, panel order, relations, role.
Done when a type's name is written only in the pack, and the gallery's before/after is the same picture.

An ability's own code stays (a competitor's features still live in `competitorFeatures`, a package's members in
`memberIds`, until phases 2 and 4); what changes is the question that picks it: `def.abilities.list`, not
`type === 'competitor'`. Roles for the six: customer `who`, problem `pain`, competitor `rival`, idea `bet`, feature
`build`, package `group`. Each step is its own commit, checked (tsc, unit, gallery, check:gallery:live, flows,
situations, scenes, the agent's stub evals) and the same on screen:

| Step | What | Where (today's branches) |
|---|---|---|
| 1.1 | **Done 2026-12-17.** **The format and the pack.** `src/model/cardTypes.ts`: the `CardTypeDef` type (id, name, plural, tone, icon, letter, meaning, role, the collection and title/notes fields until phase 2, fields, abilities, face slots, panel order, relations, placeholder, notes hint) and `typeDef(id)`, `typesInOrder()`; `src/model/packs/founder.ts` holds the six, each with its icon for the `+` menu. A unit test holds the pack to today's constants. New files only. | none changed |
| 1.2 | **Done 2026-12-17.** **Names, order, colours, words from the pack**, and check:kit's new `typeName` rule (a quoted type name outside the pack refused, today's in its baseline, only shrinking). | `CARD_TYPES`, `ALL_TYPES`, `CARD_COLLECTION`, `titleField`, `CARD_TONE`, `CARD_PLACEHOLDER`, CardPanel's `NOTES_HINT`/`TONE`/`PICK_*`, SideNav's and planeMenu's `CARD_LETTER`, BringCards' `ORDER`/`MANY`, summary.ts, graph.ts, glossary.ts, table/rows.ts, the filter docks |
| 1.3 | **Done 2026-12-17.** **Relations.** The pack's relations give the drawn link's kind, the suggested cards in pickers, and the agent's `unlinked` checks. | model/edges.ts `defaultKind`, CardPanel's pickers, agent/skills/checks.ts |
| 1.4 | **Done 2026-12-17.** **The panel from the type.** CardPanel's `if (card.type === …)` chain becomes one list of sections read from the type (abilities, relations, the always-there ones), same order as today. A feature's plan and a package's rating are one section of the type's own choice fields; the panel's text was compared before and after on all 16 gallery states, the same. | CardPanel.tsx, CardPanelKinds.tsx |
| 1.5 | **Done 2026-12-17.** **Abilities on the plane.** Parts, the list inside, holding cards, status with evidence, plan fields: each asked of the type. | cardInside.ts, PlaneCard.tsx, PlaneCards.tsx, cardFacts.ts, kanbanCards.ts, model/table.ts, model/matrix.ts, planeFilter.ts, WorkspacePicture.tsx, BringCards, CardSheet |
| 1.6 | **Done 2026-12-17.** **Ops and the agent.** Argument checks and the tools' type lists from the pack; the prompt's lines about the types written from the pack, word for word as before (each type's meaning added to the prompt waits for a paid eval run); skills by role. | ops/validate, cards, registry, matrix, table, features, merge, arrange, util, text, docs, diff; agent/read/*, tools.ts, prompt.ts, skills, devStub*, changeset, preview |
| 1.7 | **Done 2026-12-17.** **Data, files, lessons.** Collections read through the pack until phase 2 makes them one: the cards from every type's collection in the pack's order; the cleaner for import and paste walks the type's fields by kind (each limit kept, its output the same for all six, checked); import keeps members, a competitor's features, comparisons and evidence by ability; the read and export lists still name the six collections, held to the pack by a test. The lessons keep their own words for the six (a made type's lesson is phase 3's); the kind guide's rows and the made-card lesson ask the type. | fromDocs.ts, workspaceData.ts, importWorkspace.ts, io/bundle.ts, flowSeed.ts, hooks.ts, evidence.ts; onboarding/lessons.ts, events.ts, Demo.tsx |
| 1.8 | **Done 2026-12-17: all 798 gallery states the same text and picture before and after (a second run settled 27 timing differences: carets, the orb, loading parts).** **Closed.** check:kit's `typeName` baseline at 0, the gallery's screens compared before and after (each from its own worktree), docs/specs/cards.md and ARCHITECTURE.md say where a type is read. | |

**Phase 2: one `cards` collection.** The new shape (§5.2), rules and `test:rules`, `cardTypes/` (empty until phase 3), `items/` for the lists inside, the move script (tried on the emulators, then on a copy of a live
workspace, then live; deploys asked first, D-322), export still v2 (step 2.6), the agent's read layer, glance and
measure:loads checked. Still no look change.

**Phase 2's steps (planned 2026-12-17, while the user was away; nothing live is moved, nothing deployed, without
the user):** the Catalyst session built a first slice for a demo (D-502): `cardTypes/` docs, the one `cards`
collection with `values` for a workspace's own types only, `findType` reading the pack then the workspace's types
(src/model/ownTypes.ts), the rule `validOwnCard`, ops to make a type and its cards. Phase 2 grows that slice to hold
the six, in the same shape:

| Step | What | Where |
|---|---|---|
| 2.0 | **Done by D-502 (Catalyst).** The slice above. | ownTypes.ts, cardTypes.ts, cards.ts, fromDocs.ts, firestore.rules |
| 2.1 | **Done 2026-12-17.** **The move, as a pure function.** One of the six's docs ↔ a `cards` doc, the same id: the title from its `titleKey`, the notes from its `notesKey` into `body`, the type's own fields into `values` by key, what every card has top-level (`pieceId`, `x`, `y`, `tags`, `folded`, `validation`, `memberIds`, the dates); and back. A round trip on every fixture card is the same doc. No Firebase. | new src/model/cardMove.ts, tests/unit/cardMove.test.ts |
| 2.2 | **Done 2026-12-17 (not deployed).** **`cards` holds the six once moved.** A workspace's doc with `cardsIn: 'cards'` (set by the move) takes the six in `cards` only: each one's `values` checked as its own collection's rule checked them (its keys, its options, a competitor's regions a list ≤ 20), a package's `memberIds`, a feature's `criteria`; its old collections refuse writes. An unmoved workspace as before. `cleanOwnCard` cleans one of the six through the move and the old cleaner. | firestore.rules (test:rules 840/0), clean.ts |
| 2.3 | **Done 2026-12-17.** **Read the six from `cards`.** `cardsFrom` reads a `cards` doc of one of the six as it was in its own collection (through the move), so a workspace reads the same whichever way it keeps them, no flag needed to read; the app, the ops and the agent all build cards there, the glance reads no card collection. A whole fixture workspace moved reads the same cards. | fromDocs.ts |
| 2.4 | **Done 2026-12-17.** **Write the six to `cards`.** In a moved workspace (`cardsIn: 'cards'` on its doc, typed in data/model.ts) the ops' one door (`apply`, ops/firestore.ts) writes a card's set, merged set, update or delete to `cards/{id}` with its fields renamed by the move (`toCardsFields`: the title and notes, `values.<key>`); the ops and their plans keep the six's names. A drag's and a discarded new card's ref (data/cards.ts) the same; undo and redo restore the docs they touched. The lessons read a `cards` doc of the six as its own collection held it. An export file keeps the six in their own collections whichever way the workspace keeps them, and a file holding them in `cards` imports the same (io/bundle.ts `sixInOwnCollections`). A fake-Firestore test applies real plans in a moved workspace: the same cards as projected, undo and redo, nothing in the old collections. | data/model.ts, ops/firestore.ts, data/cards.ts, onboarding/events.ts, io/bundle.ts |
| 2.5 | **Pushed and live 2026-12-17, its rules deployed; the rows of every moved workspace moved live by the user that day. Built 2026-12-17 (the user: "2.5 ile devam et"): a moved workspace reads and writes a competitor's features as `items`, stops listening to the six old collections (measure:loads: a workspace's listeners 30 → 24, 49 → 43), and every new or imported workspace is born moved (`cardsIn` set at creation, never changed by a client after); the change log takes `cards`, `items` and `cardTypes` (moved workspaces' card edits had been left out of it since the live move). The script moves the rows of workspaces already moved.** **Lists as `items`.** A competitor's features become `items/{id}: { cardId, list: 'features', values: { name, description, category, availability, url }, createdAt, updatedAt }`, the same ids, so comparisons (`competitorFeatureId`) keep pointing right; comparisons stay as they are (already a match between a feature and a competitor's item). A feature's criteria stay on the card (at most 8, their ids only unique within it, and cells point at `card~criterion`): a scored list kept on its card, not an item. Done as 2.2–2.4 were: the move's own pair of functions (item ↔ competitor feature), the rules taking `items` only in a moved workspace (its values checked as `validCompetitorFeature` checks them), read through the move into `ws.competitorFeatures`, written at the ops' door. **Loads:** a moved workspace reads `items` *instead of* `competitorFeatures` (the same paged read and its count, `useRanged`/`useCuts`, by name), so the listeners stay as many; and it could stop listening to the six old card collections (six fewer). measure:loads before and after, on the seeded workspaces. The move script then moves `competitorFeatures` too. | model/cardMove.ts, firestore.rules, data/workspaceData.ts, model/fromDocs.ts, ops/firestore.ts, scripts/move-cards.mjs |
| 2.6 | **Settled (2026-12-17): the file stays v2; 2.5's `items` go back to `competitorFeatures` in it the same way (`sixInOwnCollections`).** Mostly settled by 2.4 and D-502. The file keeps the six in their own collections whichever way a workspace keeps them (`sixInOwnCollections`, both ways), and a workspace's own types travel in `cardTypes` and `cards` (D-502), so v2 still holds everything. A v3 only if 2.5 changes what the file holds; then a v2 file is read through the move. | io/bundle.ts |
| 2.7 | **Script built and tried on the emulators 2026-12-17 (`npm run test:move`); run live by the user 2026-12-17 (`--all`: every workspace's cards into `cards`). The six collections' code, rules and `cardsIn` deleted, and the script with it, by step 2.8 (2026-12-18; in git history before then).** **The move, run by hand.** A node script per workspace (admin SDK): the emulators first, then a copy of a live workspace, then live, one workspace at a time; the user there, each run asked for (D-322). Then the six collections' code, rules and `cardsIn` deleted (D-335). measure:loads and check:bundle before and after. | new scripts/move-cards.mjs |

**Phase 3: simple types of your own.** The type window (name, colour, icon, meaning, fields, face, panel order), cards
of new types on planes made from `+`, edited in the panel, shown on the face. Changing and deleting fields and types
(§5.3), changing a card's type. Lessons and what's-new.

**Phase 3's steps (planned 2026-12-17, while the user was away; all built and pushed 2026-12-17, Settings' list
committed, not pushed):** D-502 already built part of it for
the demo: own types made by the agent (`create_card_type`), their cards in `cards`, the panel showing and editing their
`values`, the face showing the first two fields that hold a value, the badge saying the type's name. Phase 3 gives
people the same by hand, in the window picked in phase 0 (A, "Workshop"):

| Step | What | Where |
|---|---|---|
| 3.0 | **Done by D-502.** The above. | ownTypes.ts, ops/cardTypes.ts, CardPanel, PlaneCard |
| 3.1 | **Built (2026-12-17): the `+` and a plane's right-click make a card of any type, each a small card in its colour with its sign (TypeMark, TypeIcon's set of 22); `card types…` opens the window (a part), a card's right-click `edit its type…`; a type's sign picked in the window (rules: `icon`); the kind guide's own row for a made type. Settings' door (2026-12-17, the user: "settings sayfasını yap"): Settings → workspace → `card types`, the Founder pack and `made here` as rows (the small card, the name, its cards) with `open` (`edit` an own one, for an editor) showing it in the window over Settings, Escape back; `+ new type` for an editor (`NEW_TYPE`).** **The `+` menu makes any type's card.** Its card rows from the registry (the six, then the workspace's types), each a small card in its shape and colour with its icon on it (D-499's pick); a new type's card made and named as the six's are. Its lesson's words for a made type. | SideNav's AddToCanvas, planeMenu, KindGuide |
| 3.2 | **Built (39b47e77), seen by the user, opened from the app by 3.1's doors.** **The window, to look at.** A part fetched when opened (`cardTypeWindow`), the kit's `Window` with the paper head down the side (`head="side"`): the types on the paper (the six locked, then the workspace's, `+ new type`), the type in the middle, a live card on the right (the real `PlaneCard` far, near and open, and its panel under it, on made-up values). Doors: the `+` menu's last row `new card type…`, a card's right-click `edit its type…`, Settings → workspace → card types. Seen by the user before 3.3. | new views/workspace/cardTypes/, its gallery |
| 3.3 | **Built (2026-12-17), in the window and the op; its door and the icon with 3.1.** **Making and changing a type.** Name and plural, colour (the six own), icon (from a short set), meaning; fields added, renamed, reordered, each with its kind and where it shows (face, panel); one undo step a change, the card on the right changing at once. `update_card_type` beside `create_card_type`, the rule's update. | ops/cardTypes.ts, firestore.rules (test:rules) |
| 3.4 | **Built (2026-12-17); moving a type's cards before deleting it waits for 3.5.** **Taking things away (§5.3).** A field deleted asks ("34 cards have a value") and removes the values as one step (batched, D-369); a field's kind changed only by the safe turns; a type deleted only with no cards, or after moving them to another type. | ops/cardTypes.ts |
| 3.5 | **Built (2026-12-17): `change_card_type`, RetypeWindow from the panel and the right-click.** **Changing a card's type.** From the card's panel and right-click: fields matched by label and kind, the rest kept in its notes; asks first; one undo step. | ops/cards.ts, CardPanel |
| 3.6 | **Built (2026-12-17): the head (0df0741c), the rows (D-502) and the foot (a field's look, `row` or `word`, in `face.looks`) from the type; the six's lines the same words; a made type's foot not offered in the window yet.** **Faces by slots for every type (§4).** head, rows and foot from the type; the six's faces the same picture as before (compared in the gallery). | cards/PlaneCard, CardFace |
| 3.7 | **Part built (2026-12-17): a card's type changed, a page of `card-panel` (v4) with its scene `card-retype` and a what's-new line; then (2026-12-17) the rest: lessons `card-types` (on `types-open`, the window's first opening) and `own-card-made` (on `card-made` with `own`), a what's-new line, flows (tests/flows/card-types.flow.mjs: a type made from the `+`, its card made, named and undone; a card's `edit its type…`), situations (cardTypes.situation.ts: the window from the `+`; a viewer reads it, `see its type…`). **Done.** **Lessons and what's new.** A lesson for the window and for a made type's card; a what's-new line; flows for making a type and a card of it; situations for the window. | onboarding/lessons.ts, releases.ts, tests/flows |

**Review fixes (2026-12-18).** A review of phases 1–3 found places where the code didn't hold what this plan says.
What changed, by behaviour:
- A card whose type isn't there reads as `unknown type` (drawn plain, never thrown on; another type can be given, or it
  can be deleted). The list of a workspace's own types is that workspace's alone: replaced whole when it changes,
  never written by a preview, a plan or the server's agent (P1).
- The rules: an own type's card names a type that exists when it is made or retyped; a type's fields checked one by
  one (label, kind, a choice's values as a list); a type made only once, its maker and date fixed; a new workspace
  keeps its cards in `cards` (P2).
- The agent finds and reads own types' cards, lists only the workspace's own types, says a type's name (never its id),
  and asks a why before taking values off cards or deleting a type; what it reads of a site is only the site's (P3).
- Import keeps a field's key whole with its values, each value by its field's kind, at most 30 types (P4).
- The move script copies and deletes in one batch, only what it read, checked first, and never with someone in the
  workspace (P5).
- A type's id from its name's letters (`-2` past a taken one), only names refused as taken; a type's fields changed
  in steps by key (add, rename, drop, turn, place, choices, order), only a dropped field or value losing what cards
  hold; a number field reads one number; repeated labels and values refused (P6).
- The window and the panel: the door from any page, limits shown before they're hit, `edit its type…` only for an own
  type, a type's word everywhere a card is counted or picked (P7). Lessons that ask an ability, not a name (P8). The
  stage's workspace keeps its cards in `cards`, as live ones do (P9).
- check:kit's `typeName` also catches a name after `??` or `||`, in a list, handed to a call that reads a type, a
  constant read by a name, in double quotes; an own type's id pattern and a choice's value read from their own limits;
  a block canvas's measures from model/world.ts; ARCHITECTURE.md and PRODUCT.md say where cards and types live (P10).

**An end-to-end check (2026-12-18).** A made type's card says its type's name everywhere (the finder, the task
panel, a matrix's picker, an untitled card, toasts, the agent's preview), never its id; the finder looks through a
card's fields and notes too (§8), the first that matches saying where; a choice field is added with its values (the
panel says `no values yet` for one that has none); a choice's value written only differently (`high` → `High`) is
renamed in place, its cards following (`update_card_type`'s `choices` `rename`), never deleted and added.

**Step 2.8: the old path deleted (planned 2026-12-18; all five steps done that day).** What 2.7 left, asked first. Checked live first
(2026-12-18, read only, the admin SDK): 10 workspaces, every one `cardsIn: 'cards'`; nothing in `customers`,
`problems`, `competitors`, `ideas`, `features`, `packages` or `competitorFeatures`, under any workspace or left from a
deleted one (collection groups, all 0); `cards` 289, `items` 242, `cardTypes` 9. So every line below serves no data.

What goes (D-335: code kept only for old data is deleted), and what stays:

| | Goes | Stays |
|---|---|---|
| Reading | `useWorkspaceData`'s `moved` and the six listeners plus `competitorFeatures`' (workspaceData.ts); `cardsFrom`'s `byType` (fromDocs.ts) | the `cards` and `items` listeners |
| Writing | `cardsMoved` and its branches (data/cards.ts' collection pick, ops/firestore.ts' `inCards` turned always on, retype.ts' refusal, OpenWorkspace.tsx) | the six's in-memory shape: ops still build old-shaped writes that `toCardsDoc`/`toItemDoc` turn (below) |
| Rules | the six's and `competitorFeatures`' content rules, `movedAway()`, `cardsMoved(wid)`, `cardsIn` on create and update | `cards`, `items`, `cardTypes` |
| The doc | `cardsIn` on the workspace (the rules stop asking; the field left on the docs, harmless, or cleared by a one-off admin write, the user's call) | |
| Scripts | scripts/move-cards.mjs, tests/move-cards.emu.mjs, `npm run test:move`, its CLAUDE.md line | |
| The stage | `?data=pazar-old`, the gallery's unmoved `tiny`, world.ts' unmoved branch, loads-seeds' `cardsIn` | |
| Files | nothing: export stays v2 with the six in their own files, import reads them into `cards` (a .zip people hold) | |

Freed by it: the rules lose a workspace read per card and feature row written. A type's field kind, its place, its
key's pattern and the 40-values cap stay the app's (the review's P2): tried in step 3, a type of 24 full fields then
goes past the 1000 expressions a request may cost (a type's rule never read `cardsIn`, so nothing was freed there).

Not in this step (its own decision if ever): the six as arrays in memory (`ws.customers`…) and old-shaped ops turned
at the door. Everything reads them; changing it is phase-sized for no user-visible gain.

Steps, each its own commit with tsc, vitest, test:rules, check:flows, check:situations, check:scenes, check:bundle,
measure:loads before and after:
1. **Done 2026-12-18 (44c6ec49).** The stage and seeds always moved (`pazar-old`, `tiny`); the seeds keep writing `cardsIn` until step 3.
2. **Done 2026-12-18.** Reading and writing: `cardsMoved` no longer asked by the app, `inCards` always, the old listeners gone in the app and in the server's agent (functions/src/agent/workspace.ts: a functions deploy), `useWorkspaceData(wid)`.
3. **Done 2026-12-18.** The rules: the old collections refused whole (out of the content match's `known()`, their
   own rules and the moved check gone), `cardsIn` no longer asked nor written (the app, the stage, loads-seeds).
   The field checks above didn't fit (above). test:rules 962; deployed once the app is live and the functions are deployed, asked first.
4. **Done 2026-12-18.** The move script and test:move deleted (scripts/move-cards.mjs, tests/move-cards.emu.mjs, its
   package.json line); docs (this table's 2.7, CLAUDE.md's commands; ARCHITECTURE.md §5 never named it).
5. **Done 2026-12-18 (the user: "cardsIn'i temizle").** `cardsIn` deleted from every live workspace doc (11, all
   `'cards'`; read first, read back: 0 left), an admin write of that field only.

**Phase 4: lists inside and holding cards, for any type.** The two abilities from the window, in any mix with fields:
a card with field rows *and* a list, a card that holds cards *and* shows fields. Matching a list's rows to cards.

**Phase 4's steps (planned 2026-12-18, the user: "sıradaki phase ile devam et pushlamadan"; nothing pushed or deployed
without the user):** the looks are phase 0's (`.demo/card-types/`: Supplier's list, Release and Market holding cards).

| Step | What | Where |
|---|---|---|
| 4.1 | **Built 2026-12-18 (rules deployed that day).** **Holding cards.** A type's `holds` (a switch in the window's `what it can do`); its cards keep `memberIds` (≤ 60) as a package does, picked in the panel's `holds` section after its fields, folded into it or laid out under a band in its colour, as a package is (the package code already asks the ability). Switched off, every card of it lets go of what it held in the same step, asked first when any holds something. The rules take `holds` on a type and `memberIds` on an own type's card (whether its type holds is the app's: reading the type would cost a read a card); validate and the cleaner take members only for a type that holds. A card that is held still can't change type; one that holds becomes only another that holds (2026-12-22, holders.md). | ownTypes.ts, clean.ts, ops/cardTypes.ts, ops/validate.ts, firestore.rules, CardTypeWindow |
| 4.2 | **A list inside** (built 2026-12-18, a0dfa955; its rule deployed that day).  A type's `list` (`{ one, many, fields }`: a row's name and up to 6 fields of the kinds a type's fields have, one choice it is grouped by); its rows `items/{id}: { cardId, list: 'rows', values }`, in memory as `ws.listRows`; the panel's section (add, edit in place, delete, by group), the face's strip of cells that opens as the card grows under the pointer, as a competitor's features. Taken away asks first and deletes the rows. | ownTypes.ts, cardMove.ts, workspaceData.ts, ops, firestore.rules, CardPanel, PlaneCard |
| 4.3 | **Everywhere a card goes** (built 2026-12-18; found on the way: a made type's card was refused when duplicated or pasted, its members kept their old ids on import; both fixed).  Both abilities with fields: export and import (rows and members follow their new ids), a card's type changed (rows into its notes, as a list today), copy and duplicate, the agent's reading (its rows and members said), the finder (rows' names). | io, importWorkspace.ts, retype.ts, ops/cards.ts, agent/read, findIndex.ts |
| 4.4 | **Lessons, flows, situations, docs** (built 2026-12-18: the `card-types` lesson v2 with `What it can do` and its scene `card-type-abilities`, what's new `Card types that hold more`, two flows in card-types.flow.mjs, a situation that ticks both and gives a card a row; **phase 4 done**). The window's lesson (a page for `what it can do`), a what's-new line, a flow making a holding type and a card that holds two, one adding a list row; situations for a holder and a list; ARCHITECTURE.md and PRODUCT.md. | onboarding/, tests/flows, cardTypes.situation.ts, docs |

Not in this phase: matching a list's rows to cards of another type (a competitor's feature ≈ our feature), a list
scored in a matrix (criteria), a holder's rating from what it holds; each later, asked first.

**Phase 5: relations and the flow.** Picked by the user 2026-12-18 from `.demo/card-relations/` (D-517): links are set on
a **map** of all the types, the order is read **from the links**, and a missing link is said **only in the panel**.

- **The map**, a page of the window beside the types: every type a block in its colour, a line for each link in its kind's colour with
  its word on it (dashed when no card needs it). Drag from a type to another to link them; press a word to change the
  link under the map: its kind, what its section is called on the other type, `every … needs one`, delete. The pack's
  types and their links are drawn and can't be changed; a type of your own may link to them. With the keyboard: a
  type's `+ link` picks from a list, so nothing needs a drag. The map places the types by itself, by the flow.
- **The flow:** nobody sets it. The pack first in its own order (D-045), then a workspace's own, each after those it
  links to, else in the order made; links that go round in a circle keep the order made.
- **A missing link:** the panel's section says `Needs an idea`; the card's face says nothing.

Data: a type's `links: [{ to, kind, there?, must? }]`, at most 8, one to a type, never to itself. The rules name the key
and can't look inside it (as `holds` and `list`: no room in what `validCardType` may cost); the reader drops what's bad.

| Step | What | Where |
|---|---|---|
| 5.1 | **The model** (built 2026-12-18). The links read from a type, the kind a drawn link gets, the flow (`inFlow`, the `+` menu in it), the sections links add to both panels (`panelOf`). | cardTypes.ts, ownTypes.ts, limits.ts |
| 5.2 | **Written** (built 2026-12-18; rules deployed 2026-12-19). `links` in update_card_type (`set`, `drop`, by the type each goes to), the rules, the cleaner, export and import (a type keeps its id there; a link to a type that didn't come over goes). A type deleted takes the links to it along, in one undo step. The agent's own arguments don't say `links` yet (phase 6). | ops/cardTypes.ts, typeLinks.ts, firestore.rules, clean.ts |
| 5.3 | **The panel.** Its sections from `panelOf`, a missing link said (`needs an idea`), in `tied to` (built 2026-12-18 with the panels' rework, D-516's step 3). | CardPanel.tsx |
| 5.4 | **The map**, a page of the window (`how they link`), with the keyboard's way and on touch; the window's list and Settings in the flow's order. Drawn 2026-12-18, ahead of 5.2 and 5.3: changed in the window since 5.2. | CardTypeWindow.tsx, TypeMap.tsx, typeMapLayout.ts |
| 5.5 | **Lessons, flows, situations, docs** (built 2026-12-18): the lesson's page and scene `card-type-map`, what's new, two flows (the map, the panel's missing link), three situations. | onboarding/, tests/flows, cardTypes.situation.ts, docs |

Not in this phase: the agent reading these links or saying what's missing (phase 6, evals first); new link kinds.

**Phase 6: the agent understands types.** §7.1, its evals first (agent work is gated by evals, D-312).

| Step | What | Where |
|---|---|---|
| 6.1 | **The evals** (built 2026-12-19: seven tasks, each with a wrong answer that fails). A workspace with a *Business case* type (fixture `medium-types`) and its tasks. | evals/ |
| 6.2 | **Read** (built 2026-12-19). A card's own fields on its line and whole in `get` (until now only `search` saw them); how types link and their order in the map, a type by `get` when there are too many for the map. | agent/read/ |
| 6.3 | **What's missing** (built 2026-12-19). `query({missing_link})`, for the six and the made ones; `/gaps` uses it. | read/tools.ts, skills/ |
| 6.4 | **Links set** (built 2026-12-19). `links` in the agent's update_card_type; the preview says them by name. | ops/registry.ts, change.ts, changeset.ts |
| 6.5 | **Measured** on real models, in one batch (paid: the user's). | evals/ |

Not in this phase: a role on a made type (`who` came with phase 10); making types (phase 7).

**Phase 7: the agent makes types.** §7.2, evals first; the window's `describe it`. Built 2026-12-19, measured on the stub only.

| Step | What | Where |
|---|---|---|
| 7.1 | **The evals**: five tasks (a type when none fits, one there under another name, none needed, one changed with cards of it, one that links), each with a wrong answer that fails. | evals/tasks/types.ts |
| 7.2 | **Made well.** create_card_type takes `links`, and says when to make one and why; a card of it in the same call by its handle; a type by its name where a card's type goes. A change says each part and how many cards are of it. | ops/cardTypes.ts, registry.ts, agent/change.ts, changeset.ts, typeWords.ts |
| 7.3 | **Shown.** Under the change's line, the real card of the type on made-up values, its fields, links and what it holds. | cards/TypeSample.tsx, model/typeSample.ts |
| 7.4 | **`describe it`** in the window's `+ new type`: the windows give way to the agent, which takes it as the person's message; nothing is made until it is applied. | CardTypeWindow.tsx, state/askAgent.ts |
| 7.5 | **Lesson, what's new, a flow, two situations.** | onboarding/, tests/flows, cardTypes.situation.ts |
| 7.6 | **Measured** on real models, with 6.5 (paid: the user's). | evals/ |

Not in this phase: `describe it` for a type already there (say it to the agent); `from a template` (§6).

**Phase 8: the rest of the app reads any type.** §8's table, one lens at a time. Built 2026-12-19.

A made type's field is named where it's used by its type and key, `ct-deal:price` (src/model/cardFields.ts), so two
types' `Price` are two fields and a renamed one keeps its places. One that is gone says so and narrows nothing.

| Step | What | Where |
|---|---|---|
| 8.1 | **The table.** A made type's fields as read-only columns (a number sorts by its size, a choice by the order of its values), its choices as rules, the type by its name; the agent names a field `Type: Field`. | model/cardFields.ts, table.ts, source.ts, ops/table.ts, TableSetup.tsx |
| 8.2 | **The deck of cards.** Columns and rows by a made type's choice; a drop sets it. A value renamed in the type is followed by the rules and boxes that name it. | model/kanbanCards.ts, ops/deck.ts, ops/cardTypes.ts, deck/ |
| 8.3 | **The matrix.** A made type as an axis, its list unfolded as rows that can be scored. | model/matrix.ts, ops/matrix.ts, matrix/ |
| 8.4 | **The filters.** SHOW with the made types on the plane, a column for each of their choices. | model/planeFilter.ts, canvas/FilterDock.tsx |
| 8.5 | **The finder** searches their values and list rows (it already did, since 4.3: tested here); lessons, what's new, a scene, three flows, two situations, two evals (types-13, types-14). | find/, onboarding/, tests/flows |

Not in this phase: priorities for a made type and FOR by one (phase 10).

**Phase 9: beyond founders (built 2026-12-19, D-522).** Packs, a person's own library and copying between workspaces
are one action: types are brought in, as copies, one undo step.

| Step | What | Where |
|---|---|---|
| 9.1 | **The packs.** Product, Research, Sales as data, 3 or 4 types each with meaning, fields, links, sign and colour; beside the six, never instead. | model/packs/index.ts (names), more.ts |
| 9.2 | **Bringing in.** A pure op (names met, links kept, limits), and the window's page `+ bring types in`, from Settings too. | ops/bringTypes.ts, cardTypes/BringTypes.tsx, BringTypesLive.tsx |
| 9.3 | **Another workspace's types,** read once when picked (its members may). | data/myTypes.ts |
| 9.4 | **The person's library.** `keep` at a type's foot, `my types` on the page, its own rule. | data/myTypes.ts, firestore.rules |
| 9.5 | **A pack when a workspace is made,** picked on the new tile under its name. | views/workspaces/Workspaces.tsx |
| 9.6 | **Words.** "Project" where the app said "startup": glossary, lessons, the agent. | onboarding/, agent/ |

Left: the agent offering a pack, the product page's words.

**Phase 10: a plan, and cards for it (D-523, built 2026-12-19).** Two ticks in the window's `what it can do`.

| Step | What | Where |
|---|---|---|
| 10.1 | **`has a plan`** (`plan: true` on the type). Its cards have a feature's priority, impact and effort, kept in `values` under those keys and read as every card's; at most 21 fields of its own beside them, none by their names. Decks by those fields and a new priorities deck take them; their confidence comes from the tested cards they are linked to and what those solve, one rule with a feature's (D-538 step 1.6), shown in their panel's `what backs it`. Switched off, what its cards hold of them goes, asked first. | model/ownTypes.ts (`PLAN_FIELDS`), cards.ts, kanbanCards.ts, cardFacts.ts, ops/cardTypes.ts |
| 10.2 | **`others are for it`** (`role: 'who'`, the only role a person's type takes). A link drawn to one is `for`; every other type's panel offers one; its own says what is tagged for it; FOR lists it beside the customers. Switched off, the links stay. | model/cardTypes.ts, canvas/FilterDock.tsx |
| 10.3 | **The agent** reads both, sets both, and a problem for an own `who` no longer counts as lacking a customer. | agent/read/ownTypes.ts, ops/registry.ts |
| 10.4 | **Rules, lesson, what's new, two flows, a situation.** The rules only let the two keys in; what they may hold is the cleaner's (a type of 24 full fields leaves no room to check more). | firestore.rules, onboarding/, tests/ |
| 10.5 | **Its evals** (built 2026-12-20: `types-15` to `types-17`: cases rated, a Team cards are for, a priorities deck of the cases; measured with 6.5). The deck op's words now say that a priorities deck takes types with a plan. | evals/tasks/types.ts, ops/registry.ts |

Not in this phase: the other roles; decks made before don't take a planned type by themselves (their setup adds it).

**Phase 11: what a made type is like (D-525, built and deployed 2026-12-20).** The six have a meaning the app works with (§4.5). A
made type gets one by a single choice, `what it is like`: a customer, a problem, a competitor, an idea, or nothing. It
takes the place of phase 10's `others are for it`. The app asks "which types are like this", never "which is the one".

| Step | What | Where |
|---|---|---|
| 11.1 | **`can be tested`** (`tested: true` on the type): a status and evidence for and against, as a problem's. The status is kept in its cards' `values` (`validation`), as a plan is, and read as every card's; a status deck, confidence, `+ test it` and what moves a task into evidence take them. Switched off, the statuses and evidence go, asked first. Needs a rule: evidence on a made type's card, and the key. | model/ownTypes.ts, cards.ts, kanbanCards.ts, ops/cardTypes.ts, firestore.rules |
| 11.2 | **`what it is like`** (`role`: `who`, `pain`, `rival`, `bet`). A link between two types gets the kind the six's have for those meanings (an experiment `solves` a complaint), the panel offers both ways, the card's line counts them (`2 solve it`), and what one of the six needs is met by a type like it. Picking a problem or an idea switches `can be tested` on with it; it can be switched off. | model/cardTypes.ts, cardFacts.ts, panels/ |
| 11.3 | **No role for a feature or a package.** What was tied to those two and is really an ability asks the ability: what a holder's card says of what it holds (`holds`); what is rated (`plan`). | cardFacts.ts, agent/skills/checks.ts |
| 11.4 | **Starting points.** A competitors table, features × competitors, problems × customers and ideas × criteria start with every type like those. A matrix's axis may bring several types (`also`). Ones made before stay. | model/table.ts, matrix.ts |
| 11.5 | **A type like a competitor keeps a competitor's features**, by category, each matched to one of ours. It may have a list of its own beside them; its face shows the features. | model/ownTypes.ts, ops/features.ts, panels/ |
| 11.6 | **The agent**: says what each type is like and sets it, adds evidence, reads what's missing; its guides hold for types like a problem or an idea. Evals with it. | agent/, ops/registry.ts, evals/ |
| 11.7 | **Lesson, what's new, flows, a situation, docs.** | onboarding/, tests/ |

Built as planned, with two more things seen on the way: asked for problems, the agent is told of the types like one that its
list left out; and no longer like a competitor, a type's listed features go, asked first.

The six stay as they are: a test holds their links, panels and card lines to today's before anything moves.

Rough size: 0 small; 1 large (wide but plain); 2 large and risky (live data); 3 large; 4 medium; 5 medium; 6 medium;
7 medium; 8 large; 9 medium.

## 10. Questions for the user (answered, D-499)

Answers: 1 yes; 2 **no, the six stay fixed for now** (packs for other workflows later); 3 owners and editors; 4 slots
for this first stage (free layout maybe later); 5 per workspace; 6 "card type"; 7 phase 1 first. The questions as
asked:

1. **One `cards` collection (§5.2)?** Recommended: yes; it is the only way rules can take fields made at run time,
   and it loosens D-335 for `values` only.
2. **The six editable?** Recommended: yes, copied into each workspace as a pack; features keep working by role.
3. **Who makes and changes types?** Recommended: owners and editors (it's content); deleting a type with cards, or a
   field with values, goes through the hazard confirm.
4. **Face by slots, not free layout (§4.2)?** Recommended: slots, so the canvas stays one language.
5. **Types per workspace first, a personal library later (phase 9)?** Recommended: yes.
6. **The word on screen:** "card type" (recommended) or "template"?
7. **Phase 1 before anything new is seen?** Recommended: yes; otherwise new types would be a second path beside the
   six (against D-494's one path).

## 11. What this plan does not do
- Types for pieces, tasks, text or stickies.
- New link kinds, formulas, required fields, field-level permissions, code or scripts in a type.
- Per-card layout changes (a card always looks as its type says).
- A marketplace of types between people.
