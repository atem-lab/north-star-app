# Cards that contain and count (D-536)

_Agreed and built 2026-12-23 (the user: "önerdiğin yönde ilerleyelim", after `.demo/card-depth/`). The research behind it, two
rounds of eight agents: [card-depth.md](card-depth.md). This page is what we build and in what order._

## What holds after this

- **Depth comes from abilities, not from more types.** A card *contains* (parts, members, a list, progress from what
  is inside) and *counts* (facts worked out from what is linked to it or inside it, each number opening the cards
  behind it), and knows its **stage** and for how long.
- **Every ability is open to anyone making a type or a bundle.** An accelerator making its own bundle gets every switch
  our Product, Research and Sales bundles use; nothing is ours alone. No ability ships without four things: how it is
  stored on a type, its switch in a type's pane (Bundles, since the card types window went), the agent's words for it, and its lesson (a parity test holds
  this). The Founder six move onto the same abilities later; until then a test keeps them from drifting further.
- **One truth: every value is set, worked out or suggested, never two at once.**
  - *Set*: stored once on the card, shown in every view. A deck drop, a panel edit and an accepted agent proposal are
    sets. A count never overwrites a set value.
  - *Worked out*: computed when read, from links, members, parts, evidence or rows. Never stored, always current
    everywhere, follows undo. A deck refuses a drop on a worked-out value and says why.
  - *Suggested*: shown beside a set value when a worked-out one disagrees; one press sets it.
- **What may write other cards:** only an *offer* on entering a stage (later, its own step): always previewed, each card
  untickable, one batch and one undo step, never starting another. Along links a change *flags* (a lamp), it never changes
  another card's status. Constraints warn, never block.
- **No** formulas or rule builders, no rule that writes a status, no blocking validators, no two-way sync with outside
  tools, no free face layouts, no values the AI sets by itself.
- **The user's answers to the open questions (taking the recommendations):** offers always previewed; person fields
  after their privacy rule; one currency per workspace; bundles shared by a link first, a public gallery later; an
  accelerator sees nothing of its founders' workspaces unless their owners opt in, decided on its own later; the
  server works out only stage times and dates for "Waiting for you" at first.

## The first part, step by step (each committed when its checks pass)

1. **A stage with meanings.** On any own type, one choice field may be *its stage*; each of its values has a meaning:
   `todo` (not started), `going`, `done` (done well) or `stopped`. When a card's stage value changes, `stageAt` is kept
   on the card (a rules change). The face says the stage and how long (`proposal · 12d`); counts, a deck's finished
   column and the agent read meanings, whatever the bundle calls them. The six's own stages (a feature's status, a
   problem's validation) get their meanings in code. Window: a field's `its stage` switch and a meaning per value.
2. **Date and money fields.** Two field kinds for own types: a date (kept as `YYYY-MM-DD`, said as `in 3 wks` / `2d ago`
   on the face) and money (a number in the workspace's one currency, set in Settings → general, `€` by default; summed by
   decks). Rules: none new for the type (kinds are read by the app); values stay loose.
3. **Counted facts.** A type says up to three facts, each a closed sentence from menus: *count*, *sum of a money or
   number field*, or *done of all*, over the cards *linked to it by a kind* (and of a type), *its members*, *its parts*
   or *its list's rows*, optionally *not done* (by stage meaning). Worked out when read (with `factsOf`), nothing stored.
   On the face as a line of numbers; a press on a number lists the cards behind it. Window: a `what it counts` section
   with the live card answering. Stored on the type as `counts` (named, not checked by the rules, as `holds` is).
4. **Contains, for every type.** Parts (`part-of`, a tree folded inside, D-226) become a switch for own types as holding
   is (D-531); progress worked out from what is inside (members, parts or rows, by stage meaning): `3/5 done` and a thin
   bar on the face, said as a fact.
5. **The bundles ship theirs.** Product, Research and Sales types get stage meanings and facts filled in (a feature's
   requests and their accounts, an account's open deals and their worth, a release's done of all and open bugs, an
   objection's deals and their worth, a finding's sources); their typed `asked by`/`heard` fields hidden where a count
   now says it. Brought-in copies update only when brought in again.
6. **The agent.** `get` and the map show facts and stages labelled *worked out*; `create_card_type` and
   `update_card_type` take a stage, facts, parts and the new kinds; its prompt says what each means.
7. **Parity and the six.** A test that every ability has its stored form, switch, agent words and lesson; a round-trip
   test that a bundle type written as a stored doc reads back with every ability.
8. **Taught and recorded.** Lessons (the card types window's pages, a card's face), what's new, flows, situations in
   Pazar's world, docs (card-types.md, bundles.md, PRODUCT.md), D-536 built; measure:loads before and after (facts over
   links read an edges-by-card index, memoised, D-287).

## Built

