# Bundles as data, Founder one of them (a plan, 2026-12-25)

_The user, 2026-12-23: why is Founder fixed? 2026-12-25: no feature may belong to Founder alone; any bundle may use
any of them; a bundle brings more than card types (what its words mean, setups, one day the agent's skills); bundles
get their own place, opened when asked, where they are seen and changed. Later, people and organisations make their
own and share them: in their own projects, with chosen people, or with everyone. **Not now:** for now there are only
North Star's four bundles and what a workspace makes for itself; nothing moves between workspaces. Agreed
2026-12-25 (D-538), with §9's picks._

## 1. The idea

A **bundle** is a set of things that belong together, written as data and installed into a workspace:

- **Card types**, each with its fields, how its card shows them, and its abilities (what a card of it can do).
- **Setups:** ready-made matrices, tables, decks and filters ("features × competitors", "priorities").
- **Words:** what the bundle is for, and what its terms mean (the meanings a lesson's cyan words show).
- **Skills:** guides the agent follows for a job ("compare competitors", "a SWOT"), in phase 3.

The app's code knows only **abilities**: what a type can do. It never knows a bundle or a type by name. Founder
becomes the bundle `Test an idea`, written in the same format as the others.

There is one idea on the screen, the bundle. Use cases (D-530's ticks, "what you do here") are bundles picked, so
they go; the card types window goes too, since a type is seen and changed in Bundles (§4).

## 2. What is in scope now, and what is not

| Now (phases 1–4) | Later (phase 5, its own plan) |
|---|---|
| North Star's four bundles: Test an idea, Build and ship, Learn from people, Sell | Bundles made by people and organisations |
| A workspace's own types and setups ("Made here"), kept in that workspace | A workspace's own types made into a bundle |
| Installing and taking out one of the four | Sharing: my projects, chosen people, my organisation, everyone |
| | A marketplace, reviews, versions offered as updates |

**Nothing moves between workspaces now.** Today two features do, both from D-522: a person's kept types ("my types",
`users/{uid}/cardTypes`) and bringing types from another workspace of theirs. Both leave the screen when Bundles is
built (phase 2). The types people kept stay stored, read by nothing, until phase 5 decides what they become (most
likely a person's first bundle). A workspace's export and import as a `.zip` stays as it is: it is a copy of the whole
workspace, not sharing.

## 3. What is hard-coded today

**Founder's own parts.** Code that works only for the six (src/model/packs/founder.ts, `fixed: true`, about 40
places):

| Founder only today | Becomes, for any type |
|---|---|
| Status and evidence, kept on the card's top level | `can be tested` (it exists); stored in `values` as any type's |
| A competitor's features with `≈ our` (only Founder's feature is "ours") | **compared with**: a type's list matched to the cards of a type it names |
| A feature's criteria (`judged on`), opened in a matrix | **judged on**: any type lists what it's judged on; a matrix unfolds them |
| Regions and the REGION filter | a **choices** field kind (several values), and a filter by any choice or choices field |
| A competitor's site | a **link** field kind |
| A customer's profile in its panel | **field groups**: fields under a small head in the panel |
| Confidence and progress by `fixed` | one rule for every type, by its abilities |
| Colours, letters, icons only the six have | a type's look from its data, like any type |

**A card's face, half done (D-499's step 3.6).** A type's face has its places: the head, rows, the foot. A field can
look like a row (`impact high`) or a word (`planned`). The window only offers "on the face" or "in the panel". Still
missing: choosing the place yourself, the looks chip, lamp, text and bar, and a wide card.

**Setups and words that name the six.**
- Matrix templates (src/model/matrix.ts), table templates (table.ts) and deck templates (kanbanCards.ts) name
  `feature`, `competitor`, `customer`…
- The agent's 22 skills (src/agent/skills/index.ts), its prompt and its checks.
- The onboarding's glossary and the lessons' demo.

**Bundles themselves.**
- They live in code: src/model/packs/more.ts and founder.ts.
- A workspace doesn't record what it installed, only each type's `bundle`.

## 4. Bundles, its own place

A place like Talk, Tasks and Docs, its glyph at the spine's foot (preview: `.demo/bundles-place/`, port 5471).

- **Opening it:** beside the canvas as a column (the list on top, what's picked under it, the canvas moved aside
  and still in use), or as the page (`⤢`); Escape back. Settings' card types page goes, Settings links here.