- **Step 1** (2026-12-23): `src/model/stage.ts`; a type's `stage` (`{ key, means }`, only meanings that differ from their
  place's), the six's in code (a feature's status, a tested card's validation), an own tested type with none said reads
  its status; `stageAt` on a card written by `update_card` when its stage value changes; the face's head the stage with
  `· 12d` while under way (a stage with nothing else by the badge stands there, not again as a row); the window's `its
  stage` tick under a choice field and a meaning per value; `update_card_type`'s `stage` (kept through renames and drops of
  its field); copies, kept types and imports carry it (`cleanCardType`); rules: `stage` on a type, `stageAt` a number
  on a card (test:rules 1118/0; **not deployed**). Not yet: a deck's finished column by meaning (with counts, step 3).

- **Step 2** (2026-12-23): `src/model/values.ts`; own types' `date` (kept `YYYY-MM-DD`, typed that way or as
  `15.3.2027`, said `today`, `in 5d`, `3w ago`, then its day) and `money` (a number, typed with or without its sign or
  code, said `€1,200`, `€18K` in the workspace's currency) on faces, tables and the panel; turns number ↔ money, date →
  text; the workspace's `currency` (ten, `EUR` until set) in Settings → general, its rule held to the app's list
  (sameLists); a stage by the badge takes no face row's room; the window's live card says its facts. test:rules
  1120/0, **not deployed**. Not yet: a date picked from a calendar (typed for now, the kit has no date field); the
  currency in an export.

- **Step 3** (2026-12-23): `src/model/counts.ts`; a type's `counts` (at most three: `count`, `sum` of a number or money
  field, `done` of all; over `linked` (by a kind, of a type), `members`, `parts` or `rows`; `open` leaves out done and
  stopped by stage; `words` or made from the rest), worked out in `factsOf` over every card of the workspace (read only
  while a type here counts), on the card's foot (`2 open deals  €20K in play`), a number pressed lists the cards
  behind it (`CountList`, the right-click's look) and one picked opens; the window's `what it counts` (a sentence from
  menus, its words typed over); `update_card_type`'s `counts`, checked against the workspace's types and fields;
  copies carry it; rules: `counts` named on a type (test:rules 1121/0, **not deployed**); tests/flows/card-depth.flow.mjs.
  Not yet: a sum whose field is later dropped says 0 until the count is changed; a deck's finished column by meaning.

- **Step 4** (2026-12-23): own types' `parts` (`has parts` in the window, `create_card_type`/`update_card_type`'s
  `parts`): `part of` links between cards of the type fold inside as a tree, as the six's parts do (D-226), and the
  panel offers `part of a …`; progress worked out from what a card holds or its parts, done of all by their stage
  (stopped left out), as cells on the face's foot (`▮▯ 1/2`), only when they have a stage and no count says it. A
  workspace's own types only for now: the six's packages keep their rating until they move onto the same abilities.
  Rules: `parts` named on a type (test:rules 1122/0, **not deployed**).

- **Step 5** (2026-12-23): the bundles' types say their stage and counts (src/model/packs/more.ts): a bug's, a
  release's and a question's `state`, a deal's `stage` (won done, lost stopped) and its worth as money; a request counts
  the customers asking (its typed `asked by` moved to the panel), a release its open bugs (and its progress from what it
  holds), a question its findings, a finding its sources, an account its open deals and what they're worth, an
  objection its deals and what is at stake (its typed `heard` moved to the panel). A test holds every count and stage
  whole. A copy brought in before keeps what it had until brought in again. Not yet: a feature counting its requests
  (the six move onto the abilities later).

- **Step 6** (2026-12-23): the map says a made type's stage (each value's meaning), what it counts (`counts, worked
  out, never set: open deals (count over linked of ct-deal, open only)`) and its parts; a card's line its stage, what it
  means and for how long (`proposal (under way, 12d)`), money exact with its currency (`Worth 18000 EUR`) and `worked
  out, never set: 2 open deals, 1/3 inside done`; `create_card_type` takes `stage` (by its field's label), `counts` and
  `parts`, `update_card_type` `counts` and `parts`, checked as the window's are; the preview says `has parts`, `its stage
  …`, `counts …`. The system prompt is at its 4k budget, so the words live in the map's lines and the tools' args, not
  in it. Not yet: the agent on the server reads the workspace's currency (EUR until then); runs on a real model.

- **Step 7** (2026-12-23): tests/unit/abilityParity.test.ts: every ability (holds, parts, plan, tested, role, list,
  stage, counts, links) has its stored form (kept by the cleaner), its switch in a type's pane (Bundles, since the card types window went), the agent's
  args and its lesson's words; every bundle type written as a stored doc reads back with the same abilities, fields,
  stage, counts, lists, links and face.
- **Step 8** (2026-12-23): `card-types` lesson v9 (a page `Where they are, what they count`, its scene
  `card-type-count`; `Plan, test, compare` one page, so it stays at eight); what's new `Cards that count`; the flow
  card-depth; card-types.md §3.3 and §4.1, bundles.md, PRODUCT.md; D-536 built. Not run: measure:loads (the emulators'
  port is taken); a situation of its own.

## Next, after the first part is in use (each its own plan, asked first)

- Offers on entering a stage (lost → why? → an objection; a release out → mark its features shipped), previewed.
- A target and readings over time, compared with last time.
- A saved question as a card ("deals stalled 14 days"), at most three conditions, all must hold.
- Owner and person fields (members only), after their privacy rule.
- Scored by several (a rubric, each alone, average and spread).
- A page inside a card.
- Later: check-ins and repeats (a clock on the server), sign-off, expiry, contents as a lens, mirrors to a program,
  forms, votes and timers, a kind of (inheritance, replacing `role`), the Founder six rebuilt on the abilities.