- **As the page, three parts, as Docs:**
  - On the left, the list: `All, and how they link`; then the bundles in this workspace, with `Made here` last; then
    the bundles you could add.
  - In the middle:
    - Nothing picked: all of them and how their types link, lines within a bundle and dashes across bundles
      (Sell's account to Founder's customer). Three looks in the preview: map, columns, ledger.
    - A bundle picked: its page, with its types as their cards, setups as small pictures, its words, and its skills
      with their limits.
  - On the right, a type picked: its fields, where each sits on its card and how it looks (the card changes as you
    pick: the missing half of 3.6), what it can do, its links.
- **Seeing and changing:** read first; `edit` changes it in place, `done` ends it, as in Docs. Owners and editors
  change; viewers see. A change to one of the four bundles' types stays in this workspace, says `changed here`, and
  can go back.
- **The ways in:**
  - The spine's glyph.
  - The `+` menu's last row, `more types…`, opens what you could add.
  - A card's `edit its type…` opens the page with that type picked.
  - A new workspace's tile picks bundles where it ticked use cases. `Create` opens Bundles beside the canvas,
    showing what came in.
- **Adding one:** its page laid out in dashes, `already here` saying what it links to that's here, `add` one undo
  step. **Taking one out:** types with cards stay, the rest go (today's rule).
- **Not in it now:** a library of your own, `keep as mine`, `make it a bundle`, anything shared (§2).
- **Changing a card's type** (`change type…`) stays a small window on the card: that's about the card, not the type.

## 5. The bundle format

One plain object, the same in the code now, and later in a person's, an organisation's or the marketplace's
collection:

```
bundle
  id, version
  owner       who made it: North Star now; later a person or an organisation
  name, line  what it's for
  needs       other bundles it builds on (Sell on Founder's customer, say)
  types       card types by keys of their own: fields, face, abilities, stage, counts, links to other keys
  setups      matrices, tables, decks, filters, written with the types' keys
  words       terms and what they mean
  skills      (phase 3) a guide: what it's for, steps, the tools it may use
```

Inside a bundle everything refers to its types by their keys, never by a workspace's ids. Installing gives each key
its id there, as bringing types does today. A key already there by name stays that type. So one bundle works in
any workspace.

**Where each lives now:**
- The four: data files in the repo (`src/bundles/`).
- What a workspace installed: `bundles/{id}` there (which bundle, its version, the ids its keys got); its types in
  `cardTypes/`, its setups with its pieces.
- `Made here`: the workspace's own types, as today.

Two fields are there from the start so phase 5 adds no rewrite: `owner` (only `northstar` now) and, on what a
workspace installed, the `version` it came from.

## 6. Later: making and sharing (phase 5, written down, not built)

How it should work, so nothing now stands in its way:

- **Who makes one:**
  - A person, from a workspace's `Made here` types and its setups (`make it a bundle…`).
  - An organisation, a group with its own members and roles. North Star has no organisations yet; they would be
    their own plan, and the lab's admins (D-434) are not them.
- **Who it reaches, picked by its maker:**
  - only them, in any project of theirs;
  - the projects they are in;
  - people they pick;
  - their organisation;
  - everyone, through a marketplace.

  A reach can be widened or narrowed later.
- **Installing is a copy of one version.** A workspace that has it keeps it even if the maker changes it, narrows
  who it reaches or deletes it. A new version is offered, never applied by itself. Its changes are shown type by type
  beside what this workspace changed (`changed here`), and the person picks.
- **Skills from others** follow §7's limits; a marketplace adds review, a maker's name and reporting.
- **Open then:** whether bundles can be paid for, a licence for what's shared, and what a person's kept types (§2)
  become.
- **Rules:** a bundle is read only by those it reaches, written only by its maker. A workspace never reads another
  workspace.

## 7. Skills from others are instructions: their limits

A skill is text the agent follows, so one from someone else could try to make it do harm. North Star's own follow
these limits from phase 3, so others' can't do more later:

- A skill runs only in the workspace it's installed in and only proposes, never writes unasked (D-312's previews).
- It names the tools it may use, and it can't use others.
- It never sees keys, other workspaces or the person's account.
- Its words are a guide for the job, never rules above the app's own (the prompt says so, as for web pages, D-360).
- It is shown before it's installed.

## 8. The plan, in phases

Each step is committed alone and checked before the next. Deploys and pushes are asked first.

**Phase 1: abilities for every type** (nothing about Founder changes yet; each step is useful to every type):
1. The `choices` and `link` field kinds, and a plane's filter by any choice or choices field (REGION one of them). **Built 2026-12-25** (card-types.md's field table; REGION keeps its own column, with its places counting inside bigger ones, until phase 4 moves the six into data).
2. Field groups in a type's panel. **Built 2026-12-25:** a field's group kept on the type as one map, `groups` (a field's key → its head; on each field the rules would check it 24 times, past what a rule may cost; the cleaner keeps it); the panel a section for each group in the order each first comes, the rest under `details`; a group typed in another case joins the one there; `create_card_type`'s `group` and `update_card_type`'s `group` step set it; a list's rows have none. Set by hand in Bundles' place (phase 2).
3. **Judged on:** any type lists criteria, a matrix unfolds them, cells read from them. **Built 2026-12-25:** `judged` on the type (the window's `judged on`, `create_card_type`/`update_card_type`'s `judged`); its cards keep `criteria` as a feature does (at most 8, ids the cells' scores name); the panel's `judged on` section, `met by N` and the matrix's unfold are the feature's; one taken off takes its scores, switched off every card's go in one step (asked first in the window). The rules take `criteria` on an own type's card; room in what a type's rule may cost made by dropping `is string` before `matches` (an error refuses).
4. **Compared with:** any type's list matched to another type's cards, with `≈ ours` on both sides. **Built 2026-12-25:** a made type's list says what it is `compared with` (`list.compares`, a type's id, the six's too, never its own); each row keeps the card it matches on itself (`ours` on its `items` doc, so several rows may match one card and a row's delete takes its match); the row says `≈ name`, opened it picks one of that type's cards on its plane; the card matched lists `matched by: card · row` under tied to, `×` unmatching; the list compared with another type or nothing, or the card deleted, unmatches in the same step; `create_list_row`/`update_list_row`'s `ours`, and the agent reads both. A competitor's features keep their `comparisons` until phase 4 moves the six.
5. A card's face finished: the place of each field, the looks chip, lamp, text and bar, a wide card. **Built 2026-12-27:** a field's `show` is `head` (by the badge, one; never with a plan or a status, which stand there; a stage gives way to it), `face` (a row, at most 2), `foot` (a small fact, at most 3 with a plan's) or `panel`; its look and a wide card kept on the type as one map, `face: { looks, wide }` (as `groups`: on each field the rules would pay for it 24 times); the looks a kind may take in each place one table (model/faceLooks.ts): by the badge word, lamp or chip, a row any of row, word, chip, lamp, text or bar that fits its kind (a bar only a choice's, its places as cells), the foot row or word; a lamp lit by where a stage means it is; a look that no longer fits its new place goes; a plan or a status switched on moves a field off the badge and the foot's overflow to the panel; a wide card 12 grid steps (`CARD_WIDE_W`), every box, link end, landing and new spot by its type's width (`cardWidth`, `cardBoxOf` in model/cards.ts); the window's place and look per field and `wide cards`; `create_card_type`/`update_card_type`'s `show`, `look` and `wide`, the agent reading the face. A number has no bar yet (it needs a top to fill to).
6. One rule for confidence and progress for every type. The six's own code paths read through the abilities, so
   they look and work the same. **Built 2026-12-27:** a card with a plan rests on the tested cards linked to it by any
   link but `for` and `part of`, and the tested cards those solve (`backing` in model/cardFacts.ts; a feature's ideas
   one case of it, so a feature linked straight to a problem rests on it too); one that holds rests on what it holds,
   its `!` when something inside is invalidated for any type that holds and plans; how far along its parts or members
   are (`2/5` in cells) for the six as for a made type (a feature by its parts, a package by its members, a tested
   type by its parts' status); the panel's `what backs it` for every type with a plan that doesn't hold, picked from
   the type it expects or every tested type, linked `relates`, its links not said again under tied to; the suggested
   order already read a made type's impact and effort. No rule changes.

Each step: its unit tests, a flow, the agent's words and a lesson line (D-536's parity test grows to hold it). The
window's switch is drawn in phase 2's place, not in the card types window.

**Phase 2: the format, and Bundles' place:**
1. The format and its check (a cleaner, as card types have). The four bundles written in it as data files. **Built 2026-12-29:** the format in src/bundles/format.ts (`BundleData`: id, version, owner, name, line, needs, the app's own types it is as `app` until phase 4, types by key, words), its check apart in check.ts (`checkBundle`: anything in, what is wrong said plainly, never mended; a type held to the card types' cleaner, a link, count or list naming a key of its own, of a bundle it needs or of the six); the four as JSON files (founder, product, research, sales; ids as stored on a type's `bundle`, names the use cases'); a key becomes the type id `ct-<key>` (`typeDocsOf`), so `PACK_TYPES` is read from the files and nothing stored changes. Setups join the format with step 6, skills with phase 3.
2. Installing and taking out as one op (`install_bundle`, `remove_bundle`), each one undo step, recorded in
   `bundles/{id}`. **Built 2026-12-29:** ops/bundles.ts: `installBundle` brings the bundle's types (bringTypes: a name here is that type) and writes `bundles/{id}` = {version, owner, ids (each key → its type id here; the app's six to themselves), at, by}; `removeBundle` takes the record and its types with no cards (and the links to them), saying those with cards; each ticks or unticks its use case while use cases show the six; `set_use_cases` is the two together (ops/uses.ts gone). A bundle installed is one its record says, or one a use case ticked before records were kept: nothing moves. `bundles/` loads with the workspace's rest (one listener more, the user's call); the rules' `validInstalled` (test:rules 1157/0), the change log's kinds, export and import (step 8's part for the record: the ids only of the types that came over). Not yet for the agent: its tools come with T-013.
3. The place (§4): the list, the overview, a bundle's page, a type's pane with edit and done. Its lesson. **Built 2026-12-29:** `Bundles` a place as Docs is (placeStore, the address's `bundle` and `type`, the spine's glyph after Docs, the finder's places), its code a part (`bundles`, src/views/workspace/bundles/). What it shows is src/bundles/shown.ts: in this workspace those installed (their types as here) and `Made here` (own types in no bundle installed, a taken-out bundle's that stayed too), then those you could add (their types as their files write them). The overview is the map: each bundle a frame of its types, wrapping with the room there is; links across bundles dashed, inside one solid while one of its types is pointed at, which lights its links. A bundle's page: who made it and its version, its line, what it builds on, its colours, its types (pressed: their pane), its words; `add to this workspace` (`Already here:` the types whose names are) or `take it out` (`Types with cards stay.`, then which stayed). A type's pane: the card types window's own body (TypeBody, shared), a live card of it on top; `edit` … `done` for a type this workspace holds, the six and a type of a bundle not added only read; `Changed in this workspace.` when a bundle's type no longer matches its file (`changedHere`, links read through the record's ids). Not yet: `back to X's` (a whole type put back as its file has it needs the field steps of a change, asked first; with step 5), setups and skills on a bundle's page (steps 6 and phase 3). Lesson `bundles`, release 2026-12-29; situations in bundles.situation.ts.
4. The ways in: the spine, the `+` menu's `more types…`, a card's `edit its type…`, a new workspace picking bundles. **Built 2026-12-29:** the spine's glyph (step 3); `more types…` the last row of a plane's `+` and its right-click (`bundles to add`), opening Bundles beside the canvas, nothing picked (`openBundles`); a card's `edit its type…` / `see its type…` opens Bundles as the page with its type picked in the bundle here that holds it (`openType`: the place finds the bundle), changing at once when the row said `edit`; a new workspace opens with Bundles beside the canvas (`?place=bundles`), showing what its ticks brought. `card types…` stays until step 5. Not yet: a new workspace's bundles recorded in `bundles/` as it's made (the `packs` part would go past its 5 KB; they count as installed through their use cases, and step 5 folds those in).
5. Use cases, the card types window, Settings' card types page, "my types" and bringing from another workspace leave
   the screen. Their flows and situations move to the place. **Built 2026-12-29:** the window, its door and its parts are gone; its body is TypeBody.tsx, Bundles' type pane. Bundles holds what the window did: `Made here` (listed for an owner or editor even empty) has `+ new type`, named or `describe it` (Bundles gives way to the agent); the map's `edit links` … `done` is D-517's map of the types here (TypeMap, its own part `bundles: how types link`); ⌘Z works inside it (`data-undo`). `back to Sell's` on a type changed here (`put_type_back`, ops/typeBack.ts): bundles/back.ts writes the change from this workspace's type to its file's as update_card_type's steps (a field by its key, a new one given its file's key, the fields' and a choice's values put in the file's order: `add` takes a `key`, `order` names a new field, `choices` an `order`), so what goes leaves every card in the same step, one undo step; what it takes (fields made here, a status or a list switched on here) is asked first. Settings → card types is one row, `open Bundles`. The `+` menu's `card types…` row is gone (`more types…` stays); the card types lesson (v15) teaches Made here, `back to Sell's` and `edit links`, its trigger a type's pane opened. The use cases page and `keep` and `+ bring types in` are gone (data/uses.ts, UsesPage, BringTypes; data/myTypes.ts is now data/startWith.ts): what people kept stays stored, read by nothing. A new workspace's bundles are recorded as it's made (`startWith` writes `bundles/{id}` for each bundle its tile ticked, Test an idea's too). `uses` stays the six's switch until phase 4 (installing Test an idea ticks it).
6. **Setups:** the matrix, table and deck menus offer what's installed; today's templates move into their bundles;
   the blank ones stay the app's. **Built 2026-12-29:** a setup is data in its bundle's file (`setups`, src/bundles/setups.ts: a key, a kind (matrix, table, deck), a name, a hint and its shape, naming types by key, a scale by its key, no ids), held by `checkBundle` (every type it names one the bundle reaches). Test an idea has the six that named the six: features × competitors, problems × customers, ideas × criteria; the tables features and competitors; the deck features by status. The app keeps its own: a blank matrix, every card and a blank table, tasks and priorities (a type with a plan, any bundle's). `templatesFor` lists the app's first ones, then those of the bundles installed here, then the blank: the wizards' `Start from` and the setup's `start over` read it (useTemplates), and so does the agent's `template` (one of a bundle not here refused, saying which to add: ops/setupTemplate.ts). A key becomes the id it got here (the record's, else `ct-<key>`). A bundle's page lists them under `ready-made`. The ops load right after the first screen, so only the files that have setups are read there (`SETUP_BUNDLES`, a test holds every such file is listed); the server's agent carries them too (functions' tsconfig reads JSON). Export carries nothing new: setups live in the files, the record already goes (step 2). Lesson `bundles` v4 (`Ready-made`), release `Ready-made`; the flow card-types-start checks the + menu's matrix with and without Test an idea.
7. **Words:** a bundle's terms in the lessons' and the agent's glossary. **Built 2026-12-30:** a bundle's `words` (a term, its other forms, what it means in ≤ 20 words; held by `checkBundle`: whole words, each form once, ≤ 12) are written in the four files: Test an idea segment, pain, alternative, coverage, MVP; Build and ship ship, blocking, in test, target; Learn from people a hint, solid, partly answered; Sell pipeline, worth, next step. What any type can do stays the app's words (evidence, must-haves); the app's `card` and `matrix` no longer name the six. While a bundle is installed its words join the app's in a lesson (glossary.ts' `terms` takes `more`; a form the app has stays the app's) and in the agent's map (`Words of the bundles here`, after its own types). Both read them through one part, `bundles: their words` (bundles/words.ts, declared in views/workspace/bundles/words.parts.ts, 4 KB when opened): the agent's map is in the workspace's code, and the files there would have cost it 3 KB; so the map is given them (`wordsOf`, from the app's turn and the server's). A bundle's page already listed them. Lesson `bundles` v5 (`Its words`), release `Words`; flow bundle-words; two situations for the part.
8. Export and import carry what's installed. **The record built with step 2;** setups with step 6. **Built 2026-12-30:** the file keeps the workspace's `uses` beside its name (`workspace.uses`, as written), and the import makes the new workspace with the use cases among it (`usesOf`): before, every import came in as testing an idea, Test an idea installed even where it had been taken out. A file without `uses` is from before records were kept (the live app never exported one), so it tests an idea as it did. Words and setups live in the bundles' files and travel by the record. Flow bundle-words' import (a file with Sell and not Test an idea), tests/unit/exportUses.test.ts; release line `Brought in whole`.

**Phase 3: skills in bundles:**
1. The skill format and its limits (§7). The agent reads the skills of what's installed. **Built 2026-12-30:** a bundle's skills are a file of their own beside it, `<id>.skills.json` (`{ bundle, skills }`, src/bundles/skills.ts; in the bundle's file they would load with its types, right after the first screen), held by `checkSkills` (check.ts: ≤ 12, a name none of the app's or another bundle's, a summary, when, 1–8 steps, the app's methods by key, the agent's tools by name, `plan`, `follows`, `makes: document` for a document written as every skill's). The loop is given the skills of what is installed (`skillsOf`: in the app through the part `bundles: their skills`, agent/skills/bundled.ts, raw files only so it splits nothing off the workspace's code; on the server and in the evals at once); the map lists them after the bundles' words; a `/name` of a bundle not here is said so (Bundles adds it). The limits: beyond reading this workspace, moving what the person sees and its plan, a bundle's skill may use only what it names of `change`, `research`, `read_site` and the model's own web search; anything else is refused at the call, the web left off; its guide says it is a bundle's, never above the app's rules or the person's words. The `/` menu, a message's chip and the agent's opening list them under their bundle; a bundle's page lists them and what they may do. Situations in bundles.situation.ts.
2. The 22 skills split: the app's own (ask, gaps, organize…) and the ones that belong to a bundle (compare, test,
   prioritize, swot, pitch…), which move into it. **Built 2026-12-30:** Test an idea's are the eight that name its
   types: `/test`, `/compare`, `/learn`, `/interview`, `/swot`, `/one-pager`, `/pitch`, `/lean-canvas`
   (src/bundles/founder.skills.json, their words as they were; the five documents `makes: document`). The app keeps
   fourteen for any workspace: ask, gaps, next, digest, review-deck, prioritize (the priorities deck stayed the app's
   in phase 2 step 6, for any type with a plan), organize, restructure, sort-stickies, dedupe, import, research and
   Catalyst's two. Their code checks (skills/checks.ts: `/test`, `/compare`) stay by name. The other three bundles
   have none yet. Lesson `bundles` v6 (`Its skills`), release `Skills`; flow bundle-skills (the page, the `/` menu
   with Test an idea and without).
3. Evals for the moved skills, the same results as before. **Checked 2026-12-30 with the stub:** every task as before
   (149, 135 passed, 14 for a judge model, 0 failed, 459 steps: the same on e85bdeaf), every wrong script failing.
   On a real model, where the guide's bundle line and the web left off could change what it does: waits for credit
   (T-025).

**Phase 4: Founder as data:**
1. The six are installed like any bundle's types. Their ids stay `customer`, `problem`…, so no card, link, evidence
   or matrix changes.
2. The rules: the six's own lines go; one check stays, `a type is known` (a workspace's own, or one of these ids).
3. The live move, late and reversible: a script installs Founder where a workspace tests an idea or has the six's
   cards, and moves `validation` and `criteria` into `values`. First a dry run that counts, then the emulators, then
   live.
4. The code's Founder paths are deleted; `fixed` is gone.

**Phase 4 in detail (2026-12-30, before any of it is built).** What the six still do that a type written as data
can't, found in the code (FOUNDER_PACK in model/packs/founder.ts, read in about 40 files):

| The six today | A type as data today | What closes it |
|---|---|---|
| Their own colours (`--type-customer`…), letters (`+` menu, the canvas summary) | six own tones; no letter | a type's tone may be a bundle's own colour; a letter and code on any type |
| Roles `build` (feature) and `group` (package) | `who`, `pain`, `rival`, `bet` | the two roles open to any type, or dropped (they only name what `plan` and `holds` say) |
| A package's plan is impact and effort | `plan` gives priority, impact, effort | a type's plan chooses its fields (the user, 2026-12-30): any of priority, impact and effort |
| A tested card's status top-level (`validation`) | `values.validation` | the move (step 4.4) |
| A competitor's features: list `features`, rows by `category`, each ≈ one of our features in `comparisons/{feature_competitor}` with the must-haves' scores | one list, `rows`; ≈ kept on the row (`ours`, step 1.4) | the rows' list key kept as the type says; a comparison's match moved to `ours`; the scores stay a comparison's (they are a pair's, not a row's) |
| REGION: places inside bigger ones (`Germany` in `Europe`) | a `choices` filter, exact values | `places` on a choices field: its values read as places |
| Panels written by hand (a customer's `tagged for them`, a problem's `solved by · competed for`) | panels worked out from links | a parity test: each of the six's panels from its links reads the same; what differs is written as links say it |
| Placeholders (`Who are they?`) | none | a type's question and notes' hint, optional |
| Always known: a card of one is read as its type with Test an idea gone | known only while its doc is there | the move installs Test an idea wherever there are cards of the six |

The steps, each committed alone, the rules tested and the deploy and the live move asked first:

1. **What any type can do, grown to hold the six** (pure code, nothing stored changes): the table's first three rows
   and the last two (tone, letter, roles, a plan's chosen fields, places, a question). Each useful to any type, with its
   tests, its words for the agent and the type pane's control. **Built 2026-12-30:** a workspace's picture draws a card
   by its colour (the summary's letter is the tone's: the six's as written before, c p r i f k, and the own six), so a
   type has no `code`; a stored type may have one of Test an idea's six colours (`BUNDLE_TONES`), kept once given, never
   offered for a new one; a type's plan is `true` or the fields it chose (`planKeysOf`: a package's impact and effort; the
   pane's `rated by`, the agent's `plan` a list; lesson card-types v16, release `Rated by`); a type's `letter`,
   `question` (an empty card's) and `hint` (its notes'), the roles `build` and `group`, and `places` (its several-values
   fields read as places: Europe keeps Germany in a plane's filter) are read from the doc and kept by the cleaner, given
   only by a bundle's file for now. The rules take the new keys unchecked (a check, or a key on each field, passes what a
   24-field type's rule may cost, R2) and the six's colours; test:rules 1158/0, deployed with step 3.
2. **The six written in founder.json** as its types (`app` gone): a parity test reads each through `typeDocsOf` and
   the own-type path and compares it with FOUNDER_PACK: fields, face, panel, relations, stage, abilities. Nothing reads
   them yet. **Built 2026-12-30:** in a file of their own, `founder.types.json` (`{ bundle, types }`, `app` stays until
   step 3): in founder.json they would load right after the first screen (+1 KB there), and since the code stands for
   them until step 5, the file is read only where a bundle is installed or shown. `checkAppTypes` (check.ts) holds it
   as a bundle's types are held (the cleaner, one for each of the six it is, in order, links among them).
   sixAsData.test.ts: the fields alike; what differs named with its step: the panel's link sections (worked out from
   links), a link's own word (`competes for`, `rests on`: step 3), `other links` called `links`, a feature's status at
   the foot after impact and effort, a package's impact and effort at its foot.
3. **The rules, ahead of the app** (re-ordered 2026-12-30: the live app must read whatever is stored at every moment,
   so what is new is taken beside what is old, the app then writes the new, and the move comes last). **Built
   2026-12-30:** a type doc's id `ct-…` or one of the six (a person's library stays `ct-…`); a tested one of the six's
   status in `values` as well as on top; with step 1's keys and colours. test:rules 1163/0; the deploy asked.
4. **The app reads the six as data, and Founder's paths go** (after step 3's deploy, done 2026-12-30), in five parts:
   1. **The six read from their file** (D-540; **built 2026-12-30**): `packs/founder.ts` builds them from
      founder.types.json through ownTypeDef (`founderPack()`, when first asked), adding only where their cards keep
      values today; their panels and faces as any type made from data (shown on a port, all taken by the user); the
      panel draws every type's fields one way; a like type takes its model's worked-out link sections. The code's six
      are gone; `matchedListOf` and `TESTED_STAGE` live in ownTypes.ts.
   2. **A tested card's status in `values`** (**built 2026-12-30**): one of its fields, read from `values`, else from the
      top (a workspace not moved yet), written to `values` with the top one taken away in the same write (ops/firestore's
      door). Only what step 5's move needs: the six's cards still pass through the old collections' shape in ops
      (cardMove.ts), which 4.5 takes away with `fixed`, `collection` and the title and notes keys.
   3. **From the workspace**, in two:
      - a. (**built 2026-12-31**) installing Test an idea (in Bundles, a new workspace's tile, the ticks) writes the six
        as `cardTypes/{customer…}` as their file has them, `bundle: 'founder'`, where the workspace hasn't them
        (`appTypeWrites`); the registry asks a workspace's list first for each of the six (`sixHere`), else the file,
        and never counts them among its own (`ownTypes()`, `ownOnly`: the type limit, the names taken, the retype list).
        The rules took all six whole as they stand (test:rules 1169/0, nothing to deploy).
      - b. (**built 2026-12-31**, the user's pick) Bundles changes their words and look (name, plural, meaning,
        colour, sign, wide cards; update_card_type refuses the rest for them until 4.5); one a workspace hasn't written
        yet is written whole from its file on its first change. Their fields and what they can do read below, said to
        change later; no `put back` for them yet (their file is not a bundle file's `types`).
   4. **A competitor's rows' matches** read from `ours`, else from `comparisons`, and written to `ours`. (**Built
      2026-12-31**: each row says its match as read (`featureRowsFrom`), the readers ask it; matching writes the row and
      takes an old comparison's match off, its scores kept; several of theirs may match one of ours; a card deleted or
      merged takes its rows' matches with it; import and export carry it; the rules take `ours` on a feature row, which
      needs a deploy before the push. A `matched by` row lost with 4.1 is back, for any type.)
   5. **What is left goes:** the six's cards written and read as any card's (no old collections' shape in ops), `fixed`,
      `collection`, the title and notes keys, `app`, `uses` as the six's switch, the Founder-only words in Bundles and the map.
      check:bundle and measure:loads before and after. In three (2026-12-31):
      - a. (**built 2026-12-31**) **Ops write the six as any card:** every op writes `cards/{id}` with `title`, `body` and `values` (the own
        types' path, `ownCardSet`), never `customers/`…; the ops' doc store (`toDocs`, what validate and project read)
        holds the six in `cards` as they are kept; the door converts nothing for them. In memory a card of the six
        keeps its fields at the top as read today (`fromCardsDoc`), so the screens don't change.
      - b. (**built 2026-12-31**: an export keeps every card in `cards`, an older file's six read into it; what still asks
        "one of Test an idea's six?" asks `isSixId`, a card's field is read through `cardField`) **Their old shape goes from the model:** reading the old collections (live is moved since D-499 step 2.8),
        `CARD_COLLECTION`, `TYPE_OF_COLLECTION`, `fixed`, `collection`, `titleKey`, `notesKey`; a v1 import still
        converts through `toCardsDoc`.
      - c. **The switch and the words:** `uses` stops switching the six (the installed record does), `app` goes from the
        bundle file, Bundles and the map say no Founder-only words. (**Built 2026-12-31:** a workspace shows each of
        the six it holds as a type (what installing writes, read with the first things, not the record, which comes
        after) or has cards of; `uses` only for a workspace not moved yet, until step 5. The six's own file says whose
        they are (`sixOf`), so founder.json lists none. The `+` menu's heads and the map name a type's bundle as
        Bundles does (`Test an idea`, `Build and ship`…, model/uses.ts' `bundleName`); `delete_card_type` refuses one
        of the six, which go only with their bundle. check:bundle on a clean copy: nothing grew.)
5. **The move** (scripts/move-six.mjs, admin SDK), after step 4 is live: per workspace, Test an idea's record and the
   six's type docs where it tests an idea or has their cards; a tested card's top `validation` into `values`; a
   competitor's rows' matches from `comparisons` to `ours`. Idempotent; a dry run that counts, the emulators, a copy,
   then live, each asked; `--back` undoes it. Then the rules' old halves go (`packType`/`packValues`, a status on top,
   the comparisons' match), and the file fallback of step 4. (**Script built 2026-12-31**, tested on the emulators,
   `npm run test:move-six` 9/9: a workspace that tests an idea gets the record and all six, one that doesn't only the
   types it has cards of; a status already in `values` wins over the top one, as the app reads it; a row's own `ours`
   wins over its comparison's; a comparison's match to no row goes; each write only if its doc is as read; a journal
   per run that `--back` undoes, leaving a doc changed since as it is. **Dry run on live 2027-01-01:** 19 workspaces, 0
   failed: 17 get the record and the six (102 types), 95 statuses, 166 rows' matches; 85 comparisons in one workspace
   named a row the app shows matched to another of ours (`other match`, taken away: the user's call, the journal keeps
   them). **On a copy of live on the emulators** (7916 docs): moved, the app reads every card and row the same, a
   second run finds nothing, the journal undone gives every doc back. **Moved on live 2027-01-01** (run by the user,
   signed in as the Firebase CLI's login): 18 workspaces at once, the one someone was in a minute later; 19 done, 0
   failed; journals in .demo/move-six/ (local, not in git). **Then the old halves went** (2027-01-01; a read-only count
   on live first: no status on top anywhere, a feature's or package's either, no comparison's match, every card of the
   six with its type doc): firestore.rules takes the six's cards as any type's (`sixType`, values loose and the app's
   to check, D-499 §10's trade accepted; no status on top; a comparison names no row); the app reads a status only
   from `values`, a row's match only from `ours`, and shows one of the six only where the workspace holds it or has
   its cards (`sixShown`: no `uses` fallback). An import writes the six and their record where the file tests an idea
   (an older file's status and matches read the new way); the made-up world plants them so. Left: the file fallback of
   step 4 (the gallery and lessons reading the six from the file), and what still tells the six apart (asked).)

**Phase 5, later, its own plan:** §6.

## 9. Picked (the user, 2026-12-25)

1. Bundles opens beside the canvas first; `⤢` makes it the page.
2. The overview is the map.
