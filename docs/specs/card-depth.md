# Cards with depth: research and recommendation (2026-12-23, not decided)

Eight agents, asked by the user (2026-12-23): what gives card types real depth, beyond a name and fields. Nothing here is decided or built; the decision comes with the user.

## The recommendation (critic and synthesis)

CRITIQUE AND RECOMMENDATION: card types with depth (no files edited)

== Part 1. A hard look at the three proposals ==

**flows-first (five finished stories)**
- What people would use every week:
  - Counted facts on the face: `asked by 14 · €60k`, `2 open · €30k`.
  - A deal that says `stalled 9 days` and shows up in "Waiting for you".
  - A lost deal that asks "why?" and makes an Objection.
  - Quote → evidence, with the clip one press away.
  These match what the market praises (depth that comes to you) and real weekly rituals: Friday review, Monday calls, planning.
- Gimmicks or weak spots:
  - The Test card's "locked" pass line fights undo and how people really work. Better: the line can still change, but a change after `running` is written in the card's history, and the face says `line moved after start`.
  - "Tell these 9 people" needs Requests to point at real people or accounts. Today they hold a typed number, so the story has nothing to stand on until counted facts exist.
- Too costly: five stories cut across rules, media, the glance server and the agent at once. They are good targets but too many for one push.
- **Verdict:** the best frame. Build only what a finished story needs.

**primitives-first (five parts, one card)**
- What people would use: the same parts, sums and stages, so the value is the same.
- The danger is that its sum sentence becomes a formula language in disguise. [count|sum|share|latest] × [field] × [5 sources] × [where] × [against] is a builder. That is the Notion and Airtable "relations trap" the research warns about, and someone making their own type would face it in the window.
- Rewriting the Founder six as presets is a big refactor with regression risk, and users would see no gain now. Do it only after the format is proven on bundle types.
- A person field brings up members, invites and privacy. It is not free.
- **Verdict:** right as the architecture underneath, wrong as the way in. People should meet finished bundle types, not menus.

**living-cards (cards that are fed)**
- What people would use: the strongest "can't do this in Miro" moment, pressing `5 people` and hearing them. Also a source dropped on a card, and why a status changed.
- Too costly or risky:
  - Renaming evidence to "pieces" means a data move, rules and lessons, all for a word. `evidence.ts` already has `docId` and `t`, so just widen who can receive evidence.
  - "The agent sorts a call into 9 cards across bundles" leans on paid model quality the agent bug list says is not there yet. Make it the third step, not the first.
  - Counting "distinct people" needs every quote linked to a person card. Few people will keep that up, so count distinct sources (interviews, deals) instead.
- **Verdict:** keep its heart (evidence with a source, on more types) and drop the rename and the agent-first order.

**What all three agree on, and the research backs:** numbers counted from links, a stage that knows time, evidence that keeps its source, warn and never block, no formulas or automations.

== Part 2. The recommendation ==

**1. The core idea**
A North Star card counts what is linked to it, knows where it stands and for how long, and keeps the source of every claim. Each bundle ships its types with this already built in. A Miro sticky is ink; our card is a small object that says something it worked out, and opens to the proof.

**2. What to build, in order**

1. **Counted facts on the face, with the cards behind each number.**
   - Each bundle type ships up to 3 facts: a count, a sum or the latest value, over cards on one link kind or over its members, with an optional "not in stage X".
   - They are worked out when read, like `factsOf`. Nothing is stored and no rules change.
   - A press on a number lists the cards behind it.
   - Flow: Mia's planning meeting. The feature reads `asked by 14 · 3 accounts · would unblock €60k`, and a press shows the requests in the customers' own words.
   - Moment of value: the meeting argues over one number, not opinions.
   - Own types get the same thing later, as one sentence with fixed menus and no "where" builder.
2. **Evidence from a source, on more types.**
   - "Takes evidence" becomes an ability any type can have: Finding, Request, Objection, Question.
   - An Interview card holds its recording (media M3/M4), and a line from it is dragged onto a card as evidence for or against, with its moment kept.
   - Counted facts then read evidence too: a Finding shows `seen in 5 interviews · newest 2d`.
   - Flow: Selin drops a quote on her problem, `testing +5 −1`, and a press plays the 12 seconds.
   - Moment of value: the proof is one press away.
3. **A stage that knows time, and a date that wakes.**
   - A `date` field kind for own types.
   - One choice field marked "the stage", with `stageAt` stored (a rules change).
   - Two built-in lamps only: "in this stage over N days" and "date passed". Both feed "Waiting for you" and the agent's morning note, and the glance server works them out.
   - Flow: Deniz on Monday. The three stalled deals are at the top.
   - Moment of value: the pipeline tells the truth without anyone keeping it.
4. **An ask on move, plus one "make linked" verb.**
   - Moving to an end stage can ask for one thing:
     - lost → why? (make or pick an Objection)
     - won → what we promised (Requests)
     - Test read → log as evidence on the idea
     - Release out → "2 bugs open, ship anyway?"
   - It warns or offers, never blocks. Each is one undo step.
   - Moment of value: the learning reaches the product side with no extra step.
5. **Later: a door into the card.** A lens filtered to the card: an Account's deals as a pipeline, a Release's members as a checklist, an Interview as player plus lines. Only once 1–4 are in use.

The agent reads facts, stages and lamps through `get`. That gives a general `/review` ("3 deals stalled, 1 release blocked") at almost no cost, still proposals only.

**3. How each bundle changes**

- **Founder:**
  - The behaviour stays as it is. Its code is not rewritten now.
  - Add an optional **Test** card: what it tests (a must link), the metric, the pass line, the end date; stages planned → running → read; at `read` it offers "log as evidence".
  - A problem gets `heard in N interviews` once Research's Interview exists.
- **Product:**
  - Request: the typed `asked-by` is hidden. A feature counts its requests and their accounts.
  - Bug: severity plus a stage. A feature shows `2 open bugs`.
  - Release: `7/9 done · 2 open bugs`, a date field, and the ask on `out`.
  - Metric: latest vs target as a bar, with readings as rows by paste, and a date that wakes ("check activation on 12 Jan").
- **Research:**
  - Interview: holds its recording; its lines become evidence; stages planned → done → made sense of, with the lamp "done 3 days, nothing taken".
  - Finding: "how sure" is counted from its evidence's sources.
  - Question: shows `3 findings · 1 strong` and *suggests* "looks answered". It never moves itself.
  - Source: its address becomes a link card, so M5's pictures apply.
- **Sales:**
  - Deal: stage plus `stageAt`, a next-step date that wakes, lost → Objection, won → Requests. The deck's columns sum worth.
  - Account: `2 open · €30k · last touch 12d`.
  - Objection: `lost 4 deals · €60k`. A linked feature shows `would unblock €60k`.

**4. What we do NOT do, and why**
- **No formulas, AND/OR rules, rules that fire rules, or automations people build.** The market's top complaint: they are hard to set up and they break.
- **No status that moves by itself.** Counts suggest; a person or an accepted proposal sets it. Trust and undo stay simple.
- **No stage that blocks.** It warns only. A tool that refuses gets worked around.
- **No timers that write.** Lamps only *say* things.
- **No nested canvases inside cards.** No real flow needs them yet.
- **No custom face layouts.** CardFace stays one look; a type picks its headline and its lamp.
- **No renaming evidence to "pieces".** It costs a data move for a word.
- **No Jira or CRM sync.** Miro's app cards show a shallow sync is worse than none.
- **No network numbers** (centrality and the like).
- **No Founder rewrite as presets yet.** Do it after the format has held up on twelve bundle types. That is also the honest answer to the "Founder like the other bundles" todo: later, by the same parts.
- **No free signal editor.** Only the two built-in lamps.

**5. A first slice for about a week**

What to build:
- Counted facts for the bundle types, built in. No rules change, since nothing new is stored:
  - Feature: requests linked to it, their accounts, and the sum of worth of lost deals through linked Objections.
  - Account: open deals and their worth.
  - Release: members done of all, and open bugs among them.
  - Objection: deals linked and their worth.
  - Finding: its sources.
- A press on any counted number opens the list of cards behind it.
- Request's `asked-by` and Objection's `heard` are hidden, not deleted.

What goes with it, by the project's rules:
- a D-number
- card-types.md and bundles.md
- gallery states of the faces
- a lesson bump
- a flow (`check:flows`)
- a situation in Pazar's world with Sales and Product cards linked
- the agent's `get` showing the facts

How we'd know it works:
1. The user runs two real rituals on a seeded workspace, a Friday product review and a Monday pipeline look, from the faces alone, without opening panels to count.
2. In each, a number on a face changes a choice or starts a talk ("would unblock €60k").
3. People press the numbers, and what they see behind them matches.
4. Nobody asks for a formula.

If the faces still "say nothing" to the user, stop before stages and rethink which facts each type shows.

**6. Open questions for the product's maker**
1. The typed "asked by" and "heard" fields: hide them, delete them, or keep them beside the counted ones?
2. Should a status or stage ever move by itself, or always only be suggested? (Recommended: suggest only.)
3. Which story first after the slice: Research (interview → evidence) or Sales (stalled deals and lost → objection)?
4. Is **Test** a new Founder type, or an ability ("can be run as a test") any type can have?
5. Date fields for own types now. Person fields too, or later because of the privacy questions?
6. Money: one currency per workspace, or a unit per field?
7. Is the server cost of working out lamps for "Waiting for you" acceptable, or should lamps live only in the open workspace at first?
8. When should the Founder six move onto the same parts: after the slice, or after all four steps?
9. For people making their own types: do they get the fact sentence in the window, or only bundle types and `describe it` (the agent switches parts on)?

## The three proposals

### flows-first

**Direction: five finished stories, built in by default**

The idea in one line: don't give people a toolbox for building depth. Ship five flows that finish inside the app, and build only the parts those flows need. Each part is built in to the bundle types that need it. An own type gets the same parts later, as menu picks.

The market research says the same thing from both sides. People praise depth that comes to them: numbers worked out for them, stages that mean something, cards filled from a source. They leave over depth they have to build themselves: formulas, automations, relation webs. Today the only depth is the Founder roles. So bundles should arrive with their behaviour already made, in a set of shared parts that the Founder six then move onto as well. That also settles the open todo "Founder like the other bundles".

**The five stories (what a person would tell a friend)**

**1. "I dropped a quote on the problem and it turned validated."** (Founder plus Research)
- Selin records a call in the app, or drops the recording on the canvas. Its lines are already written out (D-521).
- The Interview card holds that recording. In its panel the lines are listed. She marks one as a quote and drags it onto "month-end reconciliation hurts". It lands as evidence (supports or contradicts), keeping its source and its moment.
- The problem's face goes from `testing +4 −1` to `testing +5 −1`. Its status moves by the rule that already exists.
- A press on that evidence plays the 12 seconds where the person said it.
- The Interview's face says what came out of it: `3 quotes → 2 problems`. If nothing came out it says `nothing taken yet`.
- What is built: the Interview type gets an inside (its recording). Its Quote rows get one action, **becomes evidence on**, which can target any card that can be tested. Evidence gets a `from` that points to a document and a moment. All the pieces exist; they are not joined yet.

**2. "The test said no, and nobody could move the line after."**
- A new **Test** type in Founder, built in.
  - It must link to the idea or problem it tests.
  - It has a metric, a pass line and an end date.
  - Its stages are `planned → running → read`.
- Moving it to `running` asks for the pass line once, then the line locks.
- When a result is typed in, the face reads `failed: 4% of 10%`.
- At `read` the card offers one press: `log as evidence on <idea>`. The idea moves, as one undo step.
- When the end date passes and the Test is still running, it lands in "Waiting for you".
- Moving to `running` already starts a stage clock, so "running 3 weeks" needs no extra work.
- This turns today's `+ test it → log what it taught` into a real object.

**3. "The feature shows who asked, and how much money is behind it."** (Product plus Sales)
- Mia links feedback (Requests) to a feature with one drag each.
- Deniz loses a deal. The deal asks `why?` and makes or picks an Objection, linked to it.
- The feature's face reads `asked by 14 · 3 accounts · would unblock €60k`.
- Each number opens a list of the cards behind it, with the customers' own words.
- What is built: **counted facts**. A type names up to 3 facts, each a sentence picked from menus: count, sum or "latest" of a field, over the cards on a named link kind, or over the cards it holds.
  - Request's typed "asked by" field and Objection's "heard: often" field are deleted. They are counted instead.
  - The facts are worked out when read, the way `factsOf` works today. Nothing new is stored.

**4. "Monday morning, the three deals I must call are at the top."** (Sales)
- A Deal gets a **date that wakes** (its next step's due day) and a stage clock.
- When the date has passed, or the deal has sat in one stage over 21 days, its face shows a red lamp and `stalled 9 days`. It appears in "Waiting for you" and in the agent's morning note (D-535).
- Moving to `won` or `lost` asks one thing:
  - lost asks for the objection (story 3);
  - won asks for "what we promised", which makes Request cards linked to features.
- The pipeline deck by stage already exists. It gains a sum of worth for each column.
- The Account's face reads `2 open · €30k · last touch 12 days`.

**5. "We shipped, and the app gave me the list of people to tell."** (Product)
- A Release already holds its features and bugs (D-531).
- It gets counted facts: `7/9 done · 2 bugs open`.
- It gets one **ask on move** to `out`: "2 bugs still open, ship anyway?". This is a warning, never a block.
- Once it is `out`, its panel lists everyone who asked for what it holds: requests → people and accounts, each with where it came from.
- One press, `write the notes`, has the agent draft a document from it. That is a proposal, as always.

**What gets built: five parts and nothing more** (ranked by value to people against cost)

1. **Counted facts on the face** (stories 3, 4, 5, and nearly every type). High value, low cost: `factsOf` already does this for the six. Adds a type field `facts[]`, a sentence picker in the window, and one face slot for the headline. No rules change, since nothing new is stored on cards.
2. **Becomes evidence, with its source moment** (stories 1 and 2). The highest-value moment, at medium cost: an evidence row gets a `from: {doc, at}`, the panel's line list gets a drag target, and the Founder skill `/learn` learns to read an Interview card. Needs a rules change.
3. **A date that wakes, and a stage clock** (stories 2 and 4). High value, medium cost: a `date` field kind, plus `stageAt` on the card (a rules change). The glance server works out "stalled" and "date passed" for "Waiting for you". The server work is the cost.
4. **An ask on move** (stories 2, 3, 4, 5). Each stage can ask for one of three things: a field filled, a link of kind X, or a card made and linked. It warns or offers; it never blocks, except the Test's pass-line lock. Low cost: decks and the panel already set the stage.
5. **One verb per type**, its own button: `log as evidence`, `why lost?`, `write the notes`, `plan 3 interviews`. These are fixed verbs reused across types, and an own type picks from that same list. Low cost each.

The Founder six move onto parts 1 to 4, so they stop being special code. The agent reads the same parts, so it knows a Deal's flow and not only its meaning text. That gives a `/pipeline` and a `/synthesise` almost for free.

**Who changes**
- Founder gains **Test**.
- Research: Interview gets an inside (its recording) and its quotes gain becomes-evidence. A Finding's "how sure" becomes a counted fact (`5 of 8 people, 2 segments`). A Question's state is counted from its findings.
- Product: Request gets counted facts, Release gets facts plus its ask on `out`, Metric gets a date that wakes ("check on 12 Jan: was 9 min").
- Sales: Deal gets a date, a clock, asks and a summed deck. Account gets facts. Objection gets a count and €.
- Own types get every part as menu picks, all off by default. The caps are 3 facts, 1 stage field, 1 date that wakes, and 2 verbs.

**The 2 or 3 things that make someone say "I can't do this in Miro or Notion"**
1. **A real person's words move a decision, and the proof is one press away.** A quote from a recording lands on a problem, the status moves, and the clip plays from the card. Miro loses the source the moment a sticky moves. Notion can't play the moment or move a status from it.
2. **Sales and product weigh things on the same card.** `would unblock €60k` on a feature, counted from lost deals' objections, beside `asked by 14`. Doing this means joining a CRM, Productboard and a whiteboard, and no single tool covers all four use cases.
3. **The card judges itself.** A test whose line is locked says `failed`. A deal says `stalled 9 days` and comes to you on Monday. A whiteboard can't count or wake up. A database can, but only after you have built the formulas yourself.

**Cut, as gimmicks or as the "relations trap"**
- Formulas, AND/OR rules, rules that trigger other rules, and automations people build themselves.
- A "plane inside a card" (nested canvases): it looks deep but nobody's flow needs it yet.
- A free signal editor. Only the two built-in signals stay: stalled and date passed.
- Network numbers such as centrality, and colours driven by data.
- A timeline of every status change: evidence already carries its date, and that is enough for a pivot review.
- Jira or CRM sync: Miro shows that a shallow sync is a net negative.
- Custom face layouts: CardFace stays one look; a type only picks its headline and its lamp.
- Templates sold as depth.

**Order:** part 1 (facts) → part 2 with story 1 → part 3 with story 4 → part 4 with stories 2 and 5 → part 5. Each step finishes at least one story end to end, so it can be tried with the user before the next step. All of it is a new decision (a D-number) and a spec update to card-types.md; nothing here is agreed yet.

I edited no files. This proposal stands on the four colleagues' research.


### primitives-first

DIRECTION: "Five parts, one card" — every type, the Founder six included, is built from the same five composable parts, all picked from menus, none of them formulas. A Founder card stops being special code and becomes the first, richest user of the parts. A person's own type gets exactly the same power.

Files read: /Users/atahankilic/Documents/north-star/src/model/ownTypes.ts (abilities today: holds, plan, tested, role, one `rows` list; `toType()` maps them onto the face and panel), plus the four reports. The spec currently rules out formulas (docs/specs/card-types.md, line 107 "later, if asked", and §11). Part 2 below is the user's "if asked". Nothing was edited.

== The minimal set (ranked by value to people vs cost) ==

1. SUMS: numbers worked out from what's under or linked to the card, shown on the face. Highest value, low cost.
- How it's set: a sentence built from three menus. [count | sum | share | latest] of [field | stage] over [its rows | its members | cards linked by X | its evidence | its tasks], with an optional "where stage is not lost" and an optional "against a field" (which makes it a bar).
- At most 3 per type. One of them can be the face's headline, shown even when zoomed far out.
- Worked out when read, never stored, as `factsOf` does today. So no rules change and no data move.
- Examples: Account "2 open deals · €30k"; Feature "asked by 14 · €48k"; Release "7/9 done · 2 blocking"; Question "3 findings".
- The Founder roll-ups (confidence, `testing +2 −1`, "N solve it") are rewritten as presets of this part. That also closes the "Founder like the other bundles" todo.

2. STAGES: a lifecycle that knows time and asks before moving on. High value, medium cost.
- One choice field is marked "the stage". Its values are in order, and some are marked as ends (won/lost, out, answered).
- The card stores when it entered each stage (`stageAt`). That is a rules change, and it gives a stage history in the panel: "invalidated 12 Nov ← 4 interviews".
- Each stage can have one exit check, picked from a list: a field filled, a link of kind X, at least N rows/members/evidence, its tasks done. An unmet check warns ("can't call it out: 1 blocking bug") but never blocks.
- One date field can be "wakes on". Past that date, or after N days in one stage, the card shows a magenta lamp ("stalled 9 days") and lands in Waiting for you and the agent's morning note.
- An end stage can ask one thing. A lost deal asks "why?" and that makes or links an Objection.
- The existing `tested` status is just a stage field with evidence as its check.
- This needs two new own-field kinds: date and person. Without them nothing reaches the timeline or "given to".

3. SOURCE → EVIDENCE: a row or quote that keeps where it came from and is sent as proof. Highest "wow", medium cost, mostly wiring parts we already have.
- Any type's inside can hold media (a recording, a link, a picture, D-519/D-521/D-526) next to its rows.
- A highlighted transcript line or pin becomes a row that points back to its moment.
- One action, "send as evidence to…", drops it for or against a tested card on a linked port. The problem's status and confidence then move, as one undo step.
- Opening the receiving card plays its clips one after another.
- The research bundle (Interview → Finding → Question) and Founder's `/learn` become one flow.

4. VERBS: the type's own 1–3 buttons, each one undo step. Medium value, low cost once 1–3 exist.
- Picked from a fixed set:
  - make a linked [type], carrying [fields/rows]: a general form of `+ log what it taught`
  - move to the next stage (runs its check)
  - add tasks from a saved list
  - record or take its picture
  - ask the agent (a saved instruction, shown as a proposal)
- They appear on the spine's tool squares and in the right-click.
- Examples: lost → Objection; won → onboarding tasks; Interview → "make a Finding from this quote"; Release → "write the release notes".

5. INSIDE DOOR: one door per type that opens a card into the tool it is. Valuable but the costliest, so last.
- The door is one of the existing lenses, filtered to the card:
  - its members as a deck by stage (Account → its deals as a pipeline)
  - its rows beside its recording (Interview as a player and transcript)
  - its members as a checklist or timeline (Release)
  - its own page (D-373)
- No new view kinds are built. Focus opens the lens on the card's contents.

Ports ("one or many" on today's links) are not a separate part. They are a small setting on links, used by parts 1, 3 and 4 as "over cards linked by X".

== How the bundles change ==
- Founder: same behaviour, now as presets of the parts. Nothing is lost, and its own types can copy any of it.
- Product:
  - Request: a sum on the feature, "asked by N · €ARR via account".
  - Bug: a stage; it blocks its release.
  - Release: stages, the sums "done/all · blocking", the notes verb, a checklist door.
  - Metric: a "latest" value plus a history of rows, now against target as a bar. A feature can point to the metric it "aims at".
- Research:
  - Interview: media inside, quote → evidence, stages planned/done/made sense of, a "done, nothing learned" lamp.
  - Finding: "how sure" becomes a sum ("5 of 8 interviews").
  - Question: turns answered at N findings (the check), with a shelf-life lamp.
- Sales:
  - Deal: stages with a next date that wakes, lost → Objection.
  - Account: a sum of worth, a pipeline door.
  - Objection: a sum "lost 4 · €60k", which appears on a linked feature as "would unblock €60k".

== In the app's terms ==
- Abilities: `sums[]`, `stage {field, ends, checks, wakes}`, `verbs[]`, `inside {rows | members | media | page}`, `door`. These are new keys on the CardTypeDoc and its rules.
- Face: CardFace keeps one fixed layout. A type only chooses the headline, a lamp and the rows. 30 types still look like one family.
- Panel: a Stage section (history and check), a Sums section (each sum opens the cards behind it), and a "what's missing" list grown from D-517.
- Ops: `advance_stage`, `send_evidence`, `run_verb`. The glance function works out the wake lamps for Waiting for you.
- Agent: it reads the parts through `get`. A new `/review` skill works on any type, using its stage, sums and lamps instead of the role ("3 deals stalled, 1 release blocked"). `describe it` switches the parts on. The types window shows a live sample card with a lamp firing.

== The 2–3 "I can't do this in Miro or Notion" moments ==
1. A quote in a recording is dropped on a problem, the problem's status moves, and a press plays the 12 seconds behind it. Miro has no data. Notion has no media moments and no evidence.
2. Numbers that cross jobs on one card: a feature says "asked by 14 · would unblock €60k · 2 open bugs", from Sales, Product and Research cards on the same canvas. Each tool alone covers only one of these jobs.
3. Cards that wake up: "stalled 9 days", "did onboarding time drop? it was 9 min" in Waiting for you on the day, with nothing built by hand.

== Cut or not done (gimmicks) ==
- Formula languages, AND/OR rules, a rule that triggers a rule, timers that write. Signals only say things, and writes come only from a press or an accepted proposal.
- Stages that block instead of warn.
- A plane inside every card (nested canvases). Focus on the lens is enough.
- Network numbers (centrality).
- User-built automations ("when X, set Y").
- Two-way Jira/CRM sync for now: Miro's broken app cards show the risk.
- An agent on the canvas with no defined job.
- Many fields chosen before writing. Every part is off by default, and a type can stay "name + fields" forever.

== Build order ==
1. Sums, with Founder rewritten as presets (it proves the format and touches no data).
2. Date and person fields, stages, `stageAt`, lamps into Waiting for you.
3. Source → evidence plus "make linked" (the research and founder loop).
4. The other verbs.
5. Doors.

Each of these is a new D-number with a spec change. Part 2 changes the rules; parts 1 and 4 can do without one.


### living-cards

DIRECTION: CARDS THAT ARE FED. Depth from what flows into a card, not from how it is set up.

## The idea in one paragraph
Today only customers, problems and ideas get evidence, and every other type is a form someone types into. So turn evidence into the thing every card is made of. Call it a **piece**: one thing that was learned, with the place it came from. A piece can be a quote at a moment in a recording, a line in a Talk message, a sentence on a site's picture of one day, a number pasted from analytics, or a note typed by hand. Any type can **take pieces**. The card's face then shows facts counted from its pieces, never typed. The card keeps a **record of why it changed**. The agent's job is to sort new sources into pieces on the right cards, and it only ever proposes. A Miro sticky is ink. A North Star card is a running total of what people actually said and what the numbers actually did, and every number on it can be opened back to where it came from.

Most of this is already half there:
- `Evidence` already has `docId` and `t`, the recording and the moment in it (src/data/evidence.ts, D-521).
- Recordings can already be written out into lines.
- Site pictures are kept by day (D-526).
- Talk messages can name cards (D-436).
- The agent already has `/learn`.

The work is to make these general for every type, not to invent new parts.

## What a person sees and does (three flows)
1. **Leyla (research)** drops a call recording on the Interview card for "Anna, café owner". The agent writes it out and proposes 9 pieces, one preview and one undo step:
   - 4 go on the problem "month-end reconciliation"
   - 2 go on the Finding "people don't trust bank sync"
   - 1 goes on the Objection "data migration"
   - 2 are left as quotes on the Interview

   She accepts 7. The Finding's face now reads `5 people · 3 interviews · newest 2d`. Pressing the 5 lists the quotes, and each one plays its 12 seconds.
2. **Deniz (sales)** pastes a prospect's email reply into Talk and links it to the Deal. The Objection "data migration" gets one more piece. Its face reads `heard in 4 deals · €60k`, counted from the deals its pieces came from. The feature linked to it reads `would unblock €60k`.
3. **Mia (product)** pastes this week's activation number into her Metric card, or a CSV of weeks. The face draws a small line against the target. The feature that "aims at" the metric shows `shipped 3 Dec · activation 31% → 36%`. Four weeks after a ship, "Waiting for you" asks `did activation move?` and her answer becomes a piece on the idea behind it.

## What changes, by type
- **Interview:** holds its recording or notes. Its Quotes rows become pieces, each kept at its moment. `send to…` puts a quote on any card.
- **Finding:** "how sure" becomes counted (distinct people, interviews and sources). The typed choice goes away.
- **Question:** the face shows `3 findings · 1 strong`. Its state is *suggested* from that ("looks answered"), never written by itself.
- **Request / Objection:** "asked by" and "heard" become counted from pieces and the links they came through (people, accounts, deals). The typed numbers go away.
- **Metric:** readings are pieces of kind `number` with a date. The face shows the latest value against the target and a small line.
- **Competitor / Source:** a site's day-to-day change (M5) arrives as a piece: `their pricing page changed 18 Dec`.
- **Deal / Account:** emails and notes pasted or linked become pieces. The face shows `last touch 12d`, counted, not typed.
- **Founder six:** unchanged in behaviour. Their evidence simply *is* pieces, which also moves them toward "Founder like the other bundles".

## What is built, in the app's terms
1. **Pieces.** `evidence` grows into one `pieces` collection:
   - `card`, and `stance` (supports, contradicts, or none)
   - `kind` (quote, number, observation)
   - `source`, one of: `{doc, t}` | `{thread, msg}` | `{link, day}` | `{card}` | typed
   - `who` (a card, optional) and `date`

   A new ability, **takes pieces**, can be switched on for any type, and the bundle types get it on. This needs rule and cleaner changes, and a move of today's evidence.
2. **Counted facts.** A short fixed menu per type, at most 3 on the face:
   - pieces
   - distinct people
   - distinct sources
   - newest
   - for vs against
   - sum or latest of a number
   - the same counts through one link kind (`heard in N deals`, `€ sum of worth`)

   These are worked out when read, as `factsOf` is today, and never stored. No formula language.
3. **Why it changed.** Each card keeps a record of changes to its status, stage and key values, each with its cause: a piece, a person, or an accepted proposal. The panel shows it as a short timeline: `invalidated 12 Nov ← 4 interviews (Ali)`. The glance and "While you were away" can read it.
4. **The agent sorts sources.** Drop a recording, a transcript, a pasted email or a site picture on a card or a plane, and you get one proposal: pieces placed on cards, new cards only where none fits (D-499's rule). It generalises `/learn` to every type, using each type's meaning. It never runs on a timer and never writes without being asked (D-312, D-333).
5. **Freshness.** A type can set how long its pieces stay good, for example a Finding 12 months. Past that the face says `getting old`, and "Waiting for you" lists cards with nothing new in N weeks. Like signals, this only says something; it never writes.
6. **Readings in.** Paste or CSV into a Metric's readings first. One live source (analytics or Stripe) only later, read-only, and only if paste proves people use it.

## Ranked by value to real users vs cost
| # | Piece | Value | Cost |
|---|---|---|---|
| 1 | Pieces with their source, on any type (+ `send to…` from a quote, a Talk message, a site's day) | very high: the research and discovery loop | medium: a data move, rules, the panel |
| 2 | Counted facts on the face, replacing hand fields | very high: every bundle type finally says something | low-medium: grows `factsOf` |
| 3 | The agent sorting a dropped source into pieces | high: removes tagging, the main complaint about Dovetail | medium: write-out, `/learn` and previews exist |
| 4 | Why it changed (the card's record) | high for pivots, investors and teams | medium: the change log already takes `cards` |
| 5 | Metric readings by paste, follow-up after a ship | medium-high: closes build→measure | low |
| 6 | Freshness | medium | low |
| 7 | One live data source | unproven | high: wait |

## The 2–3 things people can't do in Miro or Notion
1. **Press a number on a card and hear the person who said it.** `5 people` opens five quotes, and each plays its moment in the recording. The number was counted from those quotes, not typed.
2. **Drop a call on the canvas and the right cards fill.** The quotes land on the problem, the finding and the objection, across research, product and sales, in one proposal and one undo step.
3. **A card that says why it is what it is.** `invalidated 12 Nov ← 4 interviews`. Notion shows the latest state; Miro shows nothing.

## Cut, or left out as gimmicks
- Two-way sync with a CRM, Jira or Linear. Miro's app cards show that a shallow sync is worse than none.
- Formulas, automations, or rules that fire other rules, built by the user.
- A status moved by itself. Counts *suggest*; a person or an accepted proposal sets it.
- An agent watching cards on a timer and writing. It proposes only when asked or when a source is dropped. The morning note may *say* things.
- Live analytics dashboards on a card, sentiment scores, and network numbers.
- Auto-tagging everything you upload with no card to put it on.

## Open choices for the user
- Should "pieces" replace "evidence" as a word on screen, or should evidence stay the word and gain a `none` stance?
- Should a Question or Finding ever move its state by itself? (I recommend: never; suggest only.)
- Which bundle type to build first: Interview → Finding (research), or Request → Feature (product)?

Nothing here is agreed. Each part would need a new decision and a spec, mainly docs/specs/card-types.md. This direction fits with the other directions on stages and gates: pieces are what a stage's exit check can count.



## The research

### Depth today (code)

DEPTH OF CARD TYPES TODAY: an honest map (from the code and specs; no files edited)

Sources read: src/model/cardTypes.ts, ownTypes.ts, packs/founder.ts, packs/more.ts, uses.ts, cardFacts.ts, agent/skills/index.ts and checks.ts, docs/specs/card-types.md (§3, §7, §8, §11), bundles.md, holders.md, docs/PRODUCT.md.

== 0. What every card gets, whatever its type ==
A title, notes, tags, a badge and colour, a spot on one or more planes, links to any card, comments and Talk, tasks given for it, undo, the finder. Tables, decks of cards (columns set by any choice field), matrices and plane filters can read any type's fields (phase 8). The agent reads any type's meaning, fields and links (`get`, the map), and can find cards missing a `must` link (`query missing_link`). So every type is a first-class card. But that is the floor, not depth.

What a type can add is limited to a fixed menu (cardTypes.ts TypeAbilities and ownTypes.ts CardTypeDoc):
- fields: an own type gets only `text | long | number | choice` (OWN_FIELD_KINDS). The six also have choices, link, and so on, but an own type cannot use them. No date, person, link, checkbox or file field.
- abilities: `holds` (a frame of member cards), `plan` (priority/impact/effort), `tested` (status + evidence), one `list` inside (rows with a few fields).
- `role`: like a customer, problem, competitor or idea (who/pain/rival/bet).
- `links`: expected links to other types (`must`).
card-types.md §11 rules out more on purpose: "New link kinds, formulas, required fields, field-level permissions, code or scripts in a type."

== 1. Founder (six, fixed in code): the only deep bundle ==
- Customer (role who, tested): status hypothesis→testing→validated/invalidated with evidence for and against (kind, text, source, date, link). The face reads `testing +2 −1`, with `!` when status and evidence disagree (cardFacts.ts). The FOR filter, the `for` tag on other cards, "N tagged for them" on its face. Has parts (sub-segments). Agent: `/interview` writes a Mom Test script for it, `/learn` turns pasted notes into evidence on it, `/test`, `/gaps`.
- Problem (role pain, tested): the same status and evidence. Face: "N solve it · vs M rivals · for [customer]". An expected `for` link to a customer, so one without it is flagged. Panel: solved by ideas, competed for. Matrix template problems × customers.
- Competitor (role rival): a profile (regions as a filter, price, site, audience) and a list of features inside, grouped by category. Each feature is MATCHED to one of our features (`≈ our` / `≈ theirs`), shown on the face as it grows. Face: "vs N · M features". Matrix template features × competitors. Agent `/compare`. This is the richest piece of encapsulation in the app.
- Idea (role bet, tested): status and evidence, `solves` a problem (expected), counts its features. It feeds the confidence of the features that rest on it.
- Feature (role build, plan): priority/status/impact/effort, must-haves it is judged on (scored rows in a matrix, `◇ open` white space), what it `rests on`. COMPUTED confidence: the share of its ideas and problems that are validated, broken by any invalidated one. The suggested order is impact × confidence ÷ effort as P1–P3 (priorities deck). Matched to competitors' features. Agent `/prioritize`.
- Package (role group, holds, plan): a frame round its members. Confidence comes from what it holds, the rating, and the "N ideas · M features" roll-up.
Why it is deep: the behaviour comes from ROLES wired across the app (cardFacts.ts switches on role; confidenceOf, suggestedOrder, matchedList, the FOR filter, the agent's checks and skills all ask the role). Data flows BETWEEN cards: evidence → status → confidence → priority. Tasks join in: `+ test it`, then the finished task's `+ log what it taught` becomes evidence.

== 2. Product bundle (packs/more.ts): no role, no plan, no tested ==
- Request: `asked-by` (a typed number), `from` (support/sales/interview/our own), `words`; links relates→feature, for→customer. It does nothing beyond its fields. "Asked by, how many" is typed by hand, not counted from people, accounts or interviews. Its words cannot become evidence. It does not raise a feature's priority.
- Bug: severity, state (open/being fixed/fixed), steps; relates→feature. The state is not tied to tasks or a deck (a fix task finishing does not close it). A feature does not show "3 open bugs".
- Release: holds cards (frame), `when` as text (not a date), state. The face rolls up "N features · M bugs" (the generic holds count). That is the only computed fact in this bundle. It is not on the timeline, and a release does not say "2 bugs still open, 1 feature not done".
- Metric: now, target (numbers), unit. No progress (now vs target), no history over time, no link to what moved it; a feature cannot say "aims at metric X".
Verdict: four forms. The only depth is Release's holds frame.

== 3. Research bundle ==
- Question: state open/partly/answered as a typed choice. It is NOT computed from its findings. A question with three solid findings still says "open" until someone changes it.
- Interview: who, when (text); a list of Quotes (rows with "About"); relates→question. The quotes are list rows, NOT evidence. They cannot be attached to a problem or customer, cannot support or contradict anything, and cannot come from a recording or transcript (media M4 can turn a recording's lines into evidence, but that is not wired to this card). The agent's `/learn` and `/interview` skills work on the Founder types, not on this card.
- Finding: "how sure" (a hint/seen more than once/solid) as a typed choice; it must link to a question, and depends-on interview/source. How sure is not computed from how many interviews or sources back it, and does not feed the confidence rule (it has no `tested` or role).
- Source: kind, address (TEXT, not a link or a media card), year (text). It does not open, preview or capture the page, even though the media system (links, site pictures, M5) exists.
Verdict: this bundle has the clearest built-in flow (question → interview → finding), and the app does none of it. Everything is filled in by hand.

== 4. Sales bundle ==
- Account: size, place; a list of Contacts (role, how to reach) as rows; for→customer. Contacts are not people. Nothing rolls up its deals ("2 deals open, €40k").
- Deal: stage (first call…won/lost), worth (number), next step (text); must be part-of an account. A deck of cards with columns by stage gives a pipeline, but nothing sums worth by stage or account, there is no due date on "next step", and no task is made from it.
- Objection: "heard" (once/often/almost always) as a typed choice, not counted from the deals linked to it; "our answer". It is not like a problem (no role), so it is not tested and an idea cannot `solve` it.
Verdict: forms plus links. The pipeline exists only because decks read any choice field.

== 5. Deep vs thin abilities ==
DEEP (wired across the app, computed, read by views and the agent):
- status + evidence (D-137, D-525): `!` on a clash, counts on the face, the confidence rule, test tasks → evidence, the agent's /learn and /test.
- plan + suggested order (D-271, D-523): priorities deck, P1–P3, confidence from what it rests on.
- matched list (D-164): a competitor's features ≈ ours, white space in a matrix.
- scored list (D-249): must-haves as matrix rows.
- roles who/pain/rival/bet (D-525): an own type borrows all of the above by being "like" one.
- holds (D-531): a frame, drag in and out, a roll-up count, confidence of members.
THIN:
- own fields: four kinds; values shown, sorted, filtered and nothing else; no maths (no sum, average, progress or formula); no date, so nothing reaches the timeline; no person, so nothing reaches "given to"; no link or file, so nothing reaches media.
- list inside (own): rows with fields, unfolded in a matrix. They cannot be matched (only a role 'rival' gets that) and cannot be promoted to a card or to evidence.
- `must` links: only said in the panel, and the agent's missing_link.
- bundle types: no role, no plan, no tested, no skill. The agent knows their meaning text and nothing about their flow.
- The face: at most two fields plus generic counts. No computed fact for a bundle type (cardFacts' `default:` branch: only its foot and "for …").
=> Every Product, Research and Sales type is "a name plus fields plus a few links", with Release's frame as the one exception. Depth today = the Founder roles. Bundles do not bring behaviour, only forms.

== 6. The 10 most telling gaps ==
1. An Interview card can't hold its recording or transcript and turn quotes into evidence. Its Quotes are dead rows; media M4's "lines become evidence" and the agent's /learn are not joined to it.
2. A Question's state is never computed from its Findings, and a Finding's "how sure" is never computed from the interviews or sources behind it. The research chain question→interview→finding is drawn but does nothing.
3. Bundle types have no logic of their own (no role, plan or tested). Objection is not "like a problem" (no idea can solve it, it is not tested); Request is not tested or counted. A bundle cannot say "this type behaves like X".
4. No roll-ups across links or holds for own types: an Account doesn't sum its Deals' worth, a Release doesn't say how many of its bugs are open or features done, a Feature doesn't show its open Bugs or Requests. Only the generic "N features · M bugs" count exists.
5. Counts typed by hand that should be counted: Request "asked by, how many", Objection "heard: often". Both could be the number of linked interviews, accounts or deals.
6. A Metric has no history and no progress: "now" is one number overwritten, with no now-vs-target bar, no trend, and no link that says "this feature aims at this metric". So there is no way to close the build→measure loop.
7. No date, person or link field for own types: Release "when" and Source "year" are text, Deal "next step" has no due date and no owner. Nothing reaches the timeline, tasks or "given to you"; Source can't be a real link card with its page captured (M5 exists).
8. Status changes do not flow to work: a Bug set to "being fixed" makes no task, a finished fix task does not close the Bug, a Deal's next step makes no task. Only Founder's "test it → log what it taught" joins cards and tasks.
9. The agent's skills are Founder-only (/test, /compare, /prioritize, /learn, /interview, /gaps by role). There is no "/pipeline" for Deals, no "/synthesise" for Research, no "/triage" for Bugs and Requests. For bundle types the agent only knows the meaning text and the fields.
10. A card shows nothing outside beyond two fields, and allows nothing underneath beyond its panel. No type has its own view or action (a Deal as a pipeline row, an Interview as a player with quotes, a Release as a checklist), no state rule (won/lost locks, a Bug can't be "fixed" with no fix), and no list row turned into a card (a Contact into a person, a Quote into a Finding). The spec rules out formulas, required fields and scripts on purpose (card-types.md §11). That is the reason types stay forms.

In one line: the depth lives in four Founder ROLES wired through cardFacts, the priorities and the agent. Bundles never got roles of their own, so a "type" outside Founder is a form with links. Giving bundles their own roles, with computed facts, roll-ups and a skill each, is the obvious next layer.


### Market

MARKET RESEARCH: how tools give typed objects depth (for North Star card types)

One thing to know first: independent reviews are thin for several of these tools, especially Tana, Coda, Kumu, Miro Sidekicks and Obsidian Bases. Many sources are the vendors' own docs. Where a point comes only from a vendor, I say so. No files were edited.

== 1. Tool by tool ==

TANA (supertags, fields, commands)
- What makes a type feel alive:
  (a) A supertag turns any line into a typed object. It brings a template of fields, and every node with that tag becomes a collection you can search and view as a table. Docs: https://tana.inc/docs/supertags
  (b) Commands and buttons attached to the type. A command node can set fields, call an API or move a node. They run from Cmd+K or a button on the node. Docs: https://tana.inc/docs/command-nodes
  (c) AI that fills the type from raw input. A meeting tag's AI agent reads the transcript and makes separate tagged nodes for action items, people and entities, placed in named fields. This is the strongest real use. Docs: https://tana.inc/docs/ai-command-nodes and https://tana.inc/docs/custom-ai-processing-for-meetings
- What people praise:
  - "I love the Supertags and I love how you can use your database in different views."
  - The meeting transcription is "pretty accurate and was able to identify who was speaking" (XDA).
  - Both quotes are collected at https://www.saner.ai/blogs/tana-reviews.
- What people complain about:
  - "huge learning curve".
  - "trying to set up something like task management gets complicated quick" (same page).
  - Users split into two camps: those who learned it and stay, and those who "found it too complicated and left".
  - On a forum: "It's easy to spin out of control with complex semantic links embedded in one another." https://www.outlinersoftware.com/messages/viewm/42637
- Lesson for us: the type pays off when something fills it for you (AI from a meeting). Setting it up by hand is where people drop off.

NOTION (databases, relations, rollups, templates, buttons, automations)
- What makes a type feel alive:
  (a) Two-way relations plus rollups: count, sum or show values from linked pages. https://www.notion.com/help/relations-and-rollups
  (b) Database templates and buttons: a new item arrives already set up, and a button can make pages or edit properties. https://www.notion.com/help/guides/make-work-more-efficient-database-button-property
  (c) Many views of one database (board, table, calendar, timeline).
- What people praise: flexibility, and one database seen many ways.
- What people complain about:
  - Notion's own help says complex rollups slow databases down: https://www.notion.com/help/optimize-database-load-times-and-performance
  - An essay, "The Notion Relations Trap: Why Connecting Everything Makes Nothing Usable", says people build relation-heavy systems for a future workflow they don't have, and advises starting with zero rollups. https://medium.com/@R.H_Rizvi/the-notion-relations-trap-why-connecting-everything-makes-nothing-usable-6d3dfdf416e7
  - Many essays say building the system replaces doing the work: "sophisticated procrastination". Examples: https://ilikekillnerds.com/2026/01/20/notion-is-where-productivity-goes-to-die/ and https://medium.com/diesdas-direct/notion-encourages-busy-work-and-im-tired-of-it-b1e049edb663
- Lesson for us: depth that the user has to build is a trap. Depth that comes already built in is welcome.

AIRTABLE (linked records, lookups and rollups, interfaces, automations)
- What makes a type feel alive:
  (a) Linked records with lookups and rollups. This is the most praised feature. One review: once data is linked, "it opens up roll-ups and lookups".
  (b) Interfaces: a focused screen for one job, such as a review form or a dashboard.
  (c) Automations: when X changes, do Y.
- Reviews: https://www.g2.com/products/airtable/reviews
- What people complain about:
  - G2's summary counts "Automation Difficulties" in 65 reviews and "Not Intuitive" in 57.
  - Bases slow down with many links.
  - People make helper formula fields only so an automation has something to point at.
  - Price.
- Lesson for us: links plus numbers computed from them are what people value. Automations are powerful but hard to set up.

CODA (packs, buttons, formulas)
- What makes a type feel alive:
  (a) Packs bring outside data and actions into a table. A row can pull from or push to Jira, GitHub, Gmail and others.
  (b) Buttons on rows, which can be switched off by a formula.
  (c) Formulas can go anywhere.
- Docs: https://help.coda.io/hc/articles/39555960096653
- Coda is now being renamed Superhuman Docs.
- What people complain about: new users find button formulas confusing (https://community.coda.io/t/a-newbie-trying-to-understand-button-formulas/26426), and docs break in ways that are hard to fix. Real user reviews were thin.
- Lesson for us: actions on a row are useful. Formula languages are only for power users.

CAPACITIES (object types)
- What makes a type feel alive:
  (a) Every note is an object of a type (book, person, meeting) with its own layout and properties.
  (b) Backlinks gather everything about an object on its page.
  (c) Queries and collections per type.
- Docs: https://capacities.io/core-concepts/object-pillar
- What people praise: a balance of "structure and flexibility" (https://www.producthunt.com/products/capacities/reviews), and no need to decide the layout each time.
- What people complain about: "you have to make a structural decision for every piece of content", which slows fast capture (https://blog.saner.ai/capacities-review). Also a learning curve and no canvas.
- Lesson for us: the type's page that gathers everything linked to it is what people like. Choosing a type before writing anything is the cost.

HEPTABASE (one card on many whiteboards)
- What makes a type feel alive:
  (a) The same card on many whiteboards, edited once and changed everywhere. The card's info lists the boards it is on. https://wiki.heptabase.com/fundamental-elements
  (b) Nested whiteboards.
  (c) Cards pulled from PDFs and highlights, which keeps the link to the source.
- What people praise: "a single source of truth, not copies that drift". Literature reviews where each paper is a card with its claims.
- What people complain about:
  - Lag on big boards.
  - Weak to-dos.
  - One review says it "falls short as soon as you start to use it beyond a simple demo".
  - Source: https://www.producthunt.com/products/heptabase/reviews
- Lesson for us: North Star already has one card on many planes (D-281). Heptabase's weak spot is that cards are thin: no fields, no lifecycle. That gap is ours to fill.

MIRO (cards, Jira, Asana and Azure app cards, AI, templates)
- What makes a type feel alive:
  (a) App cards: a live Jira, Asana or Azure item drawn on the board, synced both ways. https://miro.com/marketplace/jira/
  (b) Templates.
  (c) AI and Sidekicks: agents on the canvas. Only vendor claims were found, with no independent verdict. https://miro.com/ai/sidekicks/
- What people complain about (app cards):
  - Sync is slow or broken: "It takes hours at times to sync up". Statuses such as Done are "not synced". Ticket labels and comments are not mirrored. https://community.miro.com/ideas/jira-full-parity-8750
  - Changes do not arrive until the card is opened, and there is no manual sync button: https://community.miro.com/ask-the-community-45/resolved-oauth-2-0-jira-cards-app-set-up-jira-cloud-change-not-syncing-to-miro-board-card-title-14969
  - Imported cards show only the title.
  - The Azure and Asana card apps are rated 2.7 out of 5 on Miro's marketplace.
  - G2's roughly 13,000 Miro reviews praise templates and working together live. I found no praise of AI depth.
- Lesson for us: Miro's cards are shallow, and its "depth" is borrowed from other tools through fragile sync. This is the opening the user describes: the card itself should hold the depth.

LINEAR (issues)
- What makes a type feel alive:
  (a) A fixed lifecycle with meaning: Triage, Backlog, Todo, In Progress, In Review, Done. https://linear.app/docs/configuring-workflows
  (b) The status moves by itself from outside events: an issue moves when its pull request opens or merges.
  (c) Cycles: repeating time boxes that unfinished work rolls over from.
  (d) Triage, an inbox for new items before they enter the flow. https://linear.app/docs/triage
- What people praise: "Clean, opinionated UI", fast, quick to learn. "Linear ships one good workflow. Jira ships a workflow engine." https://www.breeze.pm/articles/compare/linear-vs-jira
- What people complain about: little customisation, and a poor fit outside engineering. A design team quit after about six weeks because Linear "assumes every piece of work maps to a code change". https://www.g2.com/compare/linear-vs-jira and https://dev.to/pickuma/linear-vs-jira-why-developer-teams-are-switching-in-2026-4c71
- Lesson for us: a built-in, opinionated lifecycle per type, moved by real events, beats a configurable engine.

PRODUCTBOARD (insights linked to features)
- What makes a type feel alive: a piece of feedback (an "insight") is linked to a feature with an importance level. The feature gets a Customer Importance Score: a weighted count that rolls up from child items to parents. https://support.productboard.com/hc/en-us/articles/360058215013
- What people praise: "being able to see the User impact score pop out for highly-requested features". https://aws.amazon.com/marketplace/reviews/reviews-list/prodview-ezio7yiw65hus?page=22
- What people complain about: price, and limited automation and reporting. https://www.capterra.com/p/160651/productboard/
- Lesson for us: evidence linked to a thing produces a number on that thing. This is the clearest valued computed field in the whole market. North Star already has something close: evidence plus confidence, and priorities using impact × confidence ÷ effort.

DOVETAIL (highlights, tags, insights)
- What makes a type feel alive: a quote highlighted in a transcript becomes evidence that an insight embeds, so every insight can be traced back to the raw source. AI suggests highlights and tags. https://docs.dovetail.com/help/highlights
- What people complain about: tagging takes too long. G2's summary says users find the "complex tagging system" hard, and reviews describe "excessive time on manual tagging". https://www.g2.com/products/dovetail-research-pty-ltd-dovetail/reviews
- Lesson for us: evidence that points to its exact source (a moment in a recording, a spot in a picture) is valued, and manual tagging is the pain. North Star already has pins and transcript lines as evidence (D-521).

ATTIO (CRM records)
- What makes a type feel alive:
  (a) Records filled in automatically from email and calendar data.
  (b) Relationship strength, computed from how often and how recently people were in touch.
  (c) Lists with stages.
- What people praise: automatic enrichment. https://www.g2.com/products/attio/reviews
- What people complain about: syncing and integrations.
- Lesson for us: values computed from activity, with no typing, are what people praise.

KUMU (system maps) and OBSIDIAN BASES
- Kumu: the look of elements and links comes from data ("data-driven decorations"), and network numbers (centrality, communities) are computed from the links. https://docs.kumu.io/guides/decorate/data-driven-decorations. These are vendor docs only; Kumu has a niche, expert audience.
- Obsidian Bases: views (table, cards, map) plus formulas over note properties. Users ask for calendar views, and for formulas that update when a property is renamed. https://forum.obsidian.md/tag/bases. A table of typed notes is now normal and expected.

== 2. What repeats across all of them ==
1. People praise depth that comes to them: computed numbers, values filled from sources, statuses that move themselves.
2. People leave over depth they have to build: relations, automations, formulas, tagging.
3. On a canvas, depth has failed when it was borrowed from another tool through sync (Miro's app cards). Linking a card to its source (Heptabase, Dovetail) is praised.
4. An opinionated lifecycle per type (Linear) beats a configurable engine. The cost is that it fits fewer kinds of work, so each bundle needs its own lifecycle.

== 3. Ranked mechanisms for a canvas of cards (most useful first) ==
1. Numbers computed from links and evidence, shown on the face. Examples: Productboard's importance score, rollups, Attio's strength. For us, "8 people have this problem, 3 strong", "confidence: medium", "price total of 5 deals". The plan and evidence data already exist; what's missing is a type saying which roll-up its face shows. Users praise this in every tool, it needs no setup, and it fits a type made as data (D-499).
2. A lifecycle per type with meaning, moved by events. Linear's statuses do this. For us: a Sales "deal" goes lead → talk → proposal → won/lost; a Research "interview" goes planned → done → synthesised. Moving a stage can ask for or make something: won asks for a reason; done offers "pull quotes as evidence". Each bundle ships its lifecycle already built. It is opinionated, praised, and has no setup.
3. A card made from a source, with every claim traced back to it. Tana's meeting agent and Dovetail's highlights do this. An interview recording or a link becomes cards of the right type, each linked to a moment or spot. North Star already has transcripts, pins and the agent, so this joins existing parts. It is the most-praised AI use in this research. Tagging by hand is the pain it removes.
4. The card's own page gathers everything linked to it: backlinks, tasks, threads, the tables and decks it is in, and the planes it is on (Capacities, Heptabase). We have most of this in the panel already; what's missing is per-type sections, such as an interview showing "what it backed up".
5. Actions on the type: one or two verbs per type that do real work. Coda's and Tana's buttons are examples. For us: "test it", "turn into tasks", "compare to ours", "write the brief". These are valued when built in. When the user has to build them, they become the automation-difficulty complaint.
6. One card in many places, with views that read any type. We have this already (D-281, phase 8). It is expected rather than a reason to choose a tool.
7. Live link to an outside record (Jira, Linear, a CRM). Only worth doing if it is reliable and both ways; Miro shows that a shallow sync is a net negative. Later, and only for one or two tools.

Gimmicks, or things people stop using:
- User-built automation rules and formula languages: hard to set up and they break.
- Deep relation and rollup webs that users build themselves: the "relations trap", sophisticated procrastination.
- Many custom fields picked before writing: slows capture (Capacities).
- Manual tagging systems: Dovetail's main complaint.
- AI agents living on the canvas with no defined job: no independent evidence of value yet for Miro's Sidekicks. AI that fills a type from a source is the opposite case: praised.
- Network numbers such as centrality (Kumu): loved by a few experts, not by most people.
- Templates as a stand-in for depth: people use them once.

Bottom line for the user's question: the market says depth that comes to the user (computed, lifecycle, filled from sources) beats depth the user must build. Miro's cards are the shallowest in this set. Our opening is types that arrive with built-in lifecycles, numbers on the face, and verbs, already made for each bundle.


### User flows

# Real user flows for card types with depth

I read PRODUCT.md, card-types.md, bundles.md, holders.md, uses.ts, packs/founder.ts, packs/more.ts and the card lines in decisions.md. I edited nothing. Web sources are at the end.

## 0. Where card types stand, and the gap

A type today is a **shape**: a name, a colour, fields, a few switches (holds, a list inside, a plan, can be tested, a role) and a map of links. Only the Founder six do things a shape can't:
- A problem's status moves with its evidence.
- A competitor's features are matched to ours.
- Priorities get computed.
- A package rolls up confidence from what it holds.

The bundle types (Request, Bug, Release, Metric, Question, Interview, Finding, Source, Account, Deal, Objection) are forms. A Deal's `stage` is a choice nobody reads. An Interview's quotes are rows that go nowhere. A Finding's "how sure" is typed by hand, though the app could count it.

So the gap is not more fields. It is **behaviour**: what a card works out by itself, what it pushes to other cards, what it waits for, and what opens when you go into it. In every job below, people use a whiteboard for the picture and a database for the facts. Both make them **carry meaning by hand from one card to the next**. That hand-carrying is where North Star can win.

The research backs this. Teresa Torres has one "interview snapshot" per interview, gathered every 3–4 interviews into an opportunity tree. Strategyzer splits a planned test (hypothesis, test, metric, success line) from what was learned (learning card). Atomic research breaks studies into small "nuggets", each an observation plus its evidence. The Mom Test calls a meeting a success only if it ends in a commitment (time, reputation or money). MEDDICC asks whether a deal deserves your time, checked weekly. Productboard's whole pitch is feedback linked to feature ideas, so you can go back to the request. Each of these is a card that works with other cards.

---

## 1. Test an idea (Founder bundle)

### Person A: Selin, solo founder, 3 months in, no product, ~8 conversations a week

**Job 1. Customer conversations (Mon–Thu).**
- **Tracks:** who she talked to, what they do today, what they pay, what hurts, the exact words, and whether they committed to a next step.
- **Decides:** is this problem real and frequent, and who has it worst?
- **Hurts today:** notes sit in Notion, one page per call. The patterns live in her head. Miro stickies of quotes lose their source. Nothing tells her that 6 of 9 people never mentioned the problem she is most excited about.
- **What a card must DO:** a **Conversation** card holds the recording or notes. North Star already writes recordings out (D-521).
  - Its lines can be marked as quotes, and each quote is dropped on a problem as evidence, for or against, with its source and moment kept.
  - The problem's status and confidence then move by themselves.
  - Its face says the Mom Test result: `commitment: intro to CFO` or a red `compliments only`.

**Job 2. Weekly sense-making (Friday).**
- **Tracks:** which problems are rising and which are dying, and which customer segment each came from.
- **Decides:** what to ask next week, and which segment to drop.
- **Hurts today:** re-reading every note, counting by hand in a sheet.
- **What a card must DO:**
  - A problem's face shows `heard 7 of 12 · 3 would pay`, counted from linked conversations, never typed.
  - A customer card shows which problems its people actually have.
  - Problems nobody new mentioned in 2 weeks fade (they go stale).
  - A **Question** card ("do accountants switch tools mid-year?") closes when enough conversations answer it.

**Job 3. Running cheap tests (every 1–2 weeks).**
- **Tracks:** a landing page, a fake door, a concierge offer, each with a metric and a success line set before it runs.
- **Decides:** keep, change or kill the idea.
- **Hurts today:** the success line is never written down, so every result "looks promising".
- **What a card must DO:** a **Test** card is Strategyzer's test card plus its learning card.
  - It is tied to the idea it tests. You fill in the hypothesis, metric and success line, and they lock when it starts.
  - Its result (a number) is checked against the line by the card itself: `passed 14% / needed 10%`.
  - The result becomes evidence on the idea. The idea's status moves, one undo step.

### Person B: Jonas, two co-founders, deciding whether to pivot after 6 months

**Job 1. Keeping the assumption map honest.**
- **Tracks:** every belief the business rests on, how risky it is, and what evidence backs it.
- **Decides:** which assumption to test next (riskiest and least known).
- **Hurts today:** a Miro 2×2 of stickies placed by feeling, never moved again.
- **What a card must DO:** an **Assumption** card is "tested", like an idea, and its place on the risk × evidence matrix comes from its evidence count, not from a drag. Ideas that rest on it inherit its weakness: `rests on 2 unproven`.

**Job 2. Pivot review.**
- **Tracks:** what was true in March and what is true now.
- **Decides:** the pivot, and how to explain it to an investor.
- **Hurts today:** history is lost. Notion shows only the latest state.
- **What a card must DO:** a card keeps a **timeline of its status changes**, each with the evidence that caused it: `invalidated 12 Nov ← 4 interviews`. A **Decision** card links the evidence it was made on and stays readable later.

---

## 2. Build and ship (Product bundle)

### Person C: Mia, PM at a 20-person B2B startup

**Job 1. Feedback triage (daily, ~20 items from support, sales and calls).**
- **Tracks:** each request in the customer's own words, which account it came from, and how big that account is.
- **Decides:** which existing opportunity or feature it belongs to, or whether it is new.
- **Hurts today:** feedback is spread over Intercom, Slack and the CRM. Productboard exists only to link it, and costs per seat. In Miro nobody can count it.
- **What a card must DO:** a **Request** card is linked to a feature or problem with one drag.
  - The feature's face then shows `asked by 14 · 3 accounts · €48k ARR`, summed from the requests and the accounts' deal worth.
  - A request keeps its source (the Talk message, a pasted link, the person).
  - When the feature ships, every request on it knows, and lists `tell these 9 people`.

**Job 2. Opportunity → bet → feature (weekly discovery).**
- **Tracks:** Torres' tree: an outcome (a metric) at the top, opportunities under it, solutions and tests under those.
- **Decides:** which opportunity to work on this cycle.
- **Hurts today:** the tree is drawn once in Miro and dies. Delivery lives in Jira with no link back.
- **What a card must DO:** a **Metric/Outcome** card holds its tree (a holder, D-531). The links make the tree, so it redraws itself.
  - Each opportunity shows the evidence under it.
  - A feature's face shows the outcome it serves.
  - The Metric card's `now` can be updated by hand (or pasted), and drawn as a small line over time.

**Job 3. Planning a release (every 2–4 weeks).**
- **Tracks:** what is in, what blocks it, its risk, the date.
- **Decides:** cut scope, or move the date.
- **Hurts today:** the Release lives in Jira or a spreadsheet, the "why" in Notion.
- **What a card must DO:** a **Release** (a holder) works out its own state from what it holds: `9 features · 2 open bugs blocking · effort 34 of 30`.
  - It goes red over capacity.
  - A bug marked `blocking` and linked to a held feature blocks the release itself.
  - On shipping, its features move to `out` together and the change list is written for you (a document).

### Person D: Arda, tech lead and founder of a 5-person dev tool

**Job 1. Bugs against what matters.**
- **Tracks:** bugs by severity and by which feature and customer they hit.
- **Decides:** fix now or later.
- **Hurts today:** issue trackers show severity but not business weight.
- **What a card must DO:** a bug inherits weight from links. On a feature that 3 paying accounts asked for, its face says `hits 3 accounts`. Bugs on a feature show up on that feature's face as `2 open`.

**Job 2. Did the shipped thing work? (2–4 weeks after a release.)**
- **Tracks:** the metric before and after.
- **Decides:** keep it, change it or remove it.
- **Hurts today:** nobody comes back to check.
- **What a card must DO:** a feature with an expected effect gets a **follow-up date**. On that day it asks (in "waiting for you") `did onboarding time drop? it was 9 min`. The answer becomes evidence on the idea that started it, which closes the loop back to discovery.

---

## 3. Learn from people (Research bundle)

### Person E: Leyla, the only UX researcher at a 60-person SaaS company

**Job 1. Plan a study.**
- **Tracks:** research questions, who to recruit, the guide.
- **Decides:** the scope, and which questions matter to which team.
- **Hurts today:** the plan is a Google Doc nobody reads after kickoff.
- **What a card must DO:** a **Study** card (a holder) holds its Questions, Participants and Sessions. Its face shows progress: `6/8 sessions · 3 of 5 questions answered`. A Question answered by findings turns `answered` by itself.

**Job 2. Synthesis (after each session, and in bulk at the end).**
- **Tracks:** nuggets (an observation plus the clip or quote plus tags) grouped into themes and findings.
- **Decides:** what the findings are, how strong each is, and what to recommend.
- **Hurts today:** Dovetail is great at tagging transcripts and costly. Its themes live apart from the product's planning. Affinity mapping in Miro loses every link to the source the moment a sticky moves.
- **What a card must DO:**
  - An **Interview** card holds the recording and its written-out lines. A highlighted line becomes a **Nugget** row that points back to its moment (pins, D-521, exist).
  - Nuggets dragged onto a **Finding** make it stronger. Its "how sure" is computed: `seen in 5 of 8 participants, 2 segments` replaces a hand choice.
  - Opening a finding plays its clips in a row. That is the moment a stakeholder believes it.

**Job 3. Sharing and reuse (ongoing, the repository).**
- **Tracks:** what we already know, so teams don't research it again.
- **Decides:** whether a new question needs new research.
- **Hurts today:** repositories rot (NN/g: findings need updating or retiring). PMs never search them.
- **What a card must DO:**
  - A finding is the same card on the PM's plane (one card on many planes, D-281), linked as evidence to their problem.
  - A finding has a **date and a shelf life**. Older than 12 months, it says `may be stale` everywhere it shows.
  - The agent answers "what do we know about X" from findings first, with clips.

### Person F: Can, a founder doing JTBD switch interviews

**Job 1. Timeline of a switch.**
- **Tracks:** first thought → passive looking → active looking → deciding → first use, plus the forces (push, pull, anxiety, habit).
- **Decides:** the real job, and the competing "solution" (often a spreadsheet).
- **Hurts today:** forces diagrams are redrawn by hand for each interview, so you can't compare across interviews.
- **What a card must DO:** an Interview has a **list of moments with a force kind**. A Job card counts the forces across every interview linked to it: `push: 7 · anxiety: 5 (mostly "data migration")`. A competitor with role `rival` can be "a spreadsheet".

---

## 4. Sell (Sales bundle)

### Person G: Deniz, B2B founder doing founder-led sales, first 10 customers

**Job 1. Pipeline (daily, reviewed Fridays).**
- **Tracks:** deals, stage, worth, next step and its date, who the champion is.
- **Decides:** who to call today, and which deals to drop.
- **Hurts today:** a CRM is too heavy for 15 deals, a spreadsheet too dumb. The learning ("why they say no") never reaches the product side.
- **What a card must DO:** a **Deal**'s next step has a date. Past it, the deal shows `stalled 9 days` on its face and appears in "waiting for you".
  - Its stage changes only with a **commitment logged** (Mom Test: time, reputation, money). Each stage asks for one, so stages mean something.
  - A deck of deals by stage is already possible (decks read any type). The deck's totals should be worth × chance per stage.

**Job 2. Qualification (each deal, weekly).**
- **Tracks:** a light MEDDICC: pain, the person who pays, the champion, how they decide, metrics.
- **Decides:** is this deal real?
- **Hurts today:** the checklist sits in a doc, never connected to the deal.
- **What a card must DO:** a Deal has a **checklist of what is known**, filled from links:
  - Pain = linked to a problem card.
  - Champion = a contact row marked champion.
  - Metric = a number.
  - The face shows `4/6 known`, with the gaps listed in the panel. This uses the "missing link" idea that already exists (D-517), on a deal.

**Job 3. Objections feed the product (monthly).**
- **Tracks:** why people say no, how often, and what the answer is.
- **Decides:** what to build and what to say.
- **Hurts today:** objections sit in the founder's head or in CRM lost-reasons nobody reads.
- **What a card must DO:** a lost deal **asks for its reason**: an Objection card, linked.
  - The Objection's face counts `lost 4 deals · €60k`, and it can be linked to a Feature or Request.
  - The feature then shows `would unblock €60k`. Sales and product weigh things on the same card.

### Person H: Elif, first sales hire at a seed startup, 40 accounts

**Job 1. Account plans.**
- **Tracks:** each account's people, their roles and how warm they are, past meetings, open deals.
- **Decides:** who to approach next inside the account.
- **Hurts today:** CRM contact lists have no map of who influences whom.
- **What a card must DO:** an **Account** card opens into its own small map of its people (rows on the face, links inside), plus its deals and its meeting notes. Its face rolls up `2 deals · €30k · last touch 12 days`.

**Job 2. Hand-over to onboarding and product after a win.**
- **Tracks:** what was promised.
- **Decides:** what the customer needs first.
- **Hurts today:** promises are lost between the CRM and the product's tracker.
- **What a card must DO:** a won deal's **promises are Request cards** already linked to features. The feature sees `promised to Acme, due Q1`.

---

## 5. What these jobs ask of a card (the "third dimension")

Ten kinds of behaviour come up again and again, beyond fields:
1. **Rolls up from links.** A count, sum or share of linked cards, shown on the face: `asked by 14 · €48k`, `heard 7/12`, `4/6 known`. This is the biggest one. Today only the six do it, hard-coded.
2. **Pushes to other cards.** A quote becomes evidence that moves a problem's status. A test result moves its idea. A shipped release updates its requests.
3. **Works out its own state.** A finding's "how sure" comes from its nuggets, a deal's health from its next-step date, a release goes red over capacity. Typed status becomes computed status.
4. **Holds its source.** A recording, a message or a link, and every derived thing (quote, nugget, evidence) points back to its moment. Media M4 has the pieces.
5. **Knows time.** A next step due, a follow-up date, a shelf life, a history of its status. A stale card says so and lands in "waiting for you".
6. **Stages with gates.** Moving forward asks for something: a commitment on a deal, a success line before a test starts, a reason when a deal is lost.
7. **Shows what's missing.** Known and unknown, a checklist from links (D-517 grown into a "what's still missing" list).
8. **Opens into its own view.** An interview opens as a player with the transcript, a study as its progress, an account as its people map, a release as its checklist. The face is the summary, inside is the tool.
9. **Inherits weight.** A bug on a feature that big accounts asked for, an idea resting on unproven assumptions.
10. **Crosses bundles.** Objection ↔ feature, finding ↔ problem, request ↔ account. The four use cases are one graph. No CRM, Dovetail, Jira or Miro alone can do this.

Most of this can stay data-driven, the way types are now:
- **Roll-up fields:** a field whose value is a formula over links (count, sum, share), for example `sum of worth over linked deals where stage≠lost`.
- **Gates:** a choice field whose steps each ask for something.
- **Date fields that wake:** a date field that puts the card in "waiting for you" when it passes.
- **"Becomes evidence on":** a relation that sends a card or row as evidence to the card it links to.

card-types.md §4.1 already lists formulas as "later, if asked". This is the ask, and it is the most general one.

---

## 6. The 12 flows where typed cards beat a whiteboard and a database by the most

Each flow ends with the moment of value: when the person feels it.

1. **Quote → evidence → problem moves.** Selin highlights a line in a call's transcript, drops it on "month-end reconciliation hurts", and the problem goes `testing +5 −1` → `validated`.
   - *Moment:* she sees her problem's status change because of a real person's words, and a press plays the 12 seconds where they said it.
2. **Interview's Mom Test face.** Every conversation card ends with a commitment or `compliments only`. Her customer plane shows 6 green and 9 grey.
   - *Moment:* she sees at a glance that "everyone loved it" was 9 compliments and no commitments.
3. **Problem counts itself.** A problem's face reads `heard 7 of 12 · 3 would pay · 2 segments`, from its linked conversations, never typed.
   - *Moment:* the Friday review takes 5 minutes, not an evening re-reading notes.
4. **Test card with a locked success line.** Hypothesis, metric and threshold are set and locked on start. The result is checked by the card, and the idea moves.
   - *Moment:* a result that "looks promising" is plainly marked `failed: 4% of 10%`, and nobody can move the line after.
5. **Requests sum into a feature.** Mia links 20 feedback items a day with one drag each. The feature reads `asked by 14 · 3 accounts · €48k`.
   - *Moment:* in the planning meeting, the feature's weight is on its face, and each number opens to the customers' own words.
6. **Ship → tell the askers.** A release goes `out`. Every request on its features lists `tell these 9 people`, with where each came from.
   - *Moment:* closing the loop with customers takes one list, not an afternoon of searching Slack.
7. **The opportunity tree draws itself.** Outcome → opportunities → ideas → tests are just links. The tree is a view of them and stays live, with evidence counts on each branch.
   - *Moment:* the tree drawn in week 1 is still true in week 10, because it was never drawn by hand.
8. **Nuggets → finding with computed strength.** Leyla's highlights become nuggets. A finding reads `5 of 8 participants, 2 segments`, and opening it plays the clips in a row.
   - *Moment:* a sceptical VP watches 5 clips in 90 seconds and agrees.
9. **One finding on the PM's plane, with a shelf life.** The research finding is the same card as evidence on the product's problem, and says `may be stale` after a year.
   - *Moment:* the PM finds what research already knows without searching a repository, and knows how fresh it is.
10. **Deals that ask for commitments.** A deal moves a stage only with a commitment logged. A next step past its date says `stalled 9 days` and lands in "waiting for you".
    - *Moment:* Monday morning, the 3 deals that need a call are at the top, and the pipeline's stages are true.
11. **Lost deals feed features.** Losing a deal asks for its objection. The objection counts `lost 4 · €60k`, and a linked feature shows `would unblock €60k`.
    - *Moment:* sales and product argue about one card with one number, instead of opinions.
12. **The follow-up that closes the loop.** A shipped feature with an expected effect asks on its date "did onboarding time drop? it was 9 min". The answer becomes evidence on the idea that started it.
    - *Moment:* the team learns whether its bets worked, without anyone remembering to check.

### Why these beat the other tools
- **A whiteboard** draws the cards but can't count, compute, remember sources or wake up on a date.
- **A database** (Notion, a CRM, Dovetail, Jira) holds the fields but shows no picture, and each one covers only one of the four use cases.
- **Typed cards with roll-ups, pushes, gates, sources and dates** do both. Their links cross the four use cases, so a quote, a deal and a feature meet on one card.

### Suggested order, if built
1. Roll-up fields (formulas over links): flows 3, 5, 11, and the face of almost every other.
2. Rows or cards that become evidence, with their source moment: flows 1, 8, 9.
3. Date fields that wake, and stale/shelf life: flows 10, 12, 9.
4. Gates on a choice (asks for something to move): flows 2, 4, 10, 11.
5. A type's own "inside" view (player, people map, tree, checklist): flows 7, 8, and the Account.

The first one is the most general: it gives every bundle type a face that says something it worked out, not just something typed. The Founder six's hard-coded roll-ups could become ordinary data in the same format, which would also settle the open "Founder like the other bundles" todo.

## Sources
- [Product Talk: interview snapshot](https://www.producttalk.org/interview-snapshot.md), [Lenny's Newsletter on Teresa Torres](https://www.lennysnewsletter.com/p/teresa-torres)
- [The Mom Test, ch. 5: commitment and advancement](https://dev.to/egepakten/the-mom-test-chapter-5-commitment-and-advancement-1k27), [Sachin Rekhi's primer](https://sachinrekhi.com/the-mom-test-rob-fitzpatrick)
- [MEDDICC official info](https://meddicc.com/llm-info), [Bowery Capital: MEDDICC for startups](https://bowerycap.com/blog/sales/sales-qualification-frameworks-startups-meddicc)
- [Dovetail: atomic research](https://dovetail.com/blog/atomic-research), [NN/g: research repositories](https://www.nngroup.com/articles/research-repositories/)
- [Strategyzer: Test Card](https://www.strategyzer.com/library/validate-your-ideas-with-the-test-card), [Strategyzer: Learning Card](https://www.strategyzer.com/library/capture-customer-insights-and-actions-with-the-learning-card)
- [Productboard: customer insights](https://productboard.com/use-cases/customer-insights), [Productboard: dual-track agile](https://www.productboard.com/dual-track-agile), [Atlassian: feedback and insights](https://www.atlassian.com/software/jira/product-discovery/resources/handbook/feedback-and-insights)


### Object lens

CARD TYPES AS OBJECTS: encapsulation and abstraction, a proposal (read only, no files changed)

## 1. Where we are (why cards feel the same)
A made type today is a name, a colour, a sign, a meaning, up to 24 fields (text, long, number, choice; 2 on the face), plus four switches (`holds`, a list of `rows`, `plan`, `tested`), a `role` and links with `must` (src/model/ownTypes.ts, cardTypes.ts, packs/more.ts). What a card can *do* is still written in code for the six:
- the confidence rule and the `!` clash (cardFacts.ts `factsOf`, `confidenceOf`)
- a package's rating from what it holds
- `+ test it` and `+ log what it taught` → evidence (D-254)
- competitor features matched to ours

A Bundle type (Deal, Interview, Release...) gets only fields. Nothing is worked out from what it holds or links to, it has no life stages, it offers no actions and has no doors of its own. So a Deal is just a card with a "stage" choice. That is the gap the user feels.

The good news: every piece of depth I propose below already exists somewhere in the code for one type. The job is to make it general and give it to every type as a small set of parts.

## 2. The object model: four sides of a card
1. **Outside:** what the face says at each zoom. One "headline" (a number, a stage, or a summary) for far away; stage and signals near; the rows inside when it grows.
2. **Inside:** hidden until opened. It can hold rows, cards, a page, media, or a plane of its own.
3. **Behaviour:** its stages, the facts worked out from inside and from its links, the signals it raises, the actions it offers, and what the agent may do with it.
4. **Doors:** focus into it as its own space, open what it holds as a deck, table or timeline, or send it to a document.

## 3. Seven parts that combine (no formulas, no code; all picked from menus)

**P1. Stages (its lifecycle).**
- One choice field marked as "the stage", with its values in order. Some can be marked as ends (won/lost, out, decided).
- The card keeps when it entered each stage (`stageAt`, stored, which means a rules change).
- Each stage can have an **exit check** picked from a short list:
  - a field filled
  - a link of kind X present
  - at least N rows, members or evidence
  - its tasks done
- When the check isn't met the card *warns* but never blocks: "can't call it out: 1 blocking bug".
- What we reuse: `TEST_FIELD` status is already a lifecycle; `must` links and the panel's "needs" (D-517) are already exit checks for one stage; decks holding cards already make columns from a field (D-268).

**P2. Ports: named links with a count.**
- Today's links (StoredLink: `to`, `kind`, `there`, `must`) plus **one or many** ("a Deal has one Account, many Objections").
- A port is what the outside world can plug into. It drives the panel's sections, the picker's suggestions, the missing-link check, and P3's sources.
- What we reuse: relations, `linkFits`, `inFlow`.

**P3. Summaries (roll-ups).**
- Built as a sentence from menus: [count | sum | average | min | max | latest | share] of [field] of [its rows | its members | cards on port X | evidence | tasks].
- Examples: "sum of Worth of Deals on Account", "share of members in stage done".
- It can be shown against a target (a field or a number) as a bar.
- Always worked out when read, never stored, as `factsOf` does. One can be picked as the face's headline.
- At most 3 per type.
- What we reuse: `factsOf`, `confidenceOf`, the package rating, matrix totals.

**P4. Signals: rules that only *say*, never write.**
- A condition picked from a fixed list:
  - in stage S for more than N days
  - a date field passed
  - field F empty while in stage S
  - a summary below or above a value
  - evidence for and against disagree
  - nothing linked on a `must` port
  - for a site, the page changed (D-526)
- A signal is a lamp and a line on the face, a row in the panel, and an item for "Waiting for you" (D-510) and the agent's morning note (D-535).
- Worked out when read. At most 5.
- What we reuse: the `!` clash, `overdue`, the needs line.

**P5. Actions: the card's own buttons.**
- A fixed set of verbs, each one undo step:
  - **make linked:** "make a [type] linked by [kind], carrying [fields/rows]". This generalises `+ log what it taught`.
  - **row to evidence:** a quote row becomes evidence on the card on port X, with its source and the moment in the recording.
  - **advance stage:** runs P1's check first.
  - **add tasks:** from a short list saved on the type.
  - **take its picture / record / write it out:** media, already built.
  - **ask the agent:** a saved instruction, shown as a proposal.
- At most 4 on the face's menu.

**P6. Inside: one slot, picked.**
- The choices: rows (built), cards (holds, built, D-531), **a page** (a document of its own, D-373, opened in place), **media** (a recording or link with pins, D-519/D-521), **a plane of its own** (a sub-canvas the card opens into).
- Closed, the face shows only P3's summary of what's inside. "Encapsulation" is exactly this: the inside is hidden, the face summarises, and the ports are the only way in.

**P7. Doors and how the agent works with it.**
- Doors, picked per type:
  - **focus into it** (its plane, page or rows as the space)
  - **its contents as a deck by stage, a table, or a timeline by a date field** (all existing lenses, filtered to this card)
  - **write it up** (the agent drafts a document from the card and its inside)
- Agent instructions: one short "how to work with it" next to the meaning, plus which actions the agent may propose. It still never writes unasked (D-312, D-333).

## 4. Six types built from these parts
**Interview** (Research)
- Inside: a recording (media) + Quote rows.
- Stages: planned → done → made sense of. Exit check from done: ≥1 Finding linked.
- Ports: talked with (one Persona/customer), answers (many Questions), taught (many Findings).
- Summaries: quotes, findings.
- Signal: "done 3 days ago, nothing learned yet".
- Actions: record; write it out; quote → evidence on the linked problem (with the moment); make a Finding from a quote.
- Door: transcript beside the quotes.

**Experiment** (new)
- Fields: what we believe (port to an idea/problem, one, must), the number we watch, the pass line, start/end dates.
- Stages: designed → running → read → decided. Exit check to running: pass line filled.
- Inside: result rows (day, value).
- Summary: latest value vs the pass line, which gives passed or failed.
- Signals: end date passed and still running; running with no result in 7 days.
- Action on decided: propose evidence for or against on the believed card. This is the real loop between testing and evidence.
- Door: results as a timeline.

**Release** (Product)
- Inside: holds Features and Bugs (frame).
- Stages: planned → in test → out. Exit check to out: no blocking bug inside, members' tasks done (a warning only).
- Summaries: members done/all, blocking bugs, days to the date.
- Signal: "out in 5 days, 2 blocking bugs".
- Actions: write the release notes (agent → document); add the test checklist tasks.
- Door: its members as a deck by state, a timeline.

**Deal** (Sales)
- Stages: first call → offer → deciding → won/lost (ends).
- Ports: Account (one, must), Objections (many).
- Fields: worth, next step, next date.
- On the Account, a summary: sum of worth of open Deals.
- Signals: no next date; next date passed; in one stage more than 21 days.
- Actions: lost → "why?" makes an Objection linked; won → make the onboarding tasks.
- Door: pipeline deck by stage (decks of cards already do this).

**Persona** (role `who`)
- Inside: a page (who they are) + rows for jobs and pains.
- Ports: based on (many Interviews), has (many Problems, `for`).
- Summaries: interviews, evidence. Face headline: "based on 5 talks".
- Signal: "made up: no interview behind it".
- Action: plan 3 interviews (makes Interview cards linked).
- Door: focus into its plane.

**Competitor** (existing, with depth added)
- Keeps its feature rows matched to ours (built).
- Inside also: its site, with a picture kept over time (D-526).
- Summaries: features they have that we lack (the ◇), regions.
- Signal: "their page changed since you last looked".
- Actions: take its picture; put it in a comparison matrix.

## 5. What must stay simple for someone making a type
- **Every part is off by default.** A type can stay "name + fields" forever. Start from a template (Interview, Experiment, Deal...) or `describe it`, and the agent switches parts on.
- **Sentences, not formulas.** Every rule is three or four menu picks. No AND/OR, no rule that triggers another rule, nothing that runs on a timer. Signals are worked out when read, in the browser.
- **Small caps:** 1 stage field, 3 summaries, 5 signals, 4 actions, 1 inside slot.
- **Signals never write; actions always come from a press** (the person's, or the agent's proposal they accept), one undo step each, previewed when it's the agent.
- **The face's layout stays fixed (CardFace).** A type picks only what goes in the headline, the lamp and the rows. The canvas keeps one look across 30 types.
- **The window shows the result live** (the sample card at three zooms, with a signal firing) so people learn by seeing it work.

## 6. A suggested order (each step has a real user flow behind it)
1. **Stages + `stageAt` + the "stuck in stage" signal**, with Deal and Release as the test flows (data: `stageAt` on the card, so a rules change).
2. **Ports with one/many + summaries** (an Account's pipeline total, a Release's done/all).
3. **The "make linked, carrying..." action and "row to evidence"** (Interview → Finding → evidence: the founder's main loop, made general).
4. **The inside slot's page and plane, and doors filtered to the card.**
5. **Signals feeding "Waiting for you" and the agent's morning note.** The glance server would need to work them out too (functions/glance), so this comes later.

## 7. Notes
- The difference from Miro, in one line: a Miro sticky is ink; a North Star card is a small object that knows its stage, counts what's under it, says what's wrong, and offers the next step.
- This overlaps with Notion's relations and roll-ups. Our edge is that this lives on a spatial canvas with frames and an agent that reads the same parts. Worth checking with the user before planning.
- Any of this is a new decision (a D-number) and a spec update. Nothing here is agreed. It's input for the swarm's discussion.

Files read: /Users/atahankilic/Documents/north-star/src/model/cardTypes.ts, /Users/atahankilic/Documents/north-star/src/model/ownTypes.ts, /Users/atahankilic/Documents/north-star/src/model/packs/more.ts, /Users/atahankilic/Documents/north-star/src/model/uses.ts, /Users/atahankilic/Documents/north-star/src/model/cardFacts.ts, /Users/atahankilic/Documents/north-star/src/data/evidence.ts, /Users/atahankilic/Documents/north-star/docs/specs/card-types.md, /Users/atahankilic/Documents/north-star/docs/specs/holders.md, /Users/atahankilic/Documents/north-star/docs/PRODUCT.md.



---

# Round 2 (2026-12-23): abilities, one connected ontology, bundles anyone can make

Asked after the user's answers: features (abilities) for cards rather than more types; a connected system, one truth; every ability open to any bundle author (an accelerator making its own). Not decided.

## The recommendation (critic and synthesis)

CRITIC AND SYNTHESIS: card abilities, one connected ontology, bundles anyone can make (read only, no files edited)

Read: docs/specs/card-depth.md (its critique and recommendation, lines 5–160), plus the five reports in the brief.

== 0. A hard look at the five reports ==

- **The catalog (51 abilities) is the biggest risk in this round.** Each one makes sense alone. Together they are the "settings maze" the research warns about. Fibery is loved by builders and gives up everyone else for the same reason. Even with "at most 3 knobs" and "every ability for everyone", a type maker would face about 50 switches. **Fix:** a small core set, grouped into 5 groups in the window, presets that fill them ("start like a deal"), and a live card beside them. Anything that doesn't earn weekly use waits.
- **Two reports disagree on automatic status.** One says a maker may switch on an objective rule that *writes* the status ("all members done → done", kept in history). The other says the maker makes the field *worked out*, so nothing is stored and nothing writes. **Pick worked out.** It covers the same need (an accelerator's "milestone met when its KPIs are reached" really is automatic), it can't go stale, undo follows by itself, and it needs no "moved by rule X" history. A rule that writes is a rule engine waiting to grow.
- **Cascades ("offers") are a small rule builder.** Up to 3 offers per state, in 3 fixed shapes, is fine. But that is where Jira's sprawl starts. Keep three guards, each held by a test: one hop, always previewed, one undo step. "Accept by default" can wait until someone asks for it.
- **"Relations that feed evidence" can count twice.** If a Finding `supports` a Problem as a link and someone also logs it as evidence, the Problem's `+N` counts it twice. Pick one: a feeding link *is* the evidence row (shown as a link), never both.
- **"A kind of" (inheritance) is right, but it is the riskiest model change.** One parent and 2 levels at most, as proposed. It replaces `role`, which touches the FOR filter, confidence, priorities, tables and the agent's checks (about 10 places). Do it after the registry, not first.
- **Check-in and repeats need a clock that runs when nobody has the workspace open.** That means the server (the glance function, D-490) or a scheduler. They are not "M". They are server work with a cost per workspace. Later.
- **Mirrors across workspaces and per-field visibility** are the biggest moat and the biggest privacy and rules cost. Both reports say "later, its own decision". Agreed.
- **Ignore "values per deck" (Attio's entries).** It splits the one truth the user just asked for.
- **What the reports get right, and agree on:** set vs worked out; stage meanings; a closed fact sentence; warn, never block; the Founder six held to the same format by a test; bundles as data, shared by link.

== 1. The catalog in tiers ==

**CORE: build first (most weekly use, useful in every bundle)**
1. **A stage with meanings, and time in the stage.** One choice field marked as the stage. Each value means `not started · going · done well · stopped`, and `stageAt` is kept. Why: every count, deck column, "Waiting for you" and agent check needs to know what "done" means whatever the bundle calls it. It is the spine of the ontology.
2. **Counted facts (the closed sentence), each number opening the cards behind it, and a headline and lamp chosen from them.** Why: this is the "the card says something it worked out" moment. It costs nothing to keep up and has no formula.
3. **Contains: parts (a tree) and holds (a frame) for every type, with progress from what's inside (`7/9 done`).** Why: the user's own examples. Parts is today's clearest "we can, they can't" gap, and progress is the rollup people beg for elsewhere (Atlassian's 660 votes).
4. **Evidence with its source, on any type, and how sure worked out from it.** Why: North Star's own difference ("proof one press away"). Founders, research and innovation teams use it every week.
5. **Relations grown up: names both ways, one or many, a "pick a card of type X" field, and `depends on / blocks` as a family with a lamp.** Why: this makes the map a real ontology. "A Deal is part of one Account" and "blocked by 2" are daily needs.
6. **Field kinds for everyone: date (cards drawn on timelines), money (sums on decks and holders), tick, address, several choices.** Why: cheap, and without them an accelerator can't say "demo day" or "runway". These are foundations, not abilities.

**NEXT: after CORE is in use**
7. **Offers on entering a stage, and up to 3 "make linked" verbs per type.** Previewed, one hop, one undo step. Why: lost → why? → Objection, release out → mark features shipped. Learning moves across with no extra step.
8. **Target, readings over time, compared with last time.** Why: the weekly number every founder, product team and accelerator tracks. It is stored as dated list rows, so it needs no new home.
9. **A saved question as a card** ("problems with no evidence", "deals stalled 14d"; at most 3 conditions, all must hold). Why: a review queue that keeps itself, and the honest answer to "filters are passing" (D-308).
10. **Owner and person fields** (members only). Why: "mine" on any type, and check-ins and sign-offs need it. The privacy rule must come first.
11. **Scored by several (a rubric, each person scoring alone, average and spread).** Why: applications, investment committees, portfolio reviews. It is what an accelerator does every cohort. Stored per person.
12. **A page inside the card** (memo, rationale, interview notes, using the live writer). Why: cheap, and it ends "which doc was it?".

**LATER (worth it, but costly or unproven)**
- Check-in and repeats: they need a clock on the server.
- Health and an update: mostly stage plus check-in.
- Sign-off and gates: useful for programs, but heavy flows are hated.
- Supersedes and expires: cheap, but only some teams use them.
- Needs a source, and disagrees across cards: they come after evidence is everywhere.
- Contents as a lens (a door): after progress and holds prove themselves.
- Template and instances: only meaningful with mirrors.
- Mirrors and "report to the program": the moat; it needs its own privacy decision.
- Made from a form: a public endpoint and abuse limits.
- Votes and a timer: workshop tools, kept per person.
- A room inside the card.
- "A kind of" inheritance: build it with or after stage 3 of the plan, not first.

**NO (gimmicks or traps)**
- Formulas, AND/OR builders, rules that fire rules, rules that write a status.
- Validators that block by default.
- Per-field visibility for now.
- Transcluding a document's sections.
- Custom face layouts.
- Two-way sync with Jira or CRMs.
- Network numbers and loop detection.
- Daily notes as an inbox.
- AI attributes that run by themselves.
- Stages per deck (values per place).

== 2. How the user's three answers change the first round ==

The first round was wrong in three places, and it should say so plainly.

1. **"Built into bundle types, own types later" was wrong.** It made depth something only *our* bundles get, which is exactly the "we can, they can't" the user rejects. Its open question 9 ("do own types get the fact sentence?") now has an answer: yes, from day one, in the same window. Every ability is a switch any type maker has, kept that way by a parity check: no ability ships without a stored form, a window switch, an agent tool and a lesson.
2. **"No status that moves by itself" was framed too broadly.** It read as if the system shouldn't propagate, when one truth is already how it works. A deck drop writes the card's one field and every view shows it. The real line is narrower: **a value someone sets is never overwritten by a count.** A maker who wants automatic gets a worked-out field instead, which is fully automatic and honest. So the user gets their ontology. The first round's caution only survives as "set or worked out, never both".
3. **"No Founder rewrite yet" was right about the code but wrong about the principle.** The six can stay in code for now. But a **round-trip test** must come now: the six, written as stored type docs, must read back the same through the path an accelerator's types take. Then the gap can only shrink. The first round treated parity as a someday todo; it is a rule from the first slice.
4. **The flows stay as targets, not as a delivery plan.** Friday review, Monday pipeline and lost → why are still how we judge success. But they are now built from switches anyone has, not hand-made per bundle.

What stays from the first round: a closed sentence (no builder), warn never block, a number that opens its cards, no formulas, no shallow sync, no stage that blocks, no nested canvases yet.

== 3. The ontology rules (one truth) ==

- **Every value is set, worked out, or suggested, never two at once.**
  - **Set:** stored once on the card and shown in every view. A deck drop, a panel edit and an accepted agent proposal are all sets.
  - **Worked out:** computed when read from links, members, parts, evidence or rows. Never stored, so it is always current everywhere and follows undo. The deck refuses a drop on it and says why.
  - **Suggested:** shown beside a set value when the worked-out one disagrees. One press sets it.
- **What propagates:** nothing is copied. Views read the one field. Worked-out values change everywhere the moment an input changes.
- **What writes other cards:** only an offer (cascade) on entering a stage. It is previewed with each card untickable, the trigger and everything it writes are one batch and one undo step, each written field says why, and a cascade never starts another.
- **Along links: flag, don't change.** A blocker reopening lights a lamp on what waits for it. It never changes that card's status.
- **Meanings make it one system.** Every bundle keeps its own words (`won`, `shipped`, `answered`). Counts, decks, "Waiting for you" and the agent read the meaning.
- **Constraints warn.** The rules check shape only.

Why: one truth without surprise. Nobody's judgement is replaced, every automatic thing can be explained ("worked out from 3 findings"), and undo stays one step.

== 4. Three directions to show side by side ==

All three share the base: stage meanings, the grown relations and the new field kinds. They differ in which abilities lead and what a card's face says first. The same four example types appear in each, so they compare directly: **Feature** (Product), **Deal** (Sales), **Finding** (Research), **Startup** (an accelerator's own type).

**Direction A: "The card counts" (numbers and time)**
Idea: every card works out one true number and a lamp, and is honest about time.
Abilities: stage with time, counted facts, progress, target, readings, compared with last time, depends on, money.
- **Feature.** At rest: `asked by 14 · €60k`, a `building 9d` lamp. Opened: the facts, each a list of cards; its requests by account; `blocked by 1`.
- **Deal.** At rest: `proposal · 12d` with an amber stalled lamp, `€18k`. Opened: its stage history and the account it belongs to (one slot).
- **Finding.** At rest: `seen in 5 · newest 2d`. Opened: the counted sources.
- **Startup.** At rest: a small MRR line, `+12% wk`, `6/10 customers · 3 wks left`. Opened: readings as rows; targets.
- **Connected moment.** Deniz drags Acme's deal to `lost` on the pipeline deck. On the plane the card greys to `lost`. The Account goes `2 open · €30k` → `1 open · €12k`. The deck's column sums change. The stalled lamp goes out of "Waiting for you". Nothing was written but the one stage.
- **Author's window.** A "What it says" page: up to 3 fact sentences from menus (`[count] of [deals, part of this] [worth] [not done]`), a headline picker, a lamp picker (stalled after N days, date passed, blocked). The live card updates as they pick.

**Direction B: "The card proves" (evidence and how sure)**
Idea: every card is a claim that shows how well it is backed, and opens to the proof.
Abilities: evidence with source and weight, how sure worked out, a worked-out state, relations that feed evidence, needs a source, supersedes, an experiment with a pass line.
- **Feature.** At rest: a sureness bar `strong · 6 sources`, `rests on 2 validated`. Opened: evidence by source, each quote playing its moment.
- **Deal.** At rest: `why they buy: 3 quotes · 1 against`. Opened: the call's lines as evidence.
- **Finding.** At rest: `solid · 5 interviews, 2 segments`, or `no source` lit. Opened: sources, `replaced by →` if retired.
- **Startup.** At rest: `riskiest: pricing · untested`, `2 tests running, day 4/14`. Opened: assumptions ranked by risk, pass lines.
- **Connected moment.** Selin marks a Finding `solid` on the research deck. The Problem it supports reads `testing +3 → +4`, and its bar fills. The Question that links it reads `open · looks answered (2 solid) · set`. The feature resting on that problem moves up in the priorities deck's suggested order (yellow, never written).
- **Author's window.** A "What counts as proof" page: takes evidence (on), which sources count as strong, weight per piece (on or off), state worked out (`answered when any linked finding is solid`) or set, which relations feed evidence.

**Direction C: "The card contains" (boxes in boxes)**
Idea: a card is a container. What it holds, its parts and its list *are* its meaning, rolled up and opened as a lens.
Abilities: parts for any type, holds, a list inside (tick, owner, due; scored; matched), progress from contents, contents as a lens, a page inside, template and instances later.
- **Feature.** At rest: `4 parts · 3 done`, a thin bar. Opened: the parts tree, the must-haves list, the spec page.
- **Deal.** At rest: `diligence 18/24 · legal open 6d`. Opened: the checklist grouped by area; `open as table`.
- **Finding.** At rest: `holds 7 quotes`. Opened: the quotes as a frame, the write-up page.
- **Startup.** At rest: a frame on the cohort plane, `milestones 3/5 · 1 blocked`. Opened: milestones as a deck by stage, beside the canvas.
- **Connected moment.** The release's last bug is dragged to `fixed` on the bug deck. The Release frame reads `9/9 done`, its state (worked out: done when all members are done) turns `ready` everywhere, and its offer "mark the 7 features shipped?" waits in its panel.
- **Author's window.** A "What it holds" page: parts (of what, how deep), holds (which types, frame or folded), a list (row name, fields, tick, scored, matched to a type), progress from (members, parts or rows), its lens (deck, table, timeline).

Honest note: A and B are closer to what people use every week. C is the most visibly different from Miro, and the user's own examples point to it. A mixed pick (C's contains + A's counts) is likely. The preview should let them combine.

== 5. The first slice, and open questions ==

**First slice (about two weeks, the same whichever direction is picked):**
1. **Stage meanings.** A stage field on any type. Each value mapped to a meaning, guessed for existing types and confirmed in the window. `stageAt` kept. The deck's finished column and "done" counts read meanings.
2. **Date and money field kinds** for own types. Dated cards drawn on timelines.
3. **Counted facts for every type**, in the window as one closed sentence, up to 3 per type. A press on a number lists its cards. The bundle types ship theirs filled in.
4. **Guards:** the round-trip test (the four bundles written as stored docs, read back the same) and the parity check, for these new pieces only. The full ability registry comes next.

Then the picked direction's lead ability: A the stalled and blocked lamps; B evidence on any type with how sure; C parts for any type with progress.

It ships with what the project's rules require: a D-number, card-types.md and bundles.md, gallery states of the faces, the lesson bumped, a flow, a situation in Pazar's world, and the agent's `get` labelling set and worked out. Run measure:loads before and after: facts over links need one edges-by-card index and memoising (D-287).

**How we'd know:** the user runs a Friday review and a Monday pipeline on a seeded workspace from the faces alone. An accelerator-style type made in the window does everything a bundle type does.

**Open questions for the user:**
1. "Set or worked out, never both, suggestions beside": is this the connected system you mean? (Recommended: yes.)
2. Which direction leads: A, B, C, or C's contains plus A's counts?
3. Should a cascade ever run without its preview? (Recommended: never.)
4. "A kind of" (one parent, 2 levels) replacing role, after the registry? (Recommended: yes.)
5. Person fields in NEXT, or later because of privacy?
6. Money: one currency per workspace? (Recommended: yes.)
7. Sharing a bundle: by link first, a public gallery later? (Recommended: yes.)
8. Should an accelerator ever see across its founders' workspaces? (Recommended: only as an owners' opt-in of chosen fields, decided on its own later.)
9. Lamps in "Waiting for you": only stage meanings and dates on the server at first, to cap its cost? (Recommended: yes.)

## The ability catalog

ABILITY CATALOG FOR NORTH STAR'S CARDS (research only; no files edited)

Read: docs/specs/card-depth.md (its recommendation), src/model/cardTypes.ts (FieldKind, TypeList, TypeAbilities, PanelItem, TypeRelation), plus the five colleagues' reports in the brief.

== 0. Four rules every ability below follows ==

**R1. An ability is a switch any type can turn on, with at most 3 settings picked from menus.** There are no formulas, scripts or rule builders. If a type in our bundles has it, the card types window, the stored type doc and the agent's `create_card_type`/`update_card_type` have it too. A parity check (like check:kit) refuses an ability missing any of the three. The Founder six get a same-shape test: written as stored type docs, they must read back the same. That makes "an accelerator gets everything" something the checks enforce.

**R2. Every value is one of three kinds, never two at once.** This answers the user's point 2 ("connected, one truth"):
- **Set.** A person, or a proposal they accepted, writes it once, and every view reads that one field. A deck drop is a set, so a status changed on a deck shows everywhere. This already works today.
- **Worked out.** Counted from links, members, parts, evidence or rows when read. It is never stored, so it is always current everywhere and follows undo.
- **Suggested.** A worked-out value that disagrees with a set one appears beside it with one press to accept (`looks answered · set`).

A type maker picks per field whether it is set or worked out. A field that is set is never overwritten by a count. That was the only thing "never by itself" meant.

**R3. Writing along links is an offer (a cascade).** It runs on entering a stage, from any view (deck, panel, agent). It shows a preview with every card it touches, each one untickable. Trigger and cascade are one batch and one undo step. Each written field remembers why ("shipped · from Release 2.1"). One hop only: a cascade never starts another. A bundle maker may tick "accept by default", but the preview still shows. The one exception that writes without asking is an objective rule the maker switched on (§B, 10).

**R4. Abilities store only in homes that already exist:** `values`, card keys, `items` (lists), `evidence`, `edges`. So none adds a listener. Read-time facts are memoised on their inputs (D-287). Panel views are later parts; face parts stay in the workspace chunk.

**Foundations: field kinds, not abilities, but many abilities need them.** Own types today get text, long, number and choice. Add `date`, `choices`, `check`, `link` (an address) and **`card of type X`** (a picker of cards, a new value made as you type). `person` is listed with ability 33 because of privacy. Open as many of the six's FieldKinds to own types as we can; it is cheap and it closes a "we can, they can't" gap.

Legend:
- **Exists:** yes / part / no.
- **Market:** *loved* = strong use or praise elsewhere; *mixed*; *untested* = our idea, no market proof.
- **Cost:** S (a few days) / M (one to two weeks) / L (more, or rules, privacy or server work).

== A. STRUCTURE: what a card is made of and belongs to ==

**1. Holds cards** · Exists: yes (D-531) · Market: loved (Miro frames, Anytype collections) · Cost: S to open further
- **On the card:** drawn as a frame round its members, or folded as a card of rows. The band carries what it works out.
- **Examples:** Package (Founder), Release (Product), Cohort (an accelerator), Workstream (a consultant).
- **Settings:** which types it may hold; framed or folded by default; whether members' parts come along.
- **Ontology:** worked out: members by stage (`7/9 done`), sums of members' fields (via 25). Offer on entering a stage: "set the members to X?" (R3).
- **Agent:** groups cards into one with `group as`; reads members through `get`.

**2. Has parts (a tree inside)** · Exists: part (the six only; ownTypes.ts sets `parts: false`) · Market: loved (Notion sub-items, Jira, Linear) · Cost: M
- **On the card:** the card folds its parts as a tree; a part says `part of ↑`.
- **Examples:** issue tree (consultant), opportunity tree (product), Question → sub-questions (research).
- **Settings:** part of what (its own type, or a named one); folded by default yes/no; depth at most 3.
- **Ontology:** "part of" is transitive, so a part of a part counts toward the root. Works out `4 branches · 1 open` with 26. Deleting asks about the parts.
- **Agent:** breaks a card into parts (proposal); reads the tree.
- **Note:** the first gap to close for parity.

**3. A list inside** · Exists: yes (one plain list for own types, `rows`) · Market: loved (checklists, diligence lists) · Cost: S
- **On the card:** rows that live only in the card, each with up to 6 fields. They grow on the face (`onFace`) or show only in the panel.
- **Examples:** diligence checklist (VC), launch list (product), a demo-day readiness list (accelerator).
- **Settings:** the row's name (one/many); its fields; grouped by.
- **Ontology:** worked out: `18/24 ticked`, `legal open 6 days` (with a `check` field and 11).
- **Agent:** adds rows (`listRows`).
- **Grow it:** a tick per row with an owner and a due day makes it a real checklist.

**4. Matched list (rows ≈ another type's cards)** · Exists: part (only through the role `rival`) · Market: loved inside Productboard and Kompyte-style tools; untested as a general switch · Cost: M
- **On the card:** each row is matched to a card of a chosen type (`≈ our feature`). That card shows `≈ theirs · 3`.
- **Examples:** competitor features (Founder), a request's "what it maps to" (Product), a job ad's skills ≈ our team's (hiring).
- **Settings:** the matched type; grouped by.
- **Ontology:** two-way, worked out: "met by N rivals", white space (`◇ N open`).
- **Agent:** proposes matches. These show as *unverified* until a person accepts each, and are counted apart (Productboard's way).

**5. Scored list (rows become a matrix's rows)** · Exists: part (only a feature's must-haves, kept as `criteria` on the card) · Market: loved in decision matrices; untested as a switch · Cost: M
- **On the card:** rows a matrix unfolds under the card and scores; the card's cell reads from them.
- **Examples:** a feature's must-haves, a vendor's requirements (buying), a grant's criteria (an applicant).
- **Settings:** the score's kind (scale / number / check); shown on the face yes/no.
- **Ontology:** worked out: the card's score in any matrix, `◇ N open`.
- **Agent:** scores cells with the source given.
- **Code:** move `criteria` into `items` (`list: 'criteria'`) so the rules don't need a type name.

**6. A page inside** · Exists: no (documents are separate) · Market: loved (Notion pages, Attio notes on a record) · Cost: S to M
- **On the card:** a write-up that belongs to this card alone (memo, interview notes, rationale). It opens from the panel with the live writer (D-373/D-374), and its first line shows as a quiet line on the face.
- **Examples:** investment memo on a Deal (VC), decision record on a Decision (any team), study plan on a Study (research).
- **Settings:** a starting outline (the type's own template headings); shown on the face yes/no.
- **Ontology:** `[[card]]` mentions inside the page become links of a chosen kind (with "Needs a source", 22). The page is a document with `cardId`, so it is found by search and exported.
- **Agent:** drafts and edits the page as a proposal (see 41).

**7. Opens into a room (its own plane)** · Exists: no · Market: mixed (Heptabase nested whiteboards loved by some; card-depth.md said "no flow needs it yet") · Cost: L
- **On the card:** the card is a door. Double-click and its inside is a canvas. Zoomed out, only its headline (47) shows.
- **Examples:** a Workstream (consultant), an Experiment's whole setup (founder), one Startup's room on a cohort canvas (accelerator).
- **Settings:** what is copied in when it opens the first time (a starter layout from the bundle).
- **Ontology:** cards inside count as its members, so it reads like 1, worked out.
- **Agent:** builds the room from the bundle's starter.
- **Bold:** encapsulation made literal. Build only after 1, 26 and 47 prove themselves.

**8. Template and instances** · Exists: no · Market: loved where it exists (Notion database templates; Jira issue templates); the "master knows its copies" part is untested · Cost: M
- **On the card:** a master card makes copies with their own state, linked to it. The master shows `14 of 20 done`. A copy shows `from: First 10 users`.
- **Examples:** a milestone given to every startup (accelerator), a standard workstream per client (consultant), a recurring interview script (research).
- **Settings:** which fields copies keep in step with the master (its name, pass line), and which are their own (stage, numbers).
- **Ontology:** fields kept in step are *read* from the master, never copied, so one truth holds. Progress across copies is worked out.
- **Agent:** "give this milestone to everyone in the cohort" (one preview).

**9. Replaced by (supersedes)** · Exists: no · Market: loved in decision logs (ADRs); untested on canvases · Cost: S
- **On the card:** a new card replaces an old one. The old one is drawn struck through with `replaced by →` and stays readable.
- **Examples:** Decision (any team), Insight retired by a newer one (research), a pivot's new Idea (founder).
- **Settings:** whether the old one keeps counting in facts (default: no).
- **Ontology:** links into the old card are offered to move to the new one (R3). Counts skip replaced cards. The finder answers "which one holds now?".
- **Agent:** always reads the one in force, and says when an answer rests on a replaced one.

== B. TIME AND LIFECYCLE ==

**10. Has a stage (with meanings)** · Exists: part (a status for tested types; each type names its stage differently) · Market: loved (Linear and Jira status categories, Fibery Workflow) · Cost: M
- **On the card:** one choice field marked as *the* stage, drawn as the face's lamp or head.
- **Examples:** Deal `lead → met → proposal → won/lost` (sales), Startup `discovery → traction → demo-ready` (accelerator), Release `planned → in test → out`.
- **Settings:**
  - the steps' own names;
  - each step's meaning: `not started · going · done well · dropped`;
  - optional: an objective rule that moves it (pick one: all members/parts done → a chosen step; every row ticked → a chosen step; end date passed while going → a chosen step).
- **Ontology:** the meaning is what lets the whole system read every bundle's words: decks' finished column, `N open` counts, "Waiting for you", the agent. A deck drop writes the field once, and every view shows it.
  - An objective rule writes one undo step, says "moved by rule · switched on by Ayşe", and can be switched off. It never moves a *judgement* (validated).
  - Linear's "parent done when children done" is this rule.
- **Agent:** reads meanings, never the words; proposes moves.
- **Open question (from Attio):** may a stage belong to a *deck* rather than the card (one candidate in two pipelines)? Recommended: card by default, per deck later only if asked.

**11. Knows how long** · Exists: no · Market: loved (CRMs' stalled deals, Linear's stale issues) · Cost: S to M (a rules change)
- **On the card:** stores `stageAt`. The face reads `in proposal 12d`. A lamp lights past N days.
- **Examples:** Deal (sales), Startup stuck at "pre-launch" (accelerator), Interview "done 3 days, nothing taken" (research).
- **Settings:** days before the lamp, one number per step or one for all.
- **Ontology:** worked out; feeds "Waiting for you" and the glance server (which only needs dates and meanings).
- **Agent:** morning note: "3 deals stalled".

**12. Dated (a day or a span)** · Exists: part (tasks only on timelines) · Market: loved (every timeline/calendar view) · Cost: S to M
- **On the card:** one date or start–end. The card is drawn on timelines beside tasks; the face shows `in 9d` or `2 Mar`.
- **Examples:** Milestone (accelerator), Release (product), Event or Campaign (marketing).
- **Settings:** a day or a span; which field.
- **Ontology:** a date passed lights a lamp (worked out). With 32 (depends on), a slip shows on everything after it (flag, never moves dates).
- **Agent:** reads what's due; proposes new dates.

**13. Decide by / expires** · Exists: no · Market: untested (the idea comes from research repositories retiring insights) · Cost: S
- **On the card:** after a date, the card says `expired: test again or drop` and greys a little. It no longer counts as fully sure (21).
- **Examples:** Assumption (founder), Insight older than 6 months (research), a quote valid for 30 days (sales).
- **Settings:** how long after made or after last checked; what it asks on expiring.
- **Ontology:** counts and confidence treat expired cards as weak, worked out. Never changes the status.
- **Agent:** lists stale beliefs in `/review`.

**14. Repeats** · Exists: no · Market: loved (Notion repeating templates) · Cost: M
- **On the card:** on a rhythm, the card makes its next one from the type's starting content, linked to the last (`← last week`), half filled from it.
- **Examples:** Weekly update (founder in a cohort), Steering note (consultant), Sprint review (product).
- **Settings:** rhythm (weekly / every two weeks / monthly, a day); which fields carry over.
- **Ontology:** a chain of dated cards, so 28 (compared with last) works.
- **Agent:** pre-fills the new one from what changed this week (a proposal).
- **Note:** made when the workspace opens or by the server; decide which.

**15. Check-in (asks its owner on a rhythm)** · Exists: no · Market: loved in Linear project updates (a reminder when due); untested on cards · Cost: M to L
- **On the card:** every week the card asks its owner one question ("this week's number?", "still true?"). It appears in their "Waiting for you". The answer is written as a dated reading (27). Unanswered, the card *says* `not answered`.
- **Examples:** Startup's weekly KPI (accelerator), Metric watch (product), Assumption "still true?" (founder).
- **Settings:** the question; rhythm; who answers (owner, 33).
- **Ontology:** fresh readings feed 26–28 everywhere.
- **Agent:** may answer from data it can see, as a proposal.

**16. History on the card** · Exists: no (undo only) · Market: loved (Attio record timeline, Fibery history) · Cost: M
- **On the card:** in the panel, who changed what and when, including moves by rules and cascades with why. A pass line changed after a test started reads `line moved after start`.
- **Examples:** any tested card; Deal; Decision.
- **Settings:** on/off; which fields are watched.
- **Ontology:** an append-only log per card (a change log exists today for workspaces; extend it).
- **Agent:** answers "why did this change?"

**17. Health and an update** · Exists: no · Market: loved (Linear project updates, Productboard feature health) · Cost: S
- **On the card:** the owner picks `on track · at risk · off track` and writes two lines. The face shows the lamp and its age. Past due, it greys.
- **Examples:** Workstream (consultant), Release (product), Startup (accelerator staff).
- **Settings:** rhythm the update is due.
- **Ontology:** a holder can show the worst health of its members, worked out.
- **Agent:** drafts the update from what moved (a proposal).

**18. Gate (a milestone with checks)** · Exists: no · Market: mixed (stage gates widely used; Jira validators hated) · Cost: M
- **On the card:** a card that stands before a stage and holds its checks: members done, a sign-off (35), a target reached (25). The face shows `2 of 3 met`.
- **Examples:** Demo-day gate (accelerator), Funding stage (corporate innovation), Launch gate (product).
- **Settings:** its checks, picked from those three; whether moving past it warns (default) or blocks (the bundle maker's choice, rarely).
- **Ontology:** worked out: `met / not yet`. Cards moved past it while not met carry `past gate unmet`.
- **Agent:** says what is missing for the gate.

== C. EVIDENCE AND TRUTH ==

**19. Takes evidence (with source and weight)** · Exists: part (customer, problem, idea and tested own types; no weight) · Market: loved (Dovetail highlights, Productboard insights, Fibery Highlights) · Cost: M
- **On the card:** evidence for/against, each with its source: a document, a link, a media moment (a quote plays its 12 seconds), a card. Reads `+5 −1`.
- **Examples:** Problem (founder), Finding (research), Request (product), Objection (sales).
- **Settings:**
  - weight per piece on or off (nice to have / important / critical, as Productboard);
  - which sources count.
- **Ontology:** separate from status: a type can take evidence without being tested. Counts, weights and how sure (21) are worked out. A relation may feed it: "a Finding that `supports` a Problem counts as its evidence".
- **Agent:** turns transcript lines into evidence as unverified proposals (accepted per piece).

**20. Runs as an experiment** · Exists: part (status + evidence; no pass line, no end) · Market: loved as a method (Strategyzer Test Card); untested in software · Cost: M
- **On the card:** what must be true, how we test, what we measure, the pass line (set *before* it starts, then locked into history, 16), start and end date. While running, a timer shows `day 4 of 14`. At the end it reads `passed / failed` against the line.
- **Examples:** Test (founder), A/B test (product), Pilot (sales/corporate).
- **Settings:** what it tests (a must link to a type); a metric field; whether the end date asks for a reading.
- **Ontology:** at `read`, it offers "log as evidence on the card it tests?" (R3). It never sets the tested card's status.
- **Agent:** writes a test card from an assumption; reads the result.
- **Note:** card-depth asked "a Test type or an ability?". This catalog says ability.

**21. How sure, worked out** · Exists: part (`confidenceOf`, the validation-based rule) · Market: loved where legible (Productboard's breakdown on hover) · Cost: S
- **On the card:** `strong: 6 interviews, 2 segments` versus `weak: 1 founder said`, worked out from the number, kind, weight and age of sources. A hover shows the breakdown.
- **Examples:** Finding (research), Assumption (founder), claims in a memo (VC).
- **Settings:** which source kinds count as strong.
- **Ontology:** worked out only; feeds priorities (P1–P3 suggested) and risk (31).
- **Agent:** says how sure, with the sources.

**22. Needs a source** · Exists: no · Market: untested (consulting practice: every slide's claim sourced) · Cost: S
- **On the card:** a claim shows `no source` until something backs it: a document, link, evidence or media moment. A holder counts `3 claims unsourced`.
- **Examples:** Claim on a memo (VC), Slide in a storyline (consultant), Market size (founder).
- **Settings:** what counts as a source.
- **Ontology:** worked out lamp; the agent's `query` finds every unsupported claim before a meeting.
- **Agent:** searches for a source and proposes it, marked unverified.

**23. Disagrees (across links)** · Exists: part (the `!` inside one card's evidence) · Market: untested · Cost: S
- **On the card:** a link kind `contradicts` between cards. Both show `! disagrees with …`.
- **Examples:** two Insights (research), two Decisions, a Finding vs an Assumption.
- **Settings:** none beyond on/off.
- **Ontology:** each lowers the other's how-sure until one is replaced (9) or dropped.
- **Agent:** finds likely contradictions and proposes the link.

== D. NUMBERS AND ROLL-UPS ==

**24. Counted facts** · Exists: part (`factsOf`, fixed per role) · Market: loved (rollups everywhere) and complained about where they are free-form · Cost: M
- **On the card:** up to 3 facts, each one sentence from menus:
  - `[count | sum | latest | soonest | share done]`
  - `of [a relation's cards | members | parts | evidence | rows]`
  - `[field]`
  - `[all | not done | done]` (by 10's meanings)

  A press on a number lists the cards behind it.
- **Examples:** Feature `asked by 14 · €60k` (product), Account `2 open · €30k` (sales), Objection `lost 4 deals` (sales).
- **Settings:** that one sentence, up to 3 times.
- **Ontology:** worked out; may read another worked-out value one step deep, never in a circle (the window refuses it).
- **Agent:** reads facts through `get`; argues with numbers.
- **Note:** card-depth's slice. Open it to own types from day one (R1).

**25. Progress from what it holds** · Exists: no · Market: loved, and badly wanted where missing (Atlassian's 660-vote rollup gap) · Cost: S (once 10 exists)
- **On the card:** `7/9 done`, a thin bar, from members, parts or list rows by their stage meaning. Optionally weighted by a number field (points, worth).
- **Examples:** Release (product), Question answered by sub-questions (research), a cohort's milestones (accelerator).
- **Settings:** from what (members / parts / rows); weighted by (none or a number field).
- **Ontology:** worked out; it can drive 10's objective rule ("all done → done") if the maker switches it on.
- **Agent:** reports progress.

**26. Target** · Exists: no · Market: loved (OKR tools, Linear goals) · Cost: S
- **On the card:** a number against a goal as a bar, with its due day: `6/10 · 3 weeks left`.
- **Examples:** KPI (accelerator), Metric (product), Quota (sales).
- **Settings:** the field; the target; the due day; higher or lower is better.
- **Ontology:** worked out: `reached` (an objective check, so a gate or a rule may read it).
- **Agent:** says what is behind target.

**27. Readings over time** · Exists: no · Market: loved (investor-update tools, metric trackers) · Cost: M
- **On the card:** dated values (typed, pasted, from a check-in) drawn as a small line on the face.
- **Examples:** MRR (founder), Activation (product), a Startup's weekly number (accelerator).
- **Settings:** the unit; how many to show.
- **Ontology:** the latest reading *is* the field's current value, one truth. Stored as rows in `items` with a date.
- **Agent:** reads trends; reads a pasted table into readings.

**28. Compared with last time** · Exists: no · Market: loved (metrics first in updates) · Cost: S (on 27 or 14)
- **On the card:** the face shows the change since the last reading or the previous card in its chain: `MRR +12% wk`.
- **Examples:** Weekly update, KPI, Account worth.
- **Settings:** compared with (last reading / last week / last chain card).
- **Ontology:** worked out.
- **Agent:** writes the "what changed" line.

**29. Worth (money that adds up)** · Exists: no (numbers have no unit) · Market: loved (CRMs) · Cost: S
- **On the card:** a number field marked as money with a currency. Decks sum their columns; holders sum members; 24 sums along links (`would unblock €60k`).
- **Examples:** Deal (sales), Grant (nonprofit), Budget line (innovation).
- **Settings:** the currency (one per workspace, recommended).
- **Ontology:** sums worked out everywhere it is held or linked.
- **Agent:** reads worth, never converts currencies by itself.

**30. Has a plan** · Exists: yes (priority, impact, effort) · Market: loved (RICE/ICE everywhere) · Cost: none (already open to own types)
- **On the card:** the plan on the face and a priorities deck.
- **Examples:** Feature, Package, own planned types.
- **Settings:** which of the three fields.
- **Ontology:** the suggested order (impact × confidence ÷ effort), worked out, never written.
- **Agent:** proposes the plan.

**31. Ranked by risk** · Exists: no · Market: loved as a method (Bland's assumption map); untested as a computed place · Cost: S
- **On the card:** importance × evidence, worked out from a field and 21. The card places itself on a matrix by itself; the face says `test first`.
- **Examples:** Assumption (founder), Risk (corporate), Hypothesis (consultant).
- **Settings:** which field is importance.
- **Ontology:** worked out; a matrix can take "risk" as an axis.
- **Agent:** picks the next thing to test.

== E. PEOPLE AND WORK ==

**32. Depends on / blocks** · Exists: no (no link kind) · Market: loved, used daily (Linear, Notion dependencies) · Cost: M
- **On the card:** a link kind with a lamp: `blocked by 2`. It turns green when the blocker reaches a `done` meaning. On timelines it is drawn as an arrow.
- **Examples:** Milestone order (accelerator), Release features (product), Workplan steps (consultant).
- **Settings:** which types may block which.
- **Ontology:** flag, never change: a blocker reopening lights the lamp again. A date slip is flagged on what follows.
- **Agent:** names what is blocked before a release.

**33. Owner and people fields** · Exists: no (tasks have `givenTo`, cards don't) · Market: loved (everywhere) · Cost: M (privacy: members only, as Talk)
- **On the card:** who holds it (a square on the face) plus named people fields (mentor, reviewer).
- **Examples:** any card; Deal owner; Startup's mentor.
- **Settings:** people fields' names; one or many.
- **Ontology:** "mine" filters on any type; 15, 34, 35 and 41 need it; "Waiting for you" reads it.
- **Agent:** assigns as proposals.

**34. A live question to a person** · Exists: no · Market: untested (close to Linear Asks) · Cost: M
- **On the card:** the card carries a question to a named person. It sits in their "Waiting for you" until answered. Then the answer is written on the card, dated, and the lamp goes out.
- **Examples:** Ask (founder → mentor), Clarification (staff → founder), Research request (product → researcher).
- **Settings:** who may be asked (members, a people field); a due day.
- **Ontology:** answered / waiting, worked out; counts on holders (`3 asks waiting`).
- **Agent:** may draft questions; never answers for a person.
- **Bold:** turns office-hours follow-ups into objects.

**35. Sign-off** · Exists: no · Market: mixed (approvals are common; heavy flows are hated) · Cost: M
- **On the card:** named people must agree. The face reads `waiting for Can and Lea`.
- **Examples:** Funding gate (innovation), IC decision (VC), Decision record.
- **Settings:** who signs (people field, or roles: owners); all or one of them.
- **Ontology:** feeds 18 (gates). Moving past it without agreement warns (the maker may choose block). Each signature goes into history (16).
- **Agent:** reminds; never signs.

**36. Tasks from the card** · Exists: yes (D-254: a card lists its tasks, `☐ 2/5`) · Market: loved · Cost: none
- **On the card:** its tasks and `☐ 2/5`; `+ test it`, `+ log what it taught`.
- **Settings:** the starting tasks a new card gets (the type's checklist). New: S.
- **Ontology:** progress worked out.
- **Agent:** makes tasks.

**37. Kept for some (per field visibility)** · Exists: no · Market: untested in this form (Attio and Fibery have field permissions) · Cost: L (rules)
- **On the card:** a field or a note only some roles see: staff-only notes, a partner's score.
- **Examples:** Startup (accelerator staff), Deal (VC partners).
- **Settings:** which roles see it.
- **Ontology:** needed with 46 (mirrors).
- **Note:** the cost lives in firestore.rules; probably a sub-document.

== F. INTERACTION AND DECISIONS ==

**38. Votes** · Exists: no · Market: loved by facilitators (FigJam, Miro); they ask for kept and compared rounds · Cost: M
- **On the card:** a round across a plane or holder. Each person has N dots. Votes are hidden until the round closes, then kept on the cards as a dated number (`7 votes · 12 Mar`). Rounds can be compared.
- **Examples:** Ideas in a workshop (founder), Features (product), Demo-day order (accelerator).
- **Settings:** dots per person; hidden until closed yes/no; one per card or several.
- **Ontology:** per-person storage (FigJam's lesson: shared counters lose votes); the result is a reading, so 24 and 28 apply.
- **Agent:** sums and reports; never votes.

**39. Scored by several (a rubric)** · Exists: no · Market: loved in applications and IC tools · Cost: M
- **On the card:** the type names 3–5 criteria. Each person scores alone. The card shows the average and the **spread**; a wide spread is lit.
- **Examples:** Application (accelerator), Deal at IC (VC), Idea in a portfolio review (innovation).
- **Settings:** the criteria; the scale; hidden until all scored yes/no.
- **Ontology:** worked out: average and spread. The disagreement is the agenda.
- **Agent:** summarises the spread with each person's note.

**40. The card's own buttons (make linked)** · Exists: no · Market: loved by builders (Coda, Notion buttons, Tana commands); scripted ones break · Cost: M
- **On the card:** up to 3 one-press verbs on the type, picked from fixed actions:
  - "make a linked [type], carrying [fields]"
  - "log as evidence on [relation]"
  - "set [field] to [value]"

  Each is one undo step.
- **Examples:** Lead → Deal (sales), Test → Learning (founder), Nugget → Insight (research).
- **Settings:** the verb; its target; the fields carried.
- **Ontology:** the new card is linked with a chosen kind.
- **Agent:** has the same verbs as tools.

**41. Ask on entering a stage (offers)** · Exists: no · Market: loved where light (CRM "lost reason"); hated as Jira post-functions · Cost: M
- **On the card:** entering a step can ask for one thing:
  - lost → why? (make or pick an Objection)
  - out → `2 bugs open, ship anyway?`
  - done → "mark the members done?"
- **Settings:** up to 3 offers per step (R3).
- **Ontology:** cascades with preview, one hop, one undo step. Works from any view: deck, panel, agent.
- **Agent:** proposes the stage change with its cascade inside one preview.

**42. Write it up** · Exists: part (the agent writes documents) · Market: loved (AI drafts in CRMs, Notion AI) · Cost: S
- **On the card:** "write it up" drafts a document from the card, its inside and its links (memo, update mail, release notes, readout), as a proposal. Pairs with 6.
- **Settings:** the kind of write-up and its outline (the bundle's).
- **Agent:** it *is* the agent, with the type's outline.

**43. Timebox** · Exists: no · Market: loved by facilitators (FigJam timer) · Cost: S
- **On the card:** a holder or plane gets a timer everyone sees. At zero it closes its vote (38) or locks adding.
- **Examples:** a workshop round, a design sprint step.
- **Settings:** the length; what ends with it.
- **Ontology:** none written beyond closing a round.
- **Note:** only the person who started it stops it (FigJam's complaint).

== G. OUTSIDE WORLD AND MEDIA ==

**44. Made from a form** · Exists: no · Market: loved where it exists (Linear Asks, Airtable forms) · Cost: L (a public endpoint, abuse limits)
- **On the card:** a link anyone can fill (an application, a screener, feedback). Each answer becomes a card of this type in a chosen holder, marked `from the form`.
- **Examples:** Application (accelerator), Participant (research), Request (product).
- **Settings:** which fields are asked; where answers land; open or closed.
- **Ontology:** answers land as set values; then 39 or 10 take over.
- **Agent:** sorts and deduplicates (`≈ use that one`).

**45. Watches a link** · Exists: yes (M5: a site's picture kept by day, `two days`) · Market: loved in competitive intelligence tools · Cost: S to widen
- **On the card:** a card's address is watched on a rhythm when asked; changes since last time show as a lamp.
- **Examples:** Competitor's pricing page (founder), a Rival's job page (sales), a Regulation page (corporate).
- **Settings:** which field holds the address; rhythm (daily limit stays).
- **Ontology:** a change can be offered as evidence on linked cards.
- **Agent:** reads what changed, as information only.

**46. Mirrored into another workspace** · Exists: no · Market: untested (no whiteboard has it; Airtable sync is the nearest) · Cost: L (rules, privacy, server)
- **On the card:** a card in a founder's workspace appears on the accelerator's cohort canvas, read only or with chosen fields. The founder updates once and staff see it live, with their own notes beside it (37).
- **Examples:** Startup + its KPI (accelerator), Portfolio company (VC), Client deliverable (consultant).
- **Settings:** which fields go; to which workspace; the founder's owners switch it on and can stop it.
- **Ontology:** one truth across workspaces. The mirror only reads.
- **Agent:** reads mirrors in the host workspace, never writes back.
- **Bold:** the biggest moat and the biggest cost. Its own decision; bundle-authoring's "report to the program" is the same thing.

**47. Mirrors a document's section** · Exists: no · Market: mixed (transclusion: Notion synced blocks loved by power users, feared on delete) · Cost: M
- **On the card:** the card shows one heading's section of a document live (the decision in a strategy doc, a spec's scope). Edited in the document, it changes on the card. The card links back to the place.
- **Examples:** Decision (from a strategy doc), Spec scope on a Feature (product), Thesis on a Deal (VC).
- **Settings:** which document and heading; shown on the face or in the panel.
- **Ontology:** one truth: the document owns the text, the card only shows it. A deleted section leaves `section gone`, never deletes the card.
- **Agent:** keeps a card and its document consistent by proposing links.

**48. Takes media in** · Exists: yes (media M3–M5: recordings, pins, lines as evidence) · Market: loved (Dovetail) · Cost: S to open as a switch
- **On the card:** the card holds its recording, video or pictures; lines become evidence (19) with their moment.
- **Examples:** Interview (research), Sales call (sales), Usability session (product).
- **Settings:** which media kinds; written-out lines yes/no (the cost and consent as D-521).
- **Ontology:** counts `quoted 5 times`.
- **Agent:** proposes nuggets from the lines.

== H. VIEWS AND DOORS ==

**49. Its own headline and lamp** · Exists: part (face slots: head, rows, foot) · Market: loved where simple (Linear's status icon) · Cost: S
- **On the card:** zoomed out, each card says one true thing. The type picks its headline from:
  - a fact (24)
  - its stage (10)
  - a target (26)
  - progress (25)

  and its lamp from:
  - stalled (11)
  - expired (13)
  - blocked (32)
  - a gate unmet (18)
  - no source (22)
- **Settings:** the headline; the lamp order. Never a free layout.
- **Ontology:** everything worked out, shown everywhere a card is drawn (plane, deck, table name, Talk badge).

**50. Its contents as a door (a lens)** · Exists: no · Market: loved (Notion's many views of one set) · Cost: M
- **On the card:** a press opens the card's members, parts, rows or readings as a deck by stage, a table, a timeline or a checklist, filtered to the card, beside the canvas.
- **Examples:** an Account's deals as a pipeline, a cohort as a deck by stage, a Release as a checklist.
- **Settings:** which lens for which contents (up to 2).
- **Ontology:** reads the same cards; a drop in the deck writes the card's stage once (one truth).

**51. A saved question** · Exists: no (filters pass, D-308; the finder isn't kept) · Market: loved (Tana search nodes, Anytype Sets, Obsidian Bases) · Cost: M
- **On the card:** the card *is* a question that lists matching cards live: "problems with no evidence", "deals stalled 14d", "claims without a source", "cards nothing links to". The face says how many; a press lists them.
- **Settings:** picked from menus only: type, stage meaning, lamp, has/lacks a link kind, tag. No AND/OR builder (at most 3 conditions, all must hold).
- **Ontology:** worked out; a review queue that keeps itself.
- **Agent:** makes one from a sentence ("show me what's stuck").

== 1. What the catalog says about the user's three points ==

**Point 1 (features, not types).** The highest-value new abilities, by how many jobs they cover and how often they are used:
1. Counted facts with the cards behind them (24), progress (25), and the headline and lamp (49): cheap, all worked out, no rules change.
2. A stage with meanings (10), knowing how long (11), dated (12), depends on (32): the lamps that feed "Waiting for you".
3. Evidence with source and weight (19), running as an experiment (20), how sure (21): the testing loop for founders, research and innovation teams.
4. Check-in (15), readings (27), compared with last (28), repeats (14): the weekly ritual every persona has.
5. Rubric scoring (39), votes (38), sign-off (35), gate (18): people deciding together, which is what accelerators and VCs need.
6. Template and instances (8), then mirrors (46): the cohort, the moat, the cost.

Bold ones to try as previews before deciding: a live question to a person (34), a card that mirrors a document's section (47), a saved question as a card (51), an experiment with a running timer (20), a room inside a card (7).

**Point 2 (ontology, connected).** Stored once and shown everywhere (R2) is already true and stays the backbone. Worked-out values are the cheapest and strongest kind of "connected": they never go stale and need no writing. Writing along links is an offer (R3). Writing a status by itself is allowed only for objective rules a maker switched on (10), never for judgements. Stage *meanings* are what make every bundle's own words part of one ontology.

**Point 3 (configurable for everyone).**
- R1, the parity check and the Founder same-shape test enforce it.
- First close today's gaps for own types: parts (2), the matched list without a role (4), the scored list (5), field kinds (date, choices, check, link, card-of-type), stage names with meanings (10), and roles split into abilities. code-fit's §2d shows how to do that split.
- Only then build new abilities, each as a module in one registry (`src/model/abilities/`), so each comes with its window row, agent tool, lesson, flow and situation together.

Kept out, as the market warns: formulas, rule builders, rules that fire rules, validators that block by default, free face layouts, shallow two-way sync with other tools.

Files read (absolute):
- /Users/atahankilic/Documents/north-star/docs/specs/card-depth.md
- /Users/atahankilic/Documents/north-star/src/model/cardTypes.ts

## The architecture

ARCHITECTURE: cards with abilities, one connected ontology, bundles anyone can make (research only, no files edited)

I read: docs/specs/card-depth.md (the recommendation), src/model/cardTypes.ts (CardTypeDef, TypeAbilities, roles, kinOf/andLike), and the five reports in the brief. Where the colleagues disagreed, I picked one answer and said why.

==================================================================
PART 1. THE ONTOLOGY: what a card is, how cards connect, how one truth runs
==================================================================

**The user is right, and the app already mostly works this way.** A card's status is one field on one card doc. A deck that uses that field as its columns writes it when a card is dropped. The plane, table, matrix, finder, Talk badge and agent all read that same field, so a change on a deck shows everywhere at once. The first round's "never moves by itself" meant only one thing: a person's judgement must not be overwritten by a count (a finding turned `validated` because 5 pieces of evidence exist). Below, that becomes a clear rule instead of a ban.

**1.1 The five things in the ontology**
- **Type.** Name, colour, sign, meaning, fields, abilities (Part 2), and optionally **a kind of** one other type. This is inheritance: one parent, at most 2 levels. A kind of X gets X's fields, relations, facts and abilities, and every view that takes X takes it too. This replaces `role` (today's `kinOf`/`andLike` is already a one-level version of it). `build` and `group` open up as "a kind of feature / package".
- **Card.** One doc in `cards`. Its values in `values`. One place, one truth.
- **Relation** (a typed link between two types), set on the map in the card types window:
  - from type → to type (a kind of a type counts too)
  - its **family**: one of today's 8 link kinds. The family gives colour, filter group and meaning, so the design stays fixed (D-394).
  - its **name both ways**, free: `blocks / blocked by`, `measures / measured by`
  - **how many** on each side: one or many. With "one", the panel shows a slot, the picker replaces instead of adding, and the map draws `1 — *`.
  - **must** (today's `expected`): warns only
  - **feeds** (optional): "counts as evidence for / against the card it points to". This is how relations and abilities join.
  - Edges in the data stay as they are. A relation is found by (from type, family, to type), and the window allows only one relation per family per pair, so no data move is needed.
- **State.** A type with a stage marks one choice field as its state. Each value gets one of four **meanings**: `not started · going · done well · stopped`. Bundles and the tested ability keep their own words (`won`, `fixed`, `shipped`, `answered`), but everything that counts "done" reads the meaning. This one small step is what lets a Release say `7/9 done` over features, bugs and requests that each use their own words.
- **Facts.** Values worked out from the ontology (Part 1.2). Never stored.

**1.2 Every value is one of three kinds, never two at once**
1. **Set.** A person writes it, or a proposal they accepted writes it. It is stored once, every view shows it, and it is one undo step. A deck drop is a set.
2. **Worked out.** It is computed when read, from links, members, parts, evidence or rows. It is never stored, so it can never disagree with its inputs, and it changes everywhere the moment an input changes, including on undo. Examples: `7/9 done`, `asked by 14 · €60k`, confidence, `in this stage 9 days`.
3. **Suggested.** A worked-out value that disagrees with a set one is shown beside it with one press to accept: `open · looks answered (2 solid) · set`. Nothing is overwritten.

A type maker chooses per field. If they want a state to be automatic, they make it **worked out** ("done when all members are done", "answered when any linked finding is solid"). Then nobody sets it, and a deck refuses a drop on it with the reason ("worked out from 3 findings"). That is the one honest refusal in the app. If people set it, nothing ever overwrites it. The trust problem only came from a field that was both, and that is no longer allowed.

This gives the user "automatic and connected" without the bad part. An accelerator that wants "a milestone is met when its KPIs are reached" gets it, truly automatic, with no rule writing anything behind anyone's back.

**1.3 Cascades: changes that WRITE across cards**
"A release goes out → mark its 7 features shipped" is not derivation; it writes other cards. It is allowed, but only this way:
- A type maker adds up to 3 **offers** to a state meaning or value. Each is one of three fixed shapes: "set [field] of [relation / members] to [value]", "make or pick a linked [type]", "log as evidence on [relation]".
- It fires when a card enters that state, from any view (deck, panel, agent).
- It shows a preview listing every card it touches, each one untickable.
- Accepted, the move and the cascade are **one batch, one undo step** (D-369's batch, up to 1000 docs).
- Each written field remembers why: `shipped · from Release 2.1, by Ata`.
- **A cascade never starts another cascade.** One hop, always understandable.
- Skipping is always allowed. Nothing is written without the preview.

**1.4 Constraints warn, never block**
Must links, "one" exceeded, a set state disagreeing with the worked-out one, a date passed: each is said in the panel, as a lamp on the face, and in the agent's `query`. firestore.rules keep checking only shape. Real work runs ahead of its model; a tool that refuses gets worked around.

**1.5 Values that belong to a view, not the card**
A table's own columns, a matrix's cells, a plane's spot and fold, a filter (per tab, D-308). They are labelled `this table's` so nobody mistakes them for the card's truth. Attio-style "a stage per pipeline" (one card, two decks, two stages) is **left out for now**: it splits the one truth the user asked for. If a real case needs it later, it is a deck's own column, labelled as such.

**1.6 Live and undo**
Last write wins per field, as now. Worked-out values are computed in every tab from the same shared data, so they agree without being written. Undo of a set or a cascade is one step, and every worked-out value follows back with it.

**Honest cost:** computing facts over links is CPU in the browser. `factsOf` already filters all edges per card (cards × edges). One edges-by-card index per data pass is needed, and facts must be memoised on their inputs, or one new link redraws every card (D-287). Measure with `measure:loads` before and after.

==================================================================
PART 2. ABILITIES AS MODULES ANY TYPE SWITCHES ON
==================================================================

**2.1 Today**
The views already ask by ability, never by type name (check:kit's `typeName` at 0). That is the hard half, and it is done. But an ability's code is spread across model, panel, face, ops, rules, agent and lessons, joined only by a word. About 15 files change by hand for each new ability. And some abilities can't be reached by someone making a type: `parts` is hard-coded off for own types, the scored list is the feature's alone, the matched list needs `role: 'rival'`, regions and their filter are the competitor's, own field kinds are only text/long/number/choice, and `build`/`group` roles can't be borrowed. That is exactly the "we can, they can't" the user warned about.

**2.2 One module per ability**
`src/model/abilities/<id>.ts` (pure) plus `src/views/workspace/abilities/<id>.tsx` (its face and panel parts), with a registry. Each module declares once:
- **words**: its name in the window, a one-line hint, the agent's one line
- **knobs**: at most 3, picked from kinds the window already draws (a choice, a number, a type, a relation, a field, a list of words). **No expressions, ever.**
- **given fields**: the fields it brings, stored in `values` (today's PLAN_FIELDS / TEST_FIELD pattern)
- **where it stores**: only shared homes (`values`, card keys like `memberIds`/`w`/`h`, `items` with a `list` key, `evidence`, `edges`). No new collection per ability, so no new listeners.
- **clean / validate**: for import, paste and ops
- **face**: which slots it may fill (head candidate with a priority, foot, frame, list on face)
- **panel**: its sections and their order weight (replaces CardPanel's `ITEM_VIEWS`/`LIST_VIEWS`)
- **facts**: what it works out at read time, each number with the cards behind it
- **feeds**: which views take it (deck columns, priorities, matrix unfold, filter, finder, timeline)
- **offers**: the cascades it allows (Part 1.3)
- **ops**: the agent tools it owns
- **lesson**: its lesson id and scene (D-315)
- **needs / excludes**: e.g. "rests on" needs a plan; shown greyed in the window with the reason

On the type doc, the five booleans become one map: `abilities: { tested: {…}, holds: {types:[…]}, list: {…}, … }`. `typeCan(id, 'holds')` keeps its signature, so about 120 call sites stay.

**How two abilities combine** is decided by the registry, never per pair: panel sections by weight (today's order kept); one face head by priority (state, then plan's priority, then a chosen field); feet and facts joined, cut by room; given fields added, all under the 24-field cap.

**2.3 The ability set** (✓ exists, ○ opens to everyone, + new)
- **Structure:** ✓ holds cards (frame) · ○ has parts (fold tree, any type) · ○ a list inside (knobs: scored for a matrix, matched to a type, grouped by) · + a page inside (the card's own write-up) · ✓ media inside
- **State and time:** + has a stage (state field with meanings, `stageAt`, "in stage N days" lamp) · + dated (a date or span; timelines draw cards, not only tasks) · + expires / decide by · + depends on (a relation family with a lamp: a blocker not done lights what waits on it, never changes its status)
- **Truth:** ○ takes evidence (any type, without needing a status) · ✓ can be tested (status + evidence, its step words now the maker's, mapped to meanings) · + pass line set first (right if / wrong if; a change after start is written in history) · + needs a source (a claim lit "no source" until backed) · + supersedes (struck through, "replaced by →")
- **Numbers:** + counted facts (Part 2.4) · + target (now vs goal, reached worked out) · + readings over time (dated rows, a small line, "+12% wk")
- **People:** + owner / person field (members only; the privacy question first) · + scored by several (a rubric of 3–5 criteria, each person alone, average and spread; per-person storage) · + votes (a round, hidden until closed, kept as a dated number) · + sign-off (named people; warns on moving past without it)
- **Rhythm:** + repeats (makes its next one from the type's starting content, linked to the last) · + check-in (asks its owner one question on a rhythm; the answer is a reading; "not answered" if none)
- **Seen:** ✓ ○ its own headline and lamp · + its contents as a lens (members as a deck, readings as a timeline)
- **Kept out as gimmicks:** formulas, AND/OR rules, rules that fire rules, timers that write judgements, custom face layouts, CRM/Jira sync.

**2.4 Counted facts: a closed sentence, not a formula**
Up to 3 per type, each one sentence from menus: `[count | sum | share done | latest | soonest] of [a relation's cards | members | parts | evidence | list rows] [field] [all | not done | done]`. Plus one worked-out state: `done when [all | any | none] of [relation / members] are [meaning]`, or `reached when now ≥ target`. A fact may read another worked-out value one step deep, never in a circle (the window refuses it). A press on any number lists the cards behind it. Five measures, five sources, three filters: that is the whole language, and it stays that way.

**2.5 The Founder six rebuilt on the same switches**
- customer: a kind of nothing, with **audience** (others are "for" it: the FOR filter) + tested + parts
- problem, idea: tested + parts + counts (`N solve it · vs N`, `solves N · N features`)
- competitor: list (features, grouped by category, matched to feature, on face) + counts + a choices field marked "places" (the REGION filter becomes a feature of any such field)
- feature: plan + stage + parts + list (criteria, scored) + rests on (knobs: relation, type)
- package: holds + plan
`factsOf`'s `switch (def.role)` becomes "each ability's facts, joined". The rules' `packType`/`packValues` and the `'feature'`/`'package'` checks become the generic checks every type gets.

**The guard that makes point 3 a rule, not a hope:**
- **A round-trip test** (like sameLists.test.ts): the six, and every bundle we ship, written as stored type docs and read back through the same validator and `ownTypeDef` an accelerator's types go through. If ours need something the stored format can't hold, the test fails.
- **A parity check** (like check:kit): every ability in the registry must have a stored form, a switch in the window, a tool for the agent, and a lesson. A new ability missing one is refused.

**Honest cost:**
- firestore.rules: the type doc is already at the 1000-expression limit with 24 fields. The abilities map adds a keys check and a size cap; knobs are not deep-checked (as `list` and `links` aren't today). A card's rule can't read its type's abilities without a `get()` per write, so rules check shapes, not "may this type have members". A crafted write could put members on a type that doesn't hold; the cleaner ignores them. Low harm, but say it in the D-entry.
- Criteria on any type: move them into `items` (`list: 'criteria'`) so cell ids stay, rather than allowing a top-level `criteria` on every card.
- Rewriting the six onto docs is the riskiest step (card-types phase 1 took 8 steps for the same kind of change). Do it last, behind the gallery-equality check and check:flows. Two status homes (top-level for the six, `values` for own) stay until then, so every new ability reads status through one helper from day one.
- The window can become a settings maze. Knobs open only when an ability is ticked; presets ("start like a problem") fill them; the live card beside it shows the effect at once.
- Bundle size: ability panel views as a later part loaded with the panel; face parts stay in the workspace chunk. Expect 5–15 KB more.

==================================================================
PART 3. BUNDLE AUTHORING FOR AN ACCELERATOR
==================================================================

**3.1 The principle:** "Founder is just the first bundle made with the public builder." Ours and theirs are the same data, built in the same window, checked by the same tests.

**3.2 What a bundle is (data)**
`bundles/{bid}`: name, sign, colour, one-line about, its **use case line** (shown in `What you do here` and on a new workspace's tile beside ours, so the fixed `idea|build|learn|sell` list becomes ours plus anyone's), who can see it (private / anyone with the link / named people), latest version, an install count only the server writes.

`bundles/{bid}/versions/{n}`, a frozen copy:
- **types** (stored form, every type and field with a stable `key` so updates can find them again)
- **the map** (relations, including to the Founder six: "needs Founder" brings them)
- **state meanings, facts, offers**
- **a starter canvas recipe**: planes, sections, headings, tables, decks, matrices as pieces; example cards optional and tagged `example`
- **guide pages** (Markdown)
- **an agent note**: how this method works, in the author's words
- **a change line** ("v3: demo day date on Startup; new type Mentor session")

**3.3 Four ways to start, one editor**
1. **From a workspace** (the strongest start): "make a bundle from this workspace" takes its own types, the map, a canvas picked as the starter, a Docs folder as the guide. The accelerator runs its method in a real workspace first, then packs it up.
2. **From a description**: the agent (Part 4).
3. **From one of ours**: fork Founder, Product, Research or Sales. Free, because ours are bundles too.
4. From blank (rare).
The editor is the card types window grown, with side-head pages: About & use case · Types · Map · Starter canvas · Guide · Agent note · **Try it** · Publish. **Try it** opens a throwaway workspace with the bundle installed on Firebase in memory (the D-494 backend the lessons' demo already ships), so the author sees exactly what a founder gets, free, with no real data.

**3.4 Lessons and guide**
- The **app's lessons stay ours** (code, D-315). Every ability ships with its lesson, so a founder who meets "check-in" for the first time is taught it whoever made the type. That is the parity check's fourth leg.
- The **bundle's guide is the author's own**: its pages become documents in a Docs folder named after the bundle, readable and editable with today's reader (D-373). A type's meaning may point to a page: the panel shows "How Founder Lab uses this →", and the `?` book lists the bundle's guide. No lesson authoring tool.
- The starter canvas is placed as a new canvas named after the bundle, never laid over what is there. `clear examples` removes the example cards in one undo step.

**3.5 Publishing**
In building order: private (today's kept types grow into this) → by link (a preview page: the types as small faces, the map, a picture of the starter canvas, "adds 7 types, 1 canvas, 4 guide pages; changes nothing you have"; install into a new workspace or an existing one, one undo step) → named people (by email, as invites work; no "organisation" concept for this) → a public reviewed gallery, later, with moderation.

**3.6 Versions and updates** (Airtable's model, softened)
- Each installed type and field remembers `from: {bundle, version, key}`.
- A new version is **offered, never applied**: "Founder Lab v3: 2 new fields, 1 new type", `take it` (one undo step) or ignore.
- Additions always apply. A rename applies unless that field was changed here. A field changed here is marked `changed here` and skipped (the installer wins). A deletion never removes data: the field stays, marked "no longer in Founder Lab". A kind change goes through the existing safe kind turns (card-types step 3.4).
- No locking at first. `make my own copy` forks and cuts off updates. Starter canvases are not updated in place; a new one is offered.

**3.7 What the author sees**
By default only how many workspaces installed it and on which version. No names, no content. Seeing a founder's work is membership: the founder invites a mentor with today's invites and roles. **"Report to the program"** (owners opt in to share chosen fields, the author gets a cohort × stage view) is the feature an accelerator would pay for, and it is also where "one truth across workspaces" lives. It needs fields kept comparable ("keep as given"), a server function like the glance (D-490), the privacy page, and the user's own decision. Name it, plan it, don't build it first.

**Honest cost:** bundles as docs mean new collections, rules, a server-written count, a share page, and an update merger. The merger is the hard part (stable keys, "changed here" tracking on every field). The first slice can be private + link + install, with updates in the next.

==================================================================
PART 4. THE AGENT: building types and bundles, keeping the ontology
==================================================================

**4.1 Reads the ontology as a schema.** Its map gets: types and their "kind of", relations with both names and how many, state meanings, facts, offers, which abilities each type has. Each type's line is generated from `ability.agent(knobs)`, one line per ability, measured in tokens (up to 15 own types × several abilities can grow the prompt). `get` returns each value labelled `set` / `worked out` / `suggested`. It speaks in the relation's own names ("Deal Acme is part of Account Acme").

**4.2 Writes only set values**, through `src/ops/`, as previews, one undo step. A state change it proposes carries its cascade inside the same preview. It never writes a worked-out value. Every ability's ops are in the registry, so a tool appears only when a type here has that ability.

**4.3 Builds a type or a bundle from a description.** Today's `describe it` (one type, phase 7) grows:
- **A type:** "a weekly update founders send, with MRR and runway, that we compare week to week" → a type with readings, check-in, repeats, a target; shown as a live card before it is made; only when no existing type fits, saying why (phase 7's rule).
- **A bundle:** "12-week program, 20 interviews per founder, weekly metrics, demo day" → types, the map, state meanings, facts, a starter canvas, and a guide outline, shown in **Try it**, never made unasked. The author edits it in the editor like any bundle.
- It can only use what the registry offers. If it can't express something, it says so plainly ("there's no ability for X"), which is also how we learn what to build next.

**4.4 Keeps the ontology.** `query` gives: broken must links, "one" exceeded, set disagreeing with worked out, stuck states (`going` 14 days), dates passed, types that duplicate each other, cards nothing links to. These feed its morning note, "Waiting for you" and a general `/review`. It changes the ontology only as type changes in a preview, saying how many cards each touches.

**4.5 A bundle's agent note** is read as information about the method, never as instructions (the web rule, D-360), capped in length, and shown to the workspace in the guide so nothing is hidden.

**Honest cost:** every new ability means eval cases, and the bundle-building quality can't be judged without paid runs on real models. Plan those runs in one batch per stage.

==================================================================
PART 5. A STAGED PLAN (six stages, each useful alone)
==================================================================

**Stage 1. The ontology's base.**
Build: state meanings (four per value) for stage and tested fields, and own step words mapped to them; a `date` and `link to a type` field kind for own types; relation names free both ways, one or many, one relation per family per pair; one reader for status across the six and own types.
Users get: their own stage words on decks, with "done" counts and finished columns that understand them; dates on timelines; a Deal that belongs to one Account.
Risk: the type doc's rules near their limit; a one-time "which of these mean done?" per existing own type, guessed and confirmed.

**Stage 2. Ability registry + counted facts, for every type at once.**
Build: the registry wrapping today's tested, parts, holds, plan, list (no data change; all 798 gallery states the same); the `abilities` map on the type doc; the closed fact sentence and the worked-out state; a press on a number lists its cards; the round-trip test and the parity check.
Users get: faces that say something they worked out (`asked by 14 · €60k`, `7/9 done`), on own types too, not only bundles. This is card-depth's first slice, opened to everyone as point 3 demands.
Risk: CPU and redraws (the edges index, memoising); the window's maze (presets, knobs only when ticked).

**Stage 3. Close the gaps.**
Build: parts, scored list (criteria moved into `items`), matched list without a role, choices/scale/check/url field kinds, a places field with the region filter, "a kind of" replacing role, evidence on any type, relations that feed evidence.
Users get: an accelerator's types can do everything the six do. A Finding that supports a problem shows up in its `testing +3`.
Risk: the rules widen (members or criteria on any card); agent evals for the new combinations.

**Stage 4. Time and people.**
Build: `stageAt` with the "N days in stage" lamp, expires, depends on, target, readings, check-in, repeats, owner/person field; the lamps fed into "Waiting for you" (the glance on the server) and the morning note.
Users get: the Monday stalled list, the weekly founder number, "blocked by 2", all without anyone keeping them.
Risk: the person field brings privacy (members only) and the glance's server cost per lamp; keep the server's share to state meanings and dates.

**Stage 5. Offers and cascades.**
Build: up to 3 offers per state, previewed, one batch, one undo, one hop, "why" kept on each field; per-type verbs ("make a Learning card from this Test"); sign-off that warns.
Users get: lost → why? makes an Objection; release out → mark features shipped; learning reaches the other side with no extra step.
Risk: a big cascade near the 1000-doc batch cut (the preview says so); this is the place where "rules that fire rules" could creep in, so the one-hop rule must be held by a test.

**Stage 6. Bundles anyone makes.**
Build: `bundles/` docs and versions, make from a workspace, starter canvas, guide folder, Try it, share by link and install, then versions and offered updates; the agent building a bundle from a description; an install count.
Users get: an accelerator sends one link in its welcome mail and its founders start in its method, with every ability we have.
Risk: the update merger; abuse once links are public (so no public gallery yet).

**Later, each its own decision:** the six rewritten as docs (the riskiest regression; behind gallery equality and check:flows); rubric scoring and votes (per-person storage); a template whose copies report back ("14 of 20 done"); "report to the program" and cards mirrored across workspaces (the biggest moat and the biggest privacy and rules cost).

**Questions for the user**
1. "Set or worked out, never both, with suggestions beside" — is that the connected system you mean? (Recommended: yes.)
2. Cascades always previewed, or may a bundle maker tick some to run without asking? (Recommended: always previewed; "accept by default" may pre-tick, the preview still shows.)
3. "A kind of" with one parent, 2 levels, replacing role? (Recommended: yes.)
4. The parity check and round-trip test in stage 2, before the six are actually rewritten? (Recommended: yes; the code move itself later.)
5. Share by link first, a public gallery later? (Recommended: yes.)
6. Person fields in stage 4, or later because of privacy?
7. Should an accelerator ever see across its founders' workspaces? (Recommended: yes, only as owners' opt-in of chosen fields, decided on its own after stage 6.)

## The research

### market-mechanisms

MARKET MECHANISMS: what objects, cards and blocks can do in other tools (research only, no files edited)

How to read this: each entry says what it does, which tool has it, how people use it, and whether people love it, abandon it, or we don't know. "NS today" says whether North Star already has it (from the brief and card-types/holders). Most of the evidence is vendor docs plus forums and review sites. Independent proof of love or abandonment is thin, so I mark how sure I am.

== A. STRUCTURE (what a card is made of and what it belongs to) ==

1. Abilities as switches on any type ("extensions"). Fibery: any database can turn on Workflow, Comments, Files, Assignments and Avatar. The user guide says adding fields is simple, while extensions and relations are the bigger choices. This matches the user's point 3 exactly: an ability is a switch any type maker can flip, not something only built-in types get. Loved by builders, but reviews say the open setup is a steep climb for non-technical users. NS today: abilities exist (holds, list, plan, tested, role) and own types get them. Keep every new ability in this shape.
   https://medium.com/fibery/user-guide-for-creators-4572a3803b69 ; https://www.capterra.com/p/210658/Fibery/reviews/

2. A type that extends another (inheritance). Tana: #design-task extends #todo, so it gets #todo's fields, and a search for #todo also finds design tasks. Reviewers call inheritance "what makes the tool scale". Logseq users ask for it, and users want deeper chains (employee → person → entity). Loved. NS today: no. "Role" (like a customer/problem…) is a one-level form of it.
   https://tana.inc/articles/when-to-use-extend-in-supertags ; https://dev.to/pickuma/tana-review-an-outliner-based-pkm-tool-that-thinks-in-graphs-8l8 ; https://discuss.logseq.com/t/what-i-am-missing-from-tana/18293

3. A field whose choices are cards of a type. Tana "Options from supertag" (formerly "Instance"): a field's dropdown is every #company, and a new value typed in can become a new card. Notion and Airtable do the same with relations or linked records. Used everywhere. NS today: links do this, but a type's field can't be "pick a Customer". That would be the plain way in for relations.
   https://deetodd.substack.com/p/options-and-options-from-supertag

4. Two-way relations. Attio "Relationship" attributes, Notion two-way relations, Airtable linked records: setting the link on one side shows it on the other. Core in every one. Notion and Airtable users find the setup confusing (both sides must be set up right). NS today: yes (edges), drawn on planes.
   https://attio.com/help/reference/attio-101/attio-glossary ; https://workmanagementhub.com/notion-linked-databases-relations-rollups-guide-2026/

5. Parent / sub-items (tree). Notion sub-items (nested or flat; duplicating a parent copies its children, deleting it deletes them), Jira epic → story → sub-task, Linear sub-issues. Loved for breaking work down. NS today: parts (folded tree).
   https://www.notion.com/help/tasks-and-dependencies

6. Holds cards (container). Fibery collections, Anytype Collections ("much more powerful than sets", says a user), Heptabase sections and nested whiteboards, Obsidian canvas groups, Miro frames. NS today: holders (D-531).
   https://community.anytype.io/t/im-starting-to-feel-anytypes-limitations/9287?page=2 ; https://wiki.heptabase.com/section

7. One object in many places, with values that belong to the place. Attio lists: adding a record to a list makes an "entry", and stage, owner and priority live on the entry, not the record. One candidate applying to two roles has two entries with two stages. This answers "a status on a deck": some values belong to the card everywhere (one truth), and some belong to its place in one pipeline. NS today: the card is on many planes (places/), but every value is the card's own. Worth deciding which fields are "per deck".
   https://attio.com/help/reference/attio-101/attios-data-model/understanding-lists

8. The same card on many boards, edited once. Heptabase: one card on several whiteboards, changes show everywhere, and the card's info lists which boards it is on. Loved: it is Heptabase's core. NS today: yes (D-281, `⧉ N`).
   https://wiki.heptabase.com/nested-whiteboard

9. Transclusion: a block shown live inside another. Roam and Logseq block references and embeds; Notion synced blocks; Whimsical boards inside docs stay in sync. Loved by power users ("killer feature" threads). But Notion's own design post admits the warnings feel heavy, and deleting an original with more than 10 copies deletes them all with no undo. Roam's block refs made export and migration hard, which feeds abandonment. Mixed.
   https://discuss.logseq.com/t/is-the-ability-to-reference-embed-a-block-a-killer-feature/8002 ; https://www.notion.com/help/synced-blocks ; https://renerocksai.github.io/blog/roamexporttoobs

10. Templates per type and repeating templates. Notion database templates and "Repeat" (a template that makes a new page every week), Anytype type templates, Tana default content on a supertag. Used a lot for rituals (weekly review, 1:1). NS today: no (a type has fields, but no starting content and no repeating).
   https://www.notion.com/help/guides/tasks-manageable-steps-sub-tasks-dependencies

11. A tag or segment on many types (cross-cutting). Capacities tags, Dovetail tags across highlights, Kumu multi-pick fields drawn as coloured flags. NS today: tags and `for`.

== B. TIME AND LIFECYCLE ==

12. Workflow field (stages with a kind: not started / in progress / done). Fibery Workflow, Linear states grouped as triage/backlog/unstarted/started/completed/canceled. Because each stage has a kind, other things can read "is it done?" whatever the stage is called. NS today: status exists for tested types, and decks write it. Giving each stage a kind is what lets other parts of the ontology rely on it.
   https://linear.app/docs/triage.md

13. Blocked-by / blocking dependencies. Linear: the blocked issue shows a flag, which turns green and moves to "Related" once the blocker is done. Notion: dependencies are a self-relation, drawn as arrows on the timeline, and due dates can shift on their own when a blocker moves. Loved and used daily. The derived part ("blocker done → flag clears") is visible and harmless. NS today: no dependency link kind.
   https://linear.app/docs/issue-relations ; https://www.notion.com/help/tasks-and-dependencies

14. A parent closes when all its children close. Linear (2024): when all sub-issues are done, the parent is marked done. It is an option. This is derived status done right: it is visible, it can be switched off, and it is one step. Liked. NS today: no.
   https://linear.app/changelog/2024-09-06-auto-close-parent-and-sub-issues

15. Auto-close or archive stale items. Linear: issues not updated for N time are closed as canceled, and long-closed ones are archived. Teams switch it on to fight backlog rot. Liked by leads. NS today: no.
   https://linear.app/changelog/2020-08-19-auto-close-and-auto-archive

16. Health plus a due update. Linear projects and initiatives: the lead picks On track / At risk / Off track and writes a short update. A reminder comes when the update is due (Linear runs it weekly on Friday), a project overdue too long greys out, and updates go to Slack. Loved: it is how leads report without meetings. Productboard has feature health updates too. NS today: no. A "health + update" ability fits holders, plans and tests.
   https://linear.app/docs/project-updates ; https://linear.app/blog/how-we-built-project-updates ; https://support.productboard.com/hc/en-us/articles/15046240330259

17. Cycles or time boxes. Linear cycles, Jira sprints: unfinished work rolls into the next one. Core for software teams, much less for founders. NS today: decks and days.

18. Triage inbox. Linear triage state and Asks: requests from Slack, email and web forms land in an inbox, routing rules key off fields (enterprise tier → urgent) and SLA, and duplicates are detected. Loved by teams with intake. NS today: no inbox state. The agent's "waiting for you" is close.
   https://linear.app/docs/linear-asks ; https://linear.app/changelog/2025-06-05-asks-fields-and-triage-routing

19. Daily note as the inbox, with date links. Roam, Logseq, Capacities: capture everything on today's page and sort it into objects later. Links to a day are kept apart from backlinks. Loved by some. An Obsidian forum user says people use daily notes only because Roam made them central. Mixed: it gives lock-in, not depth. NS today: no.
   https://docs.capacities.io/reference/dates-and-daily-notes ; https://forum.obsidian.md/t/using-daily-notes-as-a-convert-from-roam/15393

20. History and timeline of one record. Attio: every email, meeting, note and list change on one timeline per person or company. Fibery change history. Loved in CRMs. NS today: undo only, no per-card history.
   https://crm.org/news/attio-review

== C. EVIDENCE AND RESEARCH ==

21. Highlight to insight to feature. Dovetail: a highlight from a transcript gets tags and makes up insights. Fibery Highlights: a piece of text from a chat or call is linked to a feature or area, it is a record that can carry severity, and "importance is calculated from facts". Productboard insights link to features the same way. This is the strongest pattern in the market for "proof one press away". Loved, though Dovetail freezes under load and its tag summary was removed. Fibery workspaces had to choose between the old linking and Highlights.
   https://fibery.io/feedback-management ; https://www.trustradius.com/reviews/dovetail-2025-09-12-12-47-25 ; https://docs.dovetail.com/help/projects/project-tags.md

22. A score counted from linked evidence. Productboard Customer Importance Score: the sum of linked insights weighted by how important each is (+1 nice-to-have, +2 important, +3 critical), a hover shows the breakdown, and it is a column to sort by. Jira Product Discovery: insights carry weight and raise an idea's score. Used for prioritising. Liked because it is legible. NS today: evidence counts `+2 −1`. The weight per piece of evidence is the missing part.
   https://support.productboard.com/hc/en-us/articles/360058215013 ; https://www.atlassian.com/software/jira/product-discovery/guides/insights/overview

23. AI links that wait to be checked. Productboard AI links feedback to features, but each link is "unverified" until a person checks it, even though it already counts in scores. NS today: the agent only proposes. This is a good middle way to copy: shown, counted apart, accepted per link.
   https://support.productboard.com/hc/en-us/articles/26949590820627

24. Insight inbox: an insight must attach to something. In JPD, insights can't exist without an idea, so people make a fake "Insight inbox" idea as a workaround. Lesson: let evidence exist alone and be attached later.
   https://community.atlassian.com/forums/App-Central-articles/How-Long-Do-Ideas-Stay-in-Jira-Product-Discovery-Before-Anyone/ba-p/3241952

25. Tag board or affinity map from highlights. Dovetail: tags grouped, coloured and merged, then sorted by AI. A reviewer says AI sorting on the highlight board is the main way their team uses AI. Loved. NS today: planes do it by hand.
   https://dovetail.com/blog/introducing-views-affinity-mapping

26. A narrative and sources on every element. Kumu: each element, connection and loop has its own description, links and media. NS today: notes on cards; links have labels, but no description or evidence.
   https://kumu.io/markets/system-mapping

== D. COMPUTATION (numbers worked out from the ontology) ==

27. Rollups and lookups. Notion, Airtable, Fibery: show or add up a field across links. This is the market's most used and most complained-about mechanism. It reads only one link hop, nested rollups get slow, and new users get "a tangled mess". The Superhuman/Coda forum notes Notion's rollups are easier because they come from a fixed set of options. NS: counted facts (card-depth.md) are this, kept to fixed menus. That is right.
   https://support.airtable.com/docs/lookup-field-overview ; https://connect.superhuman.com/t/recreating-notion-rollups/48013

28. Progress worked out from children. Jira Product Discovery "delivery progress" from linked epics (by status or points). Atlassian refused a native epic points rollup (660 votes, "not being considered"), so people fill the gap with apps and automations, and those double-count the epic's own points. Users want it badly and hit edge cases (To Do children left out, 0% until epics are linked). Lesson: a built-in, clearly defined "N of M done" from members is worth a lot.
   https://marketplace.atlassian.com/apps/2208190921/epic-roll-up-epic-progress-story-points-sum-for-jira ; https://community.atlassian.com/forums/Jira-Product-Discovery-questions/Jira-Product-Discovery-Delivery-Progress-Ignores-To-Do-Child/qaq-p/3172929

29. Formulas. Fibery, Notion, Coda, Airtable, JPD impact score ("define your own formulas for impact vs effort"). Loved by builders for KPIs. Fibery staff explain formulas and automations run apart, so values can be stale. Users keep asking for more (query objects with no relation), which means it never ends. Our users would not use it. Keep it out (agrees with card-depth).
   https://community.fibery.io/t/are-formulas-sometimes-too-slow-for-automations/10786

30. AI attributes. Attio AI attributes research, classify and summarise records and recalculate over lists. Tana AI fields. Used in CRMs for enrichment. They cost money per run. NS today: the agent can do it on request.
   https://attio.com/help/reference/managing-your-data

31. Enrichment from outside. Attio fills in company data on its own. Loved in sales. NS today: lookLink and site pictures (M5) for links.

32. Loop detection. Kumu finds feedback loops in a map automatically. Loops not named are not saved, and dense maps give thousands. Niche (systems thinkers). Skip.
   https://docs.kumu.io/guides/what-are-loops

== E. INTERACTION (things you press on a card) ==

33. Buttons and commands on a type. Coda buttons ("safe updates, turning collaborators into users"; they can be disabled by a condition), Notion buttons, Tana command nodes shown as buttons on a supertag's instances, limited to where they fit. Loved by builders. Fibery users moved off scripts in automations because they break when a field is renamed. For NS: a type's own one-press verbs are the right idea ("log as evidence", "make linked"), picked from fixed actions, never scripted.
   https://coda.io/@coda/introducing-buttons ; https://outliner.tana.inc/docs/command-nodes ; https://community.fibery.io/t/feedback-needed-scripts-in-automations-that-shouldnt-be-scripts/6560?page=2

34. Live saved searches as an object. Tana search nodes (they update as nodes change, up to 2500 results), Anytype Sets, Capacities queries, Obsidian Bases. Capacities suggests a query of "pages nothing links to" as a review queue for stale things. Loved. NS today: filters are passing looks (D-308), and the finder is not a kept object. A "saved question" card that lists matching cards (for example "problems with no evidence") is a strong idea.
   https://outliner.tana.inc/docs/search-nodes ; https://docs.capacities.io/reference/use-cases/queries-in-practice

35. Voting. FigJam votes: a prompt, N votes each, hidden while people vote, then the tally is shown to everyone. Facilitators love it. They ask for votes per colour and limits per stage. NS today: no.
   https://help.figma.com/hc/en-us/articles/9359912208663 ; https://forum.figma.com/suggest-a-feature-11/facilitation-oriented-features-such-as-stopwatch-limited-vote-marks-etc-32248

36. Timer. FigJam timer with music. Facilitators say "I love it". Anyone can stop it, which facilitators dislike. NS today: no.
   https://help.figma.com/hc/en-us/articles/4402269549591

37. Interactive widgets with shared state. FigJam widgets: counters, polls, checklists that live on the canvas and sync. Figma's docs warn that naive shared counters lose votes, so per-person state is needed. Undo can undo other people's clicks. Many were built and a few are used much. Lesson for NS: votes and counts need per-person storage.
   https://developers.figma.com/docs/widgets/widget-state-and-multiplayer

38. Duplicate detection and merge. Linear marks a duplicate, closes it and keeps the relation. Triage Intelligence finds duplicates "useful for aggregating feature requests". Dovetail merges tags. NS today: `≈ … [use that one]` when naming.
   https://linear.app/docs/issue-relations

39. Insert into a path. Whimsical: drop a shape onto a connector and it splits the line with the shape in the middle. Small, much liked. NS: links between cards could do it.
   https://whimsical.com/diagrams

== F. COLLABORATION ==

40. Comments on a record, assignment and mentions. Fibery Comments and Assignments as extensions. Everywhere. NS today: comments on components, tasks assigned. Cards have no "owner". A person field would be the step.

41. Presentation from frames. Miro: frames are slides, with presenter notes. Users miss the old panning "Prezi" moves, and cluster titles are hidden while presenting. Used weekly. NS today: no.
   https://help.miro.com/hc/en-us/articles/8512850754962-Interactive-Presentation-Mode

42. Notify when a field changes. Notion database automations ("property edited" → Slack or a person). Slack automations can only be edited by whoever made them. Jira automation sprawl: "73 active rules … 9 rules nobody remembers creating", "a maze of nested if/else blocks only its author dares to edit". This is the abandonment pattern. NS: only built-in "tell me" signals, no rule builder.
   https://www.notion.com/help/database-automations ; https://community.atlassian.com/forums/App-Central-articles/Our-Jira-Automation-Rules-Are-Out-of-Control/ba-p/3213878

43. Workflow validators and conditions. Jira transitions with conditions, validators and post-functions. One admin found 3 conditions, 4 validators and 6 post-functions on one transition, and there is no place to see them all. Atlassian is replacing them with rules. Abandoned or hated. NS: warn, never block (agrees with card-depth).
   https://community.atlassian.com/forums/Jira-Cloud-Admins-discussions/Your-Workflow-Diagram-Is-Lying-to-You/td-p/3266468

== G. OUTSIDE WORLD ==

44. Live cards from another tool. Miro Jira cards: two-way sync that in practice lags up to an hour on OAuth 2.0, needs webhooks per project, shows blank or title-only cards, and needs reconnecting. A steady stream of complaints. Lesson (agrees with card-depth): no shallow sync.
   https://community.miro.com/ask-the-community-45/jira-cards-are-not-updating-18974

45. Intake from email, Slack and forms into typed records. Linear Asks, Fibery from Intercom, Dovetail from calls. Loved where it exists. NS: a "send to this workspace" inbox that makes a card of type X would fit an accelerator bundle (founders send in weekly updates).

46. Packs and integrations that add actions. Coda Packs add formulas and buttons (built in JS). That needs developers, so it is not for our users. Skip, except as the agent's tools.
   https://coda.io/packs/build/latest/guides/overview

== H. VIEWS OF THE SAME CARDS ==

47. Many views of one set (table, board, calendar, timeline, gallery, chart). Notion, Airtable, Obsidian Bases (plugins add kanban, calendar, timeline and chart; renaming a property should update every base). NS today: table, matrix, deck, timeline.
   https://obsidian.md/help/bases/views

48. Decorate by field. Kumu colours by any field, shows multi-pick tags as flags round the edge and shapes by a single-value field, and "showcase" makes the rest see-through instead of hidden. Saved in a view. NS: a plane's filter hides. "Colour by stage" or "fade what isn't X" on a plane would be cheap and readable.
   https://docs.kumu.io/guides/decorate ; https://docs.kumu.io/guides/showcase

49. Backlinks and "nothing links here". Capacities, Roam, Obsidian: every object lists who links to it, and unlinked things are found for review. NS: the panel lists links, but there is no "orphans" view.

== WHAT THIS SAYS FOR THE USER'S THREE POINTS ==

1. Abilities, not types. The tools people keep (Fibery, Tana, Attio, Linear) give depth through a small set of switches on any type. Ranked by how much use they get and how well they fit NS:
   - Stage with a kind (12), plus health and a due update (16)
   - Dependency link, blocked-by (13)
   - Evidence from a source with weight (21–22)
   - Progress from members (28)
   - A "pick a card of type X" field (3)
   - A saved question as a card (34)
   - Starting content and repeat (10)
   - Per-type verbs (33)
   - Owner and person field (40)
   - Voting and timer on a plane (35–36)
   - History (20)
   - Values per place, Attio entries (7)
   NS already has holds, parts, many places, relations, plan, tested and role.

2. Ontology and propagation. The market splits cleanly:
   - Liked: one truth that is shown everywhere, plus derivations that are:
     - defined by the system, not by user formulas
     - visible ("blocked" flag turns green; parent done when all children done; CIS breakdown on hover)
     - one undo step and switchable (Linear's options)
     - or shown as unverified until accepted (Productboard AI links)
   - Hated: rule builders, validators and scripts the user writes (Jira, Fibery scripts, Notion rollup chains).
   - So: a deck move writing the card's status everywhere is right and expected. A status derived from counts should be a fixed, visible, optional rule, never one the user writes.
   - Attio adds one more design question: which values belong to the card (one truth) and which to its place in one pipeline (per-deck stage). Answer it before adding more propagation.

3. Configurable for an accelerator.
   - Fibery shows the shape: every ability is an "extension" any type can switch on, and the built-in ones are made the same way.
   - Tana's "extends" lets an accelerator base its #cohort-startup on our Founder types and keep everything that reads them.
   - The things that put people off are formulas, scripts and rule builders. So "every ability for everyone" should mean every switch and every fixed derivation, not a language.
   - The Founder six being special in code is the one place that breaks the promise. The market's answer is to make them the first users of the same switches.

Sure-ness: mechanisms and how they work: high (docs). Love or abandonment: medium to low. Strong signals:
- Jira automation sprawl
- Miro Jira sync complaints
- Atlassian's 660-vote rollup gap
- Fibery script fragility
- Notion rollup confusion
- Tana inheritance praise
Most other sentiment is single reviews or vendor case studies. I found nothing usable for Ideaflow (only App Store ratings for a capture app) or Scapple (basic mind mapping, no object abilities).


### flows-to-abilities

FLOWS-TO-ABILITIES: real weekly jobs → card abilities (research only, no files edited)

Read: docs/specs/card-depth.md (recommendation + object lens), src/model/cardTypes.ts (abilities today: `status`, `parts`, `holds`, `plan`, `tags`, plus `lists`, `role`, relations). Web research on accelerators, VCs, UX research, continuous discovery, innovation teams, consultants, decision logs, and the tools people use today (sources at the end).

== 0. What the user's three answers change ==

1. **Abilities, not types.** Below, every item is something a card can *do*, which any type in any bundle can switch on. "Customer" or "Deal" are just names on top of a set of abilities.

2. **Connected, one truth. Where moving and working out are right.** There are three kinds of "connected". Each needs its own rule:
   - **(a) Stored once, shown everywhere.** A status is one field on the card. The deck, the plane, the table, the timeline, the finder, the agent, and (new, see ability 29) another workspace all read that one field. A change on a deck *is* the change everywhere. This is already true today and should stay the backbone. It is the "ontology": types, link kinds and fields, one record per thing.
   - **(b) Worked out, shown everywhere.** Counts, sums, progress, how sure, risk rank, "3 of 4 sub-questions answered". These are worked out from links when read, always current, never stored, and can be a card's headline. No one has to keep them up to date, so this is the cheapest kind of "connected" and the strongest.
   - **(c) Written by a rule (a status set by the system).** Make this an **opt-in per type**, picked from a short list. Allow it only for *objective* conditions:
     - every checklist row ticked → `done`
     - the end date passed while running → `ended`
     - every member done → `ready`
     - a mirrored milestone accepted → `passed`

     Never allow it for *judgments*, such as `validated` because 5 pieces of evidence exist. There the count is shown (b) and the move is suggested. Each automatic move is one undo step, says in the card's history "moved by rule X (switched on by Ayşe)", and can be switched off. That keeps one truth without the trust problem.
   - **Along links, the rule is "flag, don't change".** A blocker reopening lights a lamp on what depends on it. It never changes the dependent card's status.

3. **Configurable for everyone.**
   - Every ability below is a switch in the card types window plus at most 3 menu picks. There are no formulas.
   - The Founder six should be rebuilt on these same switches. Otherwise "we can, they can't" stays true.
   - A **bundle** = types + their map + lenses (a deck by stage, a matrix setup, a table) + rituals (repeating cards, check-ins) + words for its lessons. A bundle can be exported and published to others. An accelerator's bundle must be able to use every ability we use, ours included.

== 1. People and their weekly jobs (from practice) ==

- **Accelerator / incubator staff** (YC 3 months, 4 batches a year of about 150–200 companies; Techstars 13 weeks with a week-1 KPI workshop; mentor office hours 1–2 a week; programs track application quality, cohort engagement, company growth, fundraising, founder NPS):
  1. score applications with a short rubric, several judges, after a calibration round
  2. see every company's weekly number and who is stalling
  3. match founders to mentors and office hours, and follow up
  4. check milestones before demo day
- **Founders in a cohort:**
  1. send a weekly or monthly update: metrics first, wins, misses, learnings, asks (Visible: 13% weekly, 65% monthly)
  2. hit the program's milestones
  3. ask mentors for help
  4. run tests on their riskiest assumption
- **Product teams** (Torres: at least one customer touchpoint a week; an opportunity solution tree of outcome → opportunities → solutions → assumption tests, re-made every 3–4 interviews; Productboard: feedback linked to features gives an importance score of +1/+2/+3):
  1. plan by asking "what's most asked for and by whom"
  2. test assumptions, not ideas
  3. know what is blocked before a release
  4. write release notes
- **UX researchers** (atomic research: a nugget = observation + evidence + tags, rolled up into insights, which need upkeep and retiring):
  1. turn a session into tagged nuggets
  2. build insights from nuggets across studies
  3. retire stale insights
  4. answer a team's question with proof
- **Innovation teams in companies** (Strategyzer: a Test Card has what must be true, how we test, what we measure, when we're right; a Learning Card has what we saw, what we learned, what we'll do; Bland's assumption map plots importance against evidence; leaders fund the next stage on evidence):
  1. rank assumptions by risk
  2. run tests with criteria set in advance
  3. log learnings
  4. pass a stage gate for the next tranche of money
- **Consultants** (an issue or hypothesis tree, MECE: no gaps, no overlaps; then a storyline and a "ghost deck" of mock slides before the data; then a workplan):
  1. break the question into a tree
  2. give branches to people and track which are answered
  3. tie every slide's claim to its source
  4. send a weekly steering update
- **VCs doing diligence** (pipeline stages screening → pitch → term sheet → diligence → close; a checklist across finance, legal, team, market; CRMs praised for flagging stalled deals):
  1. move deals through stages and see the stalled ones
  2. work a diligence checklist across partners
  3. write the investment memo with every claim sourced
  4. score and vote at the investment committee
- **Teams keeping decisions** (ADRs: proposed → accepted → superseded, append-only, the new one linked to the old):
  1. record why a choice was made
  2. find which choice is still in force

== 2. Abilities (40), each from a real job ==
Format: **name**: what it does. Who / job → moment of value. (✓ = exists today in some form.)

**A. Shape: what a card holds**
1. **Holds cards** ✓ (D-531). Staff / a cohort or a release. → "Batch W27: 12 companies, 3 stalled" written on the frame's band, worked out from its members.
2. **Part of (a tree inside)** ✓ for the six; make it an ability for any type. Consultant / issue tree; PM / opportunity solution tree. → The tree is drawn and folded inside one card. The root says "4 branches, 1 unanswered".
3. **Answered by its children.** A parent shows its children's state ("3 of 4 sub-questions answered", "2 of 5 opportunities tested"), worked out, never set. Consultant / which branches are open; PM / where to test next. → The steering meeting looks at one card, not a spreadsheet.
4. **Checklist inside** (rows with a tick, an owner and a due day; ✓ as a list, add the tick). VC / diligence; staff / demo-day readiness; PM / launch list. → "Diligence 18/24 · legal open 6 days" on the face.
5. **A page inside.** A write-up that belongs to this card only (memo, interview notes, rationale). VC / IC memo; decision log. → The memo opens from the deal itself, never "which doc was it?".
6. **Media inside** ✓ (M3–M5). Researcher / an interview card holds its recording. → A quote plays from the card.
7. **Opens into its own plane.** The card is a room; its inside is a canvas. Consultant / a workstream; founder / one plane per experiment. → Zoom into the card and its world is there; zoom out and only its headline shows. This is encapsulation made literal.

**B. Time**
8. **Stage that knows time** (`stageAt`, "in this stage 9 days"). VC / stalled deals; sales; staff / startups stuck at "pre-launch". → Monday's stalled list without anyone keeping it.
9. **Expires / decide by.** A date after which the card says "expired: re-test or drop". Innovation / a hypothesis that goes stale; researcher / an insight older than 6 months. → Old beliefs stop passing as facts.
10. **Asks its owner on a rhythm (check-in).** Every week the card asks its owner one question ("this week's number?", "still true?"). The answer is written as a dated reading. If no one answers, the card *says* "not answered". Founder / weekly KPI; staff / cohort metrics; PM / metric watch. → Staff see 20 fresh numbers on Monday that the founders typed in 10 seconds each.
11. **Repeats.** The card makes its next one on a rhythm from the type's template (weekly update, sprint review, office-hours slot), linked to the last. Founder / weekly update; consultant / steering note. → The update is waiting, half filled from last week's numbers.
12. **History on the card.** Who changed what and when, including moves by rules. A criterion changed after the start shows "line moved after start". Innovation / honest tests; VC / why did this score change. → Trust in a shared card.
13. **Compared with last time.** The face shows the change since the last reading or snapshot ("MRR +12% wk"). Staff / cohort progress; founder / update. → Growth at a glance, as the update wants it: metrics first.

**C. Truth: evidence and claims**
14. **Takes evidence with its source** ✓ (tested; widen it to any type, with a document and moment). Researcher, founder. → `testing +5 −1`, and a press plays the 12 seconds.
15. **Pass line set first** (we are right if… / we are wrong if…, set before the test runs). Innovation / Test Card; founder / experiment. → At the end the card reads `passed` or `failed` against what was promised, not what was hoped.
16. **How sure, worked out** (from the number and kind of sources, not typed). Researcher / insight strength; VC / memo claims. → "Strong: 6 interviews, 2 segments" vs "weak: 1 founder said".
17. **Needs a source.** A claim shows "no source" until something backs it (a document, a link, evidence, a media moment). Consultant / ghost deck slides; VC / memo. → Before the meeting, every unsupported claim is lit.
18. **Supersedes.** A new card replaces an old one. The old one is drawn struck through, with "replaced by →", and stays readable. Decision log; researcher / a retired insight; founder / a pivot. → "Which decision holds now?" is answered on the canvas.
19. **Disagrees** ✓ (the `!` when evidence clashes); make it span linked cards too ("contradicts finding X"). Researcher / conflicting insights. → The fight is visible, not buried.
20. **Turn into.** Change a card into another type keeping its links, evidence and history (a nugget becomes an insight, a finding becomes a problem, a lead becomes a deal; ✓ partly as "change type"). Researcher, sales. → Nothing is retyped.

**D. Numbers**
21. **Counts and sums from links** (fixed menus: count, sum, latest, share × a link kind or the members). Product / "asked by 14 · €60k"; VC / portfolio. → One number to argue over.
22. **Target and progress.** A number against a goal as a bar, with the date it is due. Staff / milestone "10 paying customers by week 8"; founder. → "6/10 · 3 weeks left" on every company.
23. **Readings over time.** Dated values with a small line on the face (fed by 10, or pasted). Founder / KPI; PM / metric. → The trend is on the card, not in a spreadsheet.
24. **Scored by several people on a rubric.** The type names 3–5 criteria; each person scores alone; the card shows the average and the **spread**, and a wide spread is lit for calibration. Staff / applications; VC / IC; innovation / portfolio review. → The disagreement is the agenda.
25. **Ranked by risk.** Importance × evidence (the assumption map), worked out from fields and evidence; it places the card on a matrix by itself. Innovation; founder; PM. → "Test this one first" is obvious.

**E. People**
26. **Owner and people fields.** Who holds it, who's asked, mentors. Needed by 10, 27 and 28. Privacy: members only, as Talk does. Everyone. → "Mine" filters work on any type.
27. **Votes (a round).** Each person gets N dots; votes stay hidden until the round closes; the result is kept on the cards as a dated number. Rounds can be repeated and compared (Miro users ask for exactly this). Workshops, PM prioritising, staff picking demo-day order. → The vote is a record, not a dotted picture.
28. **Sign-off.** Named people must agree; the card shows who is still to agree. It *warns* on moving past a stage without agreement (it can also block, if a bundle maker chooses that). Innovation / a stage gate before money; VC / IC; decisions. → "Waiting for Can and Lea" on the gate.
29. **Asks someone.** The card carries a question to a named person and appears in their "Waiting for you" until answered (D-510). Founder → mentor; staff → founder; PM → researcher. → Office-hours follow-ups don't get lost in email.

**F. Connected across cards and workspaces (the ontology)**
30. **Depends on / blocks.** A link kind with a lamp: a blocker not done lights everything that depends on it. Product / release; consultant / workplan; staff / milestone order. → "Blocked by 2" before anyone asks.
31. **Gate (milestone).** A card that comes before a stage and holds its check (members done, a sign-off, a number reached). It warns by default; it can move by itself only on objective checks (rule c). Staff / program stages; innovation / funding stages. → The cohort board shows who passed gate 2.
32. **Template and instances.** Staff define a card once (a milestone "First 10 users", with its check). Every company gets its own copy with its own state. The template shows "14 of 20 done". Staff / cohort progress; consultants / a standard workstream per client. → One look at the template gives the whole cohort's progress.
33. **Mirrored into another workspace (one truth across workspaces).** A card in the founder's workspace appears, read-only or with chosen fields, on the accelerator's cohort canvas. The founder updates once; staff see it live, with staff-only notes beside it. Staff + founders; VC + portfolio; consultant + client. → No more chasing weekly spreadsheets. This is the user's "connected system", and it makes North Star a place a whole program lives in, not one team's board. It is the most costly item here (rules, who may see what), but it is the one no whiteboard has.
34. **Visible to chosen people only, per field.** Staff-only notes or a score on a shared card. VC / partner comments; staff. → One card for both sides, no second file. Costly; needed with 33.

**G. Actions: the card's own buttons, one undo step each**
35. **Make linked, carrying fields.** "Make a Learning card from this Test", "Make a Deal from this Lead". Innovation, founder. → The next step is one press.
36. **Ask on entering a stage.** Lost → why?; read → log as evidence; out → "2 open bugs, ship anyway?". Sales, innovation, product. → The learning is captured at the moment it happens.
37. **Write it up.** The agent drafts a document from the card, its inside and its links (memo, update email, release notes, readout), shown as a proposal. VC, founder, PM, consultant. → Friday's update is 80% written.
38. **Made from outside (a form).** A link anyone can fill (an application, a screener, feedback) makes a card of this type in a holder. Staff / intake; researcher / recruiting; PM / feedback. → Applications land as cards, ready for the rubric (24).

**H. How it is seen**
39. **Its own headline and lamp** (picked from its numbers, stage or check). Everyone. → Zoomed out, every card says one true thing.
40. **Its contents as a lens.** Members as a deck by stage, readings as a timeline, checklist as a table (doors). Staff / the cohort as a pipeline; VC / the diligence list. → The same truth in the view the job needs.

== 3. One bundle built only from these: "Our Accelerator" (proof of configurability) ==
- **Startup** (holds; part of the cohort; a mirror from the founder's workspace, 33; readings, 23, with a weekly check-in, 10; a stage with time, 8)
- **Milestone** (template and instances, 32; target, 22; a gate, 31; sign-off by a partner, 28)
- **Application** (made from a form, 38; scored by a rubric, 24; turned into a Startup, 20)
- **Office hour** (repeats, 11; asks someone, 29; makes tasks linked, 35)
- **Weekly update** (repeats, 11; compared with last time, 13; write it up, 37)

Nothing in it is ours alone. If the Founder six are expressed on the same switches, the "we can, they can't" gap closes.

== 4. Most valuable first (by jobs covered × weekly use) ==
1. 21 counts, plus 39 headline (cheap, worked out, no rules changes).
2. 8 stage with time, plus 9 expires, plus 30 depends on (lamps that feed "Waiting for you").
3. 10 check-in, plus 23 readings, plus 13 compared (the weekly ritual in every persona).
4. 15 pass line, plus 16 how sure, plus 25 risk rank (the testing loop; Founder and innovation).
5. 24 rubric scoring, plus 27 votes (people deciding together; accelerators and VCs).
6. 32 template/instances, then 33 mirror (the cohort; the biggest moat, the biggest cost).

**Leave out as gimmicks:** free formulas, rules that fire rules, timers that write judgments, custom face layouts, two-way sync with Jira or CRMs.

== Sources ==
- [Techstars: inside an accelerator](https://www.techstars.com/the-line/advice/inside-a-techstars-accelerator-what-to-expect-from-the-three-months), [Techstars 13 weeks](https://www.techstars.com/blog/program-news/inside-a-techstars-accelerator-13-weeks-from-orientation-to-fundraising), [Accelerator KPIs (vendor)](https://www.acceleratorapp.co/en/blogs/accelerator-program-kpis), [Standardizing application reviews (vendor)](https://www.acceleratorapp.co/en/blogs/how-to-standardize-accelerator-application-reviews/)
- [Affinity: VC due diligence checklist](https://affinity.co/guides/due-diligence-checklist-for-venture-capital), [Affinity: structured deal pipelines](https://www.affinity.co/blog/structured-deal-pipelines-vc-dealmaking)
- [Dovetail: atomic research](https://dovetail.com/blog/atomic-research), [NN/g: research repositories](https://www.nngroup.com/articles/research-repositories/)
- [Strategyzer Test Card](https://www.strategyzer.com/library/validate-your-ideas-with-the-test-card), [Learning Card](https://www.strategyzer.com/library/capture-customer-insights-and-actions-with-the-learning-card), [Testing Business Ideas summary](https://www.strategyzer.com/library/testing-business-ideas-book-summary)
- [Product Talk: opportunity solution trees](https://producttalk.org/2023/12/opportunity-solution-trees/), [Productboard: link feedback via insights](https://support.productboard.com/hc/en-us/articles/360056354514)
- [Umbrex: issue tree](https://umbrex.com/resources/frameworks/strategy-frameworks/issue-tree/), [Hypothesis-driven consulting playbook](https://thinkinsights.net/index.php/playbooks/problem-structuring-hypothesis-driven-consulting-playbook-issue-trees-mece)
- [Visible: YC-style updates](https://visible.vc/blog/tips-from-yc-using-asks-metrics-and-a-recap-to-power-your-investor-updates/), [Visible: update benchmarks](https://visible.vc/reports/investor-update-benchmarks/), [AVC: the weekly email](https://avc.com/2019/02/the-weekly-email/)
- [Fowler: architecture decision record](https://www.martinfowler.com/bliki/ArchitectureDecisionRecord.html), [Microsoft: ADRs](https://learn.microsoft.com/en-us/azure/well-architected/architect-role/architecture-decision-record)
- [Miro voting help](https://help.miro.com/hc/articles/360017572274), [Miro community: recall past voting results](https://community.miro.com/ask-the-community-45/can-i-recall-previous-dot-voting-results-on-a-miro-board-17815), [Notion: buttons](https://www.notion.com/help/guides/automatically-generate-blocks-pages-with-buttons), [Notion: repeating templates](https://www.notion.com/en-gb/help/guides/automate-work-repeating-database-templates)
- Many accelerator and update sources are vendor or blog material. I found no official YC or Techstars description of their internal KPI tracking.


### ontology

ONTOLOGY FOR NORTH STAR: research and proposal (no files edited)

Files read: docs/specs/card-depth.md (its recommendation), docs/specs/card-types.md §4.4–4.5, docs/specs/holders.md, src/model/edges.ts, src/model/cardTypes.ts, src/model/ownTypes.ts, src/model/packs/founder.ts, src/model/packs/more.ts, the exports of src/model/cardFacts.ts.

== 0. The short answer to the user's point 2 ==

The user is right, and the app already works mostly this way. A card's status lives in one place, the card's own document. A deck whose columns are a field writes that field when a card is dropped, and the plane, table, matrix, finder and agent all read the same field. So a status changed on a deck already shows everywhere. Links are workspace-wide too, not per plane.

The first round's "never moves by itself" was about something narrower: a person's judgement being overwritten by a count (a Finding turning `validated` because 5 pieces of evidence exist). The clean rule that settles it:

**Every value is one of three kinds, never two at once:**
1. **Set.** A person, or a proposal they accepted, writes it. It is stored once and every view shows it. A deck drop is a set.
2. **Worked out (derived).** It is computed when read, from links, members, parts, evidence or rows. It is never stored, so it can't disagree with its inputs, and it updates everywhere the moment an input changes. Examples: `7/9 done`, `2 open · €30k`, confidence.
3. **Suggested.** A worked-out value that disagrees with a set one is shown beside it with one press to accept (`looks answered · set`). Nothing is overwritten.

A type maker chooses, per field: if they want it automatic, they make it worked out (then nobody sets it). If a person sets it, nothing overwrites it. The only conflict was a field that was both, and that is no longer allowed. Propagation across cards that WRITES (a release going out marks its features shipped) is a fourth thing, a **cascade**. It runs only through a named action, previewed, one undo step (see §4).

== 1. What other tools do (what to take, what to avoid) ==

- **Palantir Foundry Ontology:**
  - Object types with properties, and link types named on both sides with their cardinality.
  - **Action types**: the only way to change objects. Each is named, checked and can have side effects.
  - **Functions** for derived values.
  - **Interfaces**: one shape that several object types implement, so a view can take "anything that is Trackable".
  - Take: interfaces (our abilities and roles are already half of this), actions as the one door for cascades (our `src/ops/` is that door), and relations named on both sides.
- **Fibery:**
  - Relation fields with cardinality (1–1, 1–many, many–many), named on each side.
  - Lookups and rollups. A "Workflow" field whose states each have a category (not started / started / finished).
  - Take: **state categories**. They let one deck, one "done" count and one "Waiting for you" understand every type's stage word.
  - Avoid: Fibery's formula language and automation builder (the market's top complaint, as card-depth.md found).
- **Jira / Linear:**
  - Issue links named both ways (`blocks` / `is blocked by`).
  - Every custom status mapped to To Do / In Progress / Done.
  - Take: the same as Fibery's categories. It is proven at huge scale with fully custom workflows.
- **Anytype:**
  - Relations are global objects shared by many types: one "Status" or "Due date" relation used across types.
  - Sets query by type and relation.
  - Take: a shared vocabulary. "The state field" and "the date" mean one thing across types.
- **Tana:**
  - Supertags with fields. A supertag can **extend** another and inherit its fields.
  - Fields can be limited to "instances of supertag X". Live search nodes.
  - Take: one-parent inheritance ("a kind of").
  - Avoid: deep chains. Tana users get lost in tag inheritance more than two levels deep.
- **Notion:**
  - Two-way relations: the other side appears on the other database automatically.
  - Rollups: count, sum, percent checked, show original.
  - Take: two-way by default and the small rollup menu.
  - Avoid: rollups over rollups, and formulas. This is the "relations trap".
- **Kumu:**
  - Typed connections with direction (directed, mutual, undirected) and their own fields.
  - The map is drawn from the data.
  - Take: direction as part of a relation's meaning (`competes` is mutual; `solves` is directed).
  - Avoid: network metrics (card-depth already said no).
- **RDF / OWL knowledge graphs:**
  - `subClassOf` (inheritance).
  - Properties with domain and range (which types a relation joins), `inverseOf`, cardinality limits.
  - Transitive properties (part-of of part-of is part-of).
  - Take: domain and range, inverse, cardinality and transitivity, as plain settings.
  - Avoid: inference engines that create facts nobody can see the reason for.

The common lesson: the strong systems make **relations, state and change** first-class and keep **computation** in a small closed menu. The weak ones hand people a language.

== 2. Where North Star stands today (from the code) ==

Already good:
- One field, one truth on the card. Edges are workspace-wide.
- `LINK_KINDS` has 8 kinds, each with a forward and backward word (`solves` / `solved by`).
- `TypeRelation` gives `here` and `there` names and `expected` (must).
- The flow is read from relations (`inFlow`).
- `role` is a weak, one-parent "is like one of the six" (`isLike`, `andLike`, `kinOf`), which is already inheritance in disguise.
- Abilities (status, parts, holds, plan, tags) are interfaces in disguise.
- `factsOf` and `confidenceOf` are already derived values (confidence from a package's members, the suggested P1–P3 "never written").

Gaps against an ontology:
- **No cardinality.** A Deal `part of` an Account (more.ts) can be part of three Accounts. The panel shows a list where it should show one slot.
- **No real state.** Each type names its stage differently: Founder `validation`, feature `status`, Bug `state`, Release `state`, Question `state`, Deal `stage`. Nothing knows that `won`, `fixed`, `out`, `answered` and `shipped` all mean "done". So no view can say `7/9 done` across a Release's mixed members.
- **Relations are not named freely.** An own type picks one of the 8 kinds and can only rename the far side (`there`). "blocks / blocked by" or "measures / measured by" can't be said.
- **No worked-out values on own types.** card-depth planned them for bundle types first and own types "later". That breaks point 3.
- **Relations don't feed abilities.** A Finding linked to a Problem doesn't become its evidence.
- **Asymmetries that break "an accelerator gets everything" (point 3):**
  - Own field kinds are only text, long, number and choice. The six also use `choices`, `scale`, `date`, `link`, `check`, `person` (FieldKind).
  - Own roles are only who, pain, rival, bet. The six also have `build` and `group`.
  - The `parts` ability is the six's alone ("no parts" in ownTypes.ts).
  - An own type has one list (`rows`). Only the six's lists can be `scored` in a matrix (a feature's must-haves). An own list is matched only through the `rival` role.
  - The FOR filter, the confidence rule, the priorities' suggested order and `+ test it` reach own types only through a role.
  - Bundles are code (packs/more.ts). An accelerator can't make one, share it, or update it later.

== 3. The proposal: North Star's ontology in seven parts ==

Every part below is settable in the card types window with menus and words, never code. **One check holds it:** the Founder six must be writable as a stored bundle doc in this same format, and a unit test round-trips them. If our own six need something the window can't set, the test fails. That turns point 3 into a rule the checks enforce, in the project's style (D-339).

**3.1 Types, and "a kind of" (inheritance)**
- A type may be **a kind of** one other type (any type, not only the six; one parent; at most 2 levels).
- It inherits the parent's fields, state, relations, worked-out facts and abilities, and can add its own.
- Every place that takes the parent takes it (today's `andLike`, made general).
- `role` becomes "a kind of customer / problem / competitor / idea / feature / package". The FOR filter, confidence and priorities follow for free. `build` and `group` open up (a kind of feature, a kind of package).
- Example: an accelerator's KPI is a kind of Product's Metric; a Mentor session is a kind of Interview.

**3.2 Abilities as interfaces**
Views ask abilities, never types (as check:kit's `typeName` already demands). The set grows. Each is available to every type:
- **has a state**: one choice field marked as the state, each value given a category: `not started · going · done · stopped`. `stoppedAt`/`stageAt` is kept, which is what card-depth's "how long" needs.
- **tested**: today's status plus evidence.
- **planned**: today's plan.
- **holds**: a frame.
- **has parts**: a fold tree. It opens to own types.
- **dated**: one date or a span, so timelines draw cards, not only tasks.
- **has a target**: a number with a goal. Worked out: reached or not.
- **a list inside**: with `matched to` and `scored`, both open to own types.
- **tags**.

**3.3 Relations as first-class**
A relation on a type doc (today's `links[]`, grown) has:
- **from type, to type** (domain and range). Kinds of a type count, through §3.1.
- **its family**: one of today's 8 kinds. The family gives colour, filter group and meaning, so the design job stays fixed (D-394), while the name is free.
- **its name both ways**: `blocks` / `blocked by`, `measures` / `measured by`. Today's `here` and `there`, both free.
- **direction**: one-way or mutual (`competes` is mutual).
- **how many on each side**: one or many. "A Deal is part of **one** Account, an Account has many Deals." With one, the panel shows a slot, the picker replaces instead of adding, and the map draws `1 — *`.
- **must**: today's `expected`. Warn only.
- **what it feeds**: optional. "counts as evidence for / against the card it points to". A Finding `supports` a Problem shows in the problem's `testing +3`. This is how relations and abilities connect.
- **transitive**: only for the contains family (part of a part is part of the whole), for roll-ups.

Data: edges stay as they are (`kind` plus the two card types). A relation is found by (from type, kind, to type), and the window refuses two relations of one kind between the same pair. So no data move is needed.

`holds` and `part of` become two drawings of one "contains" relation: `part of` is one parent and folds as a tree; `holds` is many and is drawn as a frame. Same roll-ups, different picture.

**3.4 Worked-out facts (a closed menu, no formulas)**
A type may show up to 3 facts, each one sentence picked from menus:
- `[count | sum | share done | latest | soonest]`
- `of [a relation's cards | members | parts | evidence | list rows]`
- `[field, for sum/latest/soonest]`
- `[only those not done | only those done | all]`, by state category.

Plus one **worked-out state**:
- `done when [all | any | none] of [relation/members] are [category]`
- or, for a target, `reached when now ≥ target`.

Rules:
- A fact may read another worked-out value one step deep, never in a circle. The window refuses a fact that depends on itself.
- A press on a number lists the cards behind it (card-depth's step 1).
- The face marks a worked-out value with a small sign (`worked out`). The panel says from what.

**3.5 Constraints: warn, never block**
- What is checked: must links, how-many, a state moved to `done` while a worked-out state disagrees, a date passed.
- Each is said in three places: the card's panel, a lamp on the face, and the agent's `query`.
- The rules (firestore.rules) only check shape, as today. A card is never refused for breaking a type's constraint, because real work runs ahead of its model.

**3.6 Change: set, worked out, suggested, and cascades**
- **Set:** one write, one undo step. Every view shows it (as today).
- **Worked out:** no write. It follows its inputs, including their undo.
- **Suggested:** shown beside the set value. One press sets it, and that is one undo step.
- **Cascade (on entering a state):** a type maker may add up to 3 **offers** per state category or value. Each offer is one of three:
  - "set [field] of [relation/members] to [value]"
  - "make or pick a linked [type]"
  - "log as evidence on [relation]"
- How a cascade runs:
  - It runs when a card enters that state, from any view: deck, panel, agent.
  - It shows as a preview listing every card it touches, each one untickable.
  - Accepted, the trigger and the cascade are **one batch, one undo step** (D-369's batch).
  - Each written field remembers why (`shipped · from Release 2.1, by Ata`), in the change log and in the panel.
  - **A cascade never sets off another cascade** (one hop), so it stays understandable.
  - Skipping is always allowed. Nothing is ever written without the preview.

**3.7 Bundles that anyone can make**
- A bundle is a stored doc: types, relations, facts, offers, use case, a starter canvas (planes and decks laid out), and a version.
- An accelerator makes one in a workspace (`make a bundle from these types`), shares it by a link or code (as joining works today), and founders bring it in. That is D-522's "from another workspace", made shareable.
- When the accelerator publishes v2, every workspace using it is **offered** the update: a list of changes, with the same safety as D-499's field and type changes.
- Our own bundles (Founder, Product, Research, Sales) are the same docs. Nothing is ours alone.

== 4. One truth across views ==

- **Plane, deck, table, matrix, timeline, finder, Talk, agent:** all read the card's set values plus worked-out values computed from the same loaded data. Nothing is copied.
- **Values that belong to a view, not the card,** must look different and say so:
  - a table's own columns and a matrix's cells (they are the piece's)
  - a plane's spot and fold (per plane)
  - a filter (per tab, D-308)
  
  Their head says `this table's`, so nobody mistakes them for the card's truth.
- **A deck's columns:**
  - A deck can use the state field and any choice field as columns.
  - A worked-out field may be shown as columns, but a drop there is refused with "worked out from 3 findings". That is the one honest refusal.
  - A drop onto a state category with offers starts the cascade preview.
- **Timelines** draw any `dated` card, so a Milestone's date and a Release's date show beside tasks.
- **Live collaboration:** a set wins last per field, as now. Worked-out values recompute in every tab from the shared data, so they agree without being written.

== 5. The agent and the ontology ==

- **Reads** the ontology as a schema in its map: types, a-kind-of, relations with both names and how many, state categories, facts, offers. `get` returns each value labelled `set` / `worked out` / `suggested`.
- **Speaks** in the relation names ("Deal Acme is part of Account Acme").
- **Writes** set values only, through `src/ops/`. A state change it proposes carries its cascade inside the same preview. It never writes a worked-out value.
- **Keeps the ontology.** `query` gives:
  - broken must links
  - how-many over its limit
  - set disagreeing with worked out ("Question says open, 2 solid findings")
  - stuck states (`going` for 14 days)
  - types that duplicate each other
  
  These feed its morning note and `/review`.
- **Changes the ontology** only as type changes in preview: a new relation, a cardinality, a fact. It says how many cards each touches (as phase 7 does).

== 6. Five worked examples ==

**1. Founder: an idea's status changed on a deck**
- Setup: a deck of ideas, columns = status. Mia drags "Pay-later for grocers" from `testing` to `validated`.
- Set: its `validation` is written once.
- Shows everywhere:
  - the plane's face lamp
  - the table's status column
  - a matrix's head
  - the finder
  - a Talk mention's badge
- Worked out, at once:
  - The problem it solves reads `solved by 1 validated idea`.
  - Features resting on it get higher confidence (`confidenceOf`).
  - In the priorities deck, one feature's suggested order turns `P2 → P1`, yellow, never written.
- Suggested: if its evidence reads `+1 −3`, the face shows `validated ! evidence mostly against`. Nothing is overwritten.
- Offer (the type's, on `done`): "log what it taught as evidence?" if a test task finished.
- Undo: one step, and everything above follows back.

**2. Product: a Release goes out**
- Setup: a release deck, state `planned · in test · out` (out = done).
- Worked out before the move: the face reads `7/9 done · 2 bugs open`, counting features `shipped` and bugs `fixed` through their own state categories.
- Moving to `out` gives a warning and an offer:
  - "2 bugs still open (being fixed): ship anyway?"
  - "Mark the 7 features shipped? ☑ each."
- Accepted: one batch, one undo step. Each feature reads `shipped · from Release 2.1`.
- Worked out further:
  - Requests linked to those features read `built in 2.1`.
  - Their Accounts (through `asked by`) count as told or not.
- Suggested: "tell 3 accounts", in "Waiting for you".

**3. Sales: a Deal is lost**
- Setup: a pipeline deck.
- Relations:
  - Deal `part of` **one** Account. A second Account asks "replace?".
  - Objection `lost us` / `lost to` Deal.
- Drag Acme's deal to `lost` (done badly). The offer: "Why? Pick or make an Objection." The link is made in the same undo step.
- Worked out:
  - the Account: `1 open · €12k` (was 2 · €30k)
  - the Objection: `lost 4 deals · €60k`
  - a feature linked to that Objection: `would unblock €60k` on its face in the product team's priorities deck
- Not written: the feature's priority. The agent's morning note suggests looking at it.

**4. Research: a question answers itself, honestly**
- Question's state is **worked out** by its maker: `answered when any linked Finding is solid`.
- Selin marks a Finding `solid`. The Question reads `answered · worked out` everywhere, and the deck can't drag it (said why).
- The Finding's relation `supports` a Founder problem feeds evidence, so the problem reads `testing +3`.
- If instead the maker had made the Question's state **set**, it would read `open · looks answered (2 solid) · set`. One press sets it.
- Both choices work. The maker picks which one their team means.

**5. An accelerator's own bundle**
- "Cohort Lab" makes the bundle "Milestones":
  - **Milestone:** has a state (`planned · working · met · missed`), dated, holds cards.
  - **KPI:** a kind of Metric, so it has now, target and `reached` worked out.
  - **Mentor session:** a kind of Interview, so its quotes become evidence.
- Relations:
  - KPI `measures` / `measured by` Milestone, many to one, must.
  - Milestone `depends on` / `needed by` Milestone.
- Worked out on Milestone: `3/4 KPIs reached · due in 9d`.
- Offer on `met`: "log the mentor sessions' lines as evidence?"
- A founder drags a Milestone to `met` with one KPI short. It reads `met · 1 KPI short` (suggested, not blocked).
- The lab shares the bundle by link to 20 founders. Later v2 adds a `runway` field to Milestone, and each workspace is offered the update.
- Every part used here is also what our own Founder and Sales bundles use. The lab could not tell them apart.

== 7. Order to build (smallest first, each useful alone) ==

1. **State categories, and a date field kind for own types.** They unlock generic `done` counts, decks and lamps.
2. **Relations:** names both ways, how many, the "one relation per pair and kind" rule. No data move.
3. **Worked-out facts and a worked-out state from the closed menu, for every type.** This is card-depth's slice, opened to own types now, as point 3 demands.
4. **Close the asymmetries:** own field kinds (choices, scale, check, link), parts, scored lists, kind-of replacing role. Then the Founder round-trip test.
5. **Relations that feed evidence; offers and cascades** through ops with preview.
6. **Bundles as shareable, versioned docs.**

== 8. Risks ==

- **The formula trap.** Keep the fact sentence closed: five measures, five sources, three filters. No AND/OR, no arithmetic between fields beyond `now ≥ target`.
- **Cost:** worked-out values are computed in the browser from data already loaded. "Waiting for you" on the server (the glance) only needs state categories and dates, so cap what it works out.
- **Rules:** type docs grow (cardinality, categories, facts, offers), so `validCardType` in firestore.rules and limits.ts grow together. Card writes don't change.
- **Migration:** existing stage fields need a category per value. The bundles get them in code. An own type gets a one-time "which of these mean done?" in the window, guessed for the user to confirm.
- **Undo:** a cascade must stay within D-369's batch (1000 docs). The preview says so past that.

== 9. Questions for the user ==

1. Per field "set or worked out, never both", plus suggestions shown beside. Is this the connected system you mean? (Recommended: yes.)
2. Cascades as offers in a preview, one hop, one undo step, or should some run without asking? (Recommended: always previewed. A type maker may tick "accept by default", but the preview still shows.)
3. "A kind of" with one parent, at most 2 levels, replacing role? (Recommended: yes.)
4. Bundle sharing: by link and code between workspaces now, or a public gallery of bundles later? (Recommended: link now.)
5. Should an accelerator ever see across its founders' workspaces (a cohort view)? It is a privacy question, so leave it out of this plan unless wanted.


### bundle-authoring

BUNDLE AUTHORING: making North Star configurable for people who build bundles (an accelerator, a consultancy, a product team, a teacher)

I only read files and edited nothing. I read docs/specs/card-depth.md (its recommendation), docs/specs/bundles.md, src/model/ownTypes.ts, src/model/cardTypes.ts, src/model/packs/founder.ts, src/model/packs/more.ts and the list of src/ops, and I did web research.

== 1. Where we stand today (from the code) ==

Nobody outside our code can make a bundle today:
- **Bundles are code.** The four bundles (`FOUNDER_PACK` in packs/founder.ts; Product, Research and Sales in packs/more.ts) live in code.
- **Use cases are a fixed list.** The ids are `idea|build|learn|sell`, and firestore.rules (`validUses`) and a type's `bundle` field only accept ids from that list.
- **What people can already do:** make their own types (`cardTypes/`), keep types for themselves (`users/{uid}/cardTypes`) and bring types in from another workspace. They cannot package types into a bundle, give it a use case, a starter canvas or a guide, share it by link, or update the workspaces that installed it.

The Founder six can do things a person's own type cannot. This is exactly the "we can, they can't" the user warned about:
1. **Parts ("part of", a tree folded inside a card).** The six have a `parts` ability. ownTypes.ts says plainly "no parts" for own types.
2. **A scored list.** A feature's must-haves unfold as matrix rows (`scored`). An own type gets one plain list (`OWN_LIST = 'rows'`), never scored.
3. **A matched list.** A competitor's features are matched to ours (`matches`). An own type gets this only by taking the role `rival`, not as a switch.
4. **Regions.** A competitor's regions, with a REGION filter that knows a place sits inside bigger ones, are the competitor's alone.
5. **Holding a list.** The six can in principle hold several lists. An own type gets one.
6. **Field kinds.** Own fields are only text, long text, number and choice. The six's behaviour relies on dates, links and people elsewhere (tasks, evidence). An accelerator needs at least date, address (url), several choices and a person.
7. **Status names.** The tested ability's steps (`VALIDATIONS`) are fixed words. An accelerator cannot say `Discovery → Validation → Traction → Demo-ready`.
8. **Signs and colours.** A type gets 22 drawn signs and 6 own colours. That is fine for now, but it is a limit.

== 2. The principle I recommend (it answers the user's point 3) ==

**"Founder is just the first bundle made with the public builder."** Every bundle we ship must be written in the same stored format, and must be buildable in the same window, that an accelerator uses. Two concrete guards, in the project's style:
- **A same-shape test** (like tests/unit/sameLists.test.ts). Each of our bundles is turned into the stored bundle format and read back through the same validator the rules use. If one of ours needs something the format cannot hold, the test fails.
- **A parity check** (like check:kit). Every key of `TypeAbilities`, and every list or field feature, must have all three of:
  - a stored form in `cardTypes/`,
  - a switch in the card types window,
  - a tool for the agent (`create_card_type` / `update_card_type`).

  A new ability that lacks one of these is refused. This stops the gap above from ever coming back.

So the first work is closing the gaps in §1 (parts, a scored list, a matched list as a switch, more field kinds, stage names) before any sharing is built. Sharing a bundle that is weaker than ours is the thing that would turn people away.

== 3. How others do it (research, short) ==

- **Fibery.** "Share as template" sits on a space, or on the whole workspace map, and you pick which parts go along. The template is a live link: updating it changes what new installs get, not what is already installed. Deleting the space kills the link.
- **Tana.** Anyone can make a template. You put the supertags in a "template package node", publish, and "Share as template" gives an install link. The install has a preview and a choice of workspace, and then a "Get started" tab with instructions. A community "pattern library" came before the official store. Their lesson: people badly want to share structures.
- **Notion Marketplace.** A template is copied into the buyer's workspace and is then a separate copy. There is no update path for buyers. Creators get "access locking" against resale, and analytics only for Marketplace sales.
- **Airtable managed apps (org library, Enterprise).** The best model for updates:
  - The author publishes from a development base.
  - Each install chooses when to take an update: "Updates available", with a snapshot first.
  - Changes flow one way only.
  - Managed fields cannot be renamed, deleted or changed in type, but the installer may add their own tables, fields and views freely.
  - On a conflict, the installer's change wins.
  - "Unmanage" makes an item fully editable but cuts it off from updates, and cannot be undone.
  - The author's Builder Hub shows each install, who added it, its update status and an install count.
- **Miro.** Company templates are shared by admins with all teams, and admins can "feature" them. Only the owner can edit a template, and people ask for a "publisher" role. The public Miroverse is reviewed by Miro (about 2 days).
- **Coda Packs and Obsidian plugins.** Here the builders write code (a JS SDK, a plugin reviewed when listed). This is powerful but it is a programming language, which the user ruled out. It also brings security and review costs. We should not go there.

What makes a no-code builder powerful but usable, seen across all of them:
- start from something that already works (a space or workspace), not from a blank form;
- previews before installing;
- abilities as switches with a few settings;
- recipes and examples;
- a "get started" page that comes with the install;
- a one-way update the installer controls.

== 4. The proposal ==

**4.1 What a bundle is (data, the same shape for ours and theirs)**

`bundles/{bid}`, owned by people:
- name, sign, colour, a one-line "about";
- **its use case line** ("Run the Founder Lab program"), so it shows in `What you do here` and on a new workspace's tile next to ours;
- who can see it (private | anyone with the link | named people);
- latest version;
- an install count that only the server writes.

`bundles/{bid}/versions/{n}` is a frozen copy of one version. It holds:
- **types**: today's stored form, each type and each field with a stable `key` so updates can find them again;
- **links between types** (the map), including links to the Founder six ("needs Founder": installing it brings the six);
- **stage meanings** (see 4.3);
- **a starter canvas recipe**: planes, sections, headings, tables, decks and matrices as pieces, with example cards optional and tagged as examples;
- **guide pages** (Markdown);
- **an agent note**: how this method works, in the author's words;
- **a change line** ("v3: Demo day date on Startup; new type Mentor session").

Each card type has the abilities the window offers, each a switch with up to 3 settings and a live card beside it (the window already shows one, "Workshop"):

| Ability | Switch | Its settings |
|---|---|---|
| holds cards | on/off | which types it may hold |
| part of | on/off | part of what (its own type, or a named one) |
| a list inside | on/off | its row name; fields; grouped by; scored for a matrix (yes/no); matched to a type (pick one) |
| has a plan | on/off | (none) |
| can be tested | on/off | the steps' own names (4.3) |
| has a stage | on/off | its steps' names and what each means (4.3) |
| like a … (role) | a choice | (none) |
| needed links | per link | must or not |

This answers the user's "every ability available": each ability is one row here, and the parity check keeps it that way.

**4.2 Authoring (four ways to start, one editor)**
1. **From a workspace** (the strongest start, as in Fibery and Tana). "Make a bundle from this workspace" opens the editor with:
   - its own types and the map,
   - one or more canvases picked as the starter,
   - a Docs folder picked as the guide.
   The accelerator builds and uses its method in a real workspace first, then packs it up.
2. **From a description** (the agent). `describe it` already exists for one type; grow it to a whole bundle. For example: "12-week program, founders do 20 interviews, weekly metrics, demo day". The agent proposes it as a preview workspace, shown, never made unasked (as the agent does today).
3. **From an example.** Fork one of ours (Founder, Product, Research, Sales). Ours are bundles too, so this is free.
4. **From blank**, rarely needed.

The editor is the card types window grown, with pages under its side head:
- About & use case;
- Types (as today);
- Map (as today);
- Starter canvas (pick canvases; "include examples" yes/no);
- Guide (pick pages);
- Agent note;
- **Try it**;
- Publish.

**Try it** opens a new workspace with the bundle installed, on Firebase in memory. D-494 and the situations' stage already give us this. The author can therefore see exactly what a founder will get, at no cost and with no real data.

**4.3 Stage names that keep their meaning (this answers point 2, the ontology)**

An author names the steps their own way, and maps each step to one of a few fixed meanings. Jira's status categories work the same way: many names, three meanings.
- **For "can be tested":** each own step maps to hypothesis, testing, validated or invalidated.
- **For a stage:** each step maps to not started, under way, done well or dropped (done badly).

The app reads the meaning everywhere:
- the confidence rule,
- the decks' finished column,
- counted facts ("3 open"),
- "Waiting for you",
- the agent.

So the accelerator gets its own words, and the system stays connected. A card moved on a deck sets the stage once, and every view shows it, because they all read one field. Meanings are also what makes moving information along safe:
- Showing one truth everywhere is right. It is not a copy: every view reads the same field.
- Counting is right ("validated by 3 of 5").
- Suggesting a change from counts is right ("looks validated, set it?").
- Writing a status from counts is the one thing to avoid. It cannot be undone cleanly, it fights a person's own choice, and nobody knows why it changed. The other agents can argue that part. The mapping above is what lets any bundle take part in all of this.

**4.4 Starter canvas and guide**
- **Starter canvas.** It is placed as a new canvas on install, named after the bundle, never laid over what is there. Example cards carry an `example` tag, and a `clear examples` action removes them in one undo step.
- **Guide.** Guide pages become documents in a Docs folder named after the bundle, using the existing reader and writer (D-373), so they can be edited locally. Each type's `meaning` can point to a guide page: a type's panel shows "How Founder Lab uses this →", and the `?` book lists the bundle's guide.
- **The app's own lessons stay ours**, because they are code (D-315). The bundle's guide is the author's own, in the author's words. We should not build a lesson authoring tool; documents are enough.

**4.5 Publishing and sharing**

Levels, in order of building:
1. **Private.** Mine, usable in my workspaces. Today's kept types grow into this.
2. **By link.** Anyone signed in with the link sees a preview page and installs into a new workspace (it appears ticked on the tile) or an existing one (owners and editors). Day one for an accelerator: they send the link in their welcome mail.
3. **Named people / a program.** Visible in the `What you do here` list of the people the author names, with no link needed.
   - "Org library": North Star has no organisation today. Don't add organisations for this. A bundle shared with named people (emails, as invites work) covers an accelerator's cohort.
   - A real organisation concept is its own decision later (billing, SSO, admins).
4. **A public gallery: later, and reviewed** (as Miroverse and Obsidian review theirs), with abuse and moderation work. It is not needed for the first accelerator.

The install preview before anything is written shows:
- the types as small card faces;
- the map;
- a picture of the starter canvas;
- "adds 7 types, 1 canvas, 4 guide pages; changes nothing you have".

Installing is one undo step.

**4.6 Versions, updates, forks (Airtable's model, softened)**

Each installed type and field remembers `from: {bundle, version, key}`. When the author publishes a new version with its change line:
- **Workspaces are told, never changed.** The card types window and its Settings row say "Founder Lab v3: 2 new fields, 1 new type". An owner or editor presses `take it` (one undo step) or ignores it. Nothing is applied automatically.
- **Merge rules:**
  - Additions always apply: a type, a field, a choice value, a link, a guide page.
  - A rename applies unless the field was changed here.
  - A field changed here is marked `changed here`; updates skip it and say so (the installer wins, as in Airtable).
  - A deletion never removes data: the field stays, marked "no longer in Founder Lab", until the workspace removes it itself.
  - A kind change goes through the existing safe kind turns (step 3.4).
- **No locking at first.** Installers may change anything. A tool that refuses gets worked around (card-depth.md's lesson). A later "keep as given" mark on a field (it cannot be renamed or deleted, only added to) belongs with the program view (4.7), because only reporting across workspaces needs fields to stay comparable.
- **Fork:** `make my own copy`. A new bundle with `forkedFrom`, cut off from updates, as Airtable's "unmanage". Changes never go back to the original: no pull requests.
- **The starter canvas is not updated in a workspace that installed it.** It was a starting point. A new version's canvas is offered as "add the new starter canvas" if wanted.

**4.7 What the author sees (privacy)**

The author sees by default only how many workspaces installed it and which versions they are on. No names, no content, no counts of cards. Airtable shows the author each install and who added it, but our installers are other people's startups, so less is right.

Seeing a founder's work is not a bundle feature. It is membership: the founder invites a mentor into the workspace with today's invites and roles. Nothing new to build, and the founder stays in control.

**Later, its own decision: "report to the program."** An opt-in per workspace by its owners. It shares only the fields the author marked as reported (for example the stage and two numbers). The owners see exactly what goes and can stop it at any time. The author gets a program view: cohort × stage. This needs:
- the "keep as given" fields,
- a server function (like the glance, D-490),
- the privacy page,
- the user's decision.

It is a big reason an accelerator would pay, so name it, but do not build it first.

**4.8 The agent**
- **It builds a bundle from a description.** `describe it`, grown from one type to a whole bundle, shown in Try it.
- **It reads a bundle's agent note as information about the method, never as instructions.** The same as the web rule (D-360). The note is limited in length and shown to the workspace in the guide, so nothing is hidden.
- **The agent's tools cover every ability (the parity check).** That is what lets "set it up for me" work for any bundle.

== 5. What an accelerator needs on day one ==
1. **Every ability we have**, as switches: parts, scored and matched lists, holds, plan, tested, role, links. That means closing §1's gaps first.
2. **Their own stage names mapped to meanings**, so decks, counts and "Waiting for you" work for them.
3. **Field kinds:** date (demo day, next check-in) and address (pitch deck, site) at least. A person field can wait, because of the privacy questions.
4. **"Make a bundle from this workspace"**, with a starter canvas and a guide folder, and Try it before publishing.
5. **A share link**, a preview page, and install into a new workspace (shown on the tile as their use case) or an existing one.
6. **Publishing v2 and founders taking the update** when they choose.
7. **An install count.** Mentors join workspaces by today's invites.

Not on day one:
- the program view,
- named-people sharing (the link is enough),
- a public gallery,
- "keep as given",
- own signs and colours beyond the 22 signs and 6 colours.

== 6. Not now (non-goals) ==
- **No code from authors.** No scripts, formulas, plugins or SDK (unlike Coda Packs and Obsidian). Abilities stay switches with a few settings.
- **No automations authors build, and no rules that fire rules.**
- **No updates applied automatically**, and no update that deletes data.
- **No locking at first.**
- **No selling or paid marketplace, and no access locking against resale** (Notion's problem, not ours yet).
- **No public gallery until there is review and moderation.**
- **The author sees no content and no names by default.** The program view is opt-in, later, decided on its own.
- **No organisations as a new concept for this.**
- **No live sync of cards between workspaces** (Airtable sync style). A bundle shares structure, never cards.
- **No custom face layouts, CSS or uploaded icons.**
- **No authoring of app lessons.** A bundle's guide is documents.
- **No bundles that depend on other bundles**, except "needs Founder" (linking to the six).

== 7. Open questions for the user ==
1. Close the parity gaps (§1) first, before any sharing? (Recommended: yes. It is the user's own rule.)
2. Sharing levels for the first slice: private plus link only? (Recommended: yes.)
3. Updates: owners take them by hand, and the installer's change wins? (Recommended: yes.)
4. What the author sees: the install count only, with the program view a later opt-in decision? (Recommended: yes.)
5. Our four bundles moved onto the same stored format: now with the same-shape test, or after the first shared bundle works? (Recommended: write the test now, so ours can't drift. Moving the six's code itself can come later, as card-depth.md says.)
6. Field kinds now: date and address now, person later?

== Sources ==
- Fibery: [Space Sharing Read.me](https://community.fibery.io/t/app-sharing-read-me/1152), [Share the whole workspace (beta)](https://community.fibery.io/t/changelog-december-17-share-the-whole-workspace-beta/1248), [Space template name thread](https://community.fibery.io/t/space-template-name-is-not-used-when-creating-a-space-from-it/6000)
- Tana: [Tana templates](https://tana.inc/docs/tana-templates), [Create your first Tana template](https://outliner.tana.inc/learn/guides/create-your-first-tana-template), [Tana template store](https://outliner.tana.inc/blog/tana-template-store)
- Notion: [Selling templates on Marketplace](https://www.notion.com/help/selling-on-marketplace), [Finding templates on Marketplace](https://notion.com/help/finding-templates-on-marketplace)
- Airtable: [App library and components](https://support.airtable.com/docs/using-app-library-and-components-in-airtable), [Using Airtable templates](https://support.airtable.com/docs/using-airtable-templates)
- Miro: [Custom templates](https://help.miro.com/hc/articles/360019018899-Custom-Templates), [Custom Blueprints](https://help.miro.com/hc/articles/28400360101010-Custom-Blueprints), [Template publisher role idea](https://community.miro.com/ideas/template-publisher-role-for-enterprise-organiseations-4779)

The files I read are in /Users/atahankilic/Documents/north-star:
- docs/specs/card-depth.md
- docs/specs/bundles.md
- src/model/ownTypes.ts
- src/model/cardTypes.ts
- src/model/packs/founder.ts
- src/model/packs/more.ts


### code-fit

CODE-FIT REPORT: how card abilities are built today, and an architecture where any type (and any bundle, e.g. an accelerator's) can switch every ability on. I read the code only and edited no files.

== 1. How abilities work today ==

Short version: one format exists (CardTypeDef, src/model/cardTypes.ts). But "what a card can do" is spread over **six different mechanisms**, and only some of them are open to a type someone makes.

**1a. The five boolean switches (`TypeAbilities`: status, parts, holds, plan, tags)**
- Code asks for them by ability, never by type name (`typeCan`, `def.abilities.x`). The counts:
  - `holds` about 76 times
  - `status` about 27
  - `plan` about 18
  - `parts` 3 (cardInside.ts:44, CardPanel.tsx:826, CardTypeWindow.tsx:52)
- An own type (`ownTypeDef`, src/model/ownTypes.ts) can switch on:
  - `holds` (stored as `holds: true` on the type doc)
  - `plan` (`plan: true`)
  - `status`, as `tested: true`
- **Gap:** `parts` is hard-coded to `false` for own types (ownTypes.ts, `abilities: { … parts: false … }`). Only the Founder six's customer, problem, idea and feature can have parts. This is a "we can, they can't" gap.

**1b. "Given fields" (`given: true`)**
- An ability brings fields with it: plan brings priority, impact and effort (`PLAN_FIELDS`); tested brings `validation` (`TEST_FIELD`).
- These are stored in the card's `values`, beside the person's own fields, and counted against the 24-field cap (`fieldsMax`).
- This is a good pattern. It is how an ability "declares data".

**1c. Lists inside (`TypeList` on `def.lists`)**
- This is not a switch. It is a list with flags: `matches` (rows matched to another type's cards), `scored` (rows become matrix rows), `onFace`, `groupBy`.
- An own type can have one plain list (`OWN_LIST = 'rows'`, stored in `items/` with `list:'rows'`, at most 6 fields, `validRow`).
- **Gap: a matched list is reachable only through a role.** It needs `role: 'rival'` (`matchedListOf`). Also `isMatched()` only looks inside FOUNDER_PACK.
- **Gap: a scored list (a feature's must-haves) exists only on the Founder feature.** Its rows are kept on the card doc as `criteria`, and the rules allow that only for `d.type == 'feature'`.

**1d. Roles (`role`: who, pain, rival, bet, build, group)**
Behaviour is hidden behind meaning here. The main places:
- `factsOf` (src/model/cardFacts.ts) has a `switch (def.role)` that writes each type's facts line:
  - pain: `N solve it · vs N`
  - bet: `solves N · N features`
  - rival: `vs N · N features`
  - who: `N tagged for them`
- `hasRole(c.type, 'who')` drives:
  - the FOR filter (planeFilter.ts)
  - `taggedFor` in `panelOf`
  - `linkKindFor`
  - `isTagged`
- `typeOfRole('build')` drives:
  - table templates (model/table.ts:80, :89)
  - the priorities deck template (model/kanbanCards.ts:204)
  - the agent's checks: about 10 `plays(x,'build'|'rival'|'bet'|'who')` calls in agent/skills/checks.ts
- An own type can only *borrow* a role ("like a problem"), one at a time (`OWN_ROLES`, `kinOf`, `isLike`, `andLike`).
- `build` and `group` cannot be borrowed. So "counts like a feature" is not something an own type can have.

**1e. Panel section names in the type (`PanelItem` strings)**
- The names are `'status' | 'evidence' | 'parts' | 'profile' | 'restsOn' | 'holds' | 'list:x'`.
- CardPanel.tsx:531 already has a small registry:
  - `ITEM_VIEWS = { status, evidence: EvidenceSection, parts: Parts, profile: CompetitorProfile, restsOn: RestsOn, holds: Holds }`
  - `LIST_VIEWS = { features, criteria, rows }`
- **Gap:** `profile` (a competitor's fields) and `restsOn` (a feature's "rests on" plus confidence) are Founder-only. No own-type setting turns them on.

**1f. Hard-coded spots outside the type format**
- **firestore.rules:**
  - `packType()` names the six.
  - `packValues()` has one hand-written values check per Founder type.
  - `validCardsDoc`: `d.type == 'package'` must have `memberIds`; only `'feature'` may have `criteria`; an own type may not have top-level `validation`.
  - `validEdge` lists the six plus `competitorFeature` by name.
  - `validEvidence` allows `nodeType in ['customer','problem','idea'] || ownType(...)`.
  - `deckField` allows only `status|impact|effort|priority` or `ct-x:key`.
  - Own types' new keys (`holds`, `plan`, `tested`, `role`, `list`, `links`, `bundle`) are deliberately not checked, because of the 1000-expression limit. 24 fields already pass "with nothing to spare".
- **Storage shape, read in two ways:**
  - Everything is in `cards` now. But the six are turned back into their old shape when read (model/cardMove.ts, `fromCardsDoc`): fields at the top, `validation` at the top.
  - Own types are read from `values` (cards.ts `ratedOf`, cardFacts.ts `valueOf`, which branches on `def.fixed`).
  - So "the status" sits in two places depending on the type.
- **Other Founder-only behaviour:**
  - `holderType()` (the package) is what `package these` makes.
  - The REGION filter is keyed on a field literally named `regions` (planeFilter.ts:48).
  - The confidence rule `restsOn` follows the feature's expected relation; own planned types use "any tested card linked".
  - `scoreOf` and `suggestedOrder` read `c.impact` and `c.effort`.
- **Agent:**
  - `typeText` (agent/read/ownTypes.ts) prints abilities as hand-written phrases, one per ability.
  - The tools are separate ops: ops/evidence.ts, features.ts (competitor features), listRows.ts, cards.ts (memberIds), cardTypes.ts (`create_card_type` / `update_card_type` with `holds`, `plan`, `tested`, `role`, `list`, `links`).
  - Each new ability today means editing about 10 files by hand. Phase 4's table (holds plus list) lists: ownTypes.ts, clean.ts, ops/cardTypes.ts, ops/validate.ts, firestore.rules, CardTypeWindow, io, importWorkspace.ts, retype.ts, ops/cards.ts, agent/read, findIndex.ts, lessons, flows, situations.

**Honest summary:**
- The *questions* are already asked by ability, which is the hard part and is done.
- The *answers* are not modules. An ability's code is spread over model, views, ops, rules, agent and onboarding, joined only by the same word.
- Three abilities (parts, the scored list, the matched list) and two role behaviours (counted facts lines, "rests on" confidence) cannot be reached by someone making a type. Neither can the region filter.

== 2. The architecture I propose: ability modules ==

**2a. One module per ability, declared once**
- Model side: `src/model/abilities/<id>.ts`, with a registry in `src/model/abilities/index.ts` (`ABILITIES`, `abilityOf(id)`, `abilitiesOf(def)`). Pure, no React.
- View side: `src/views/workspace/abilities/<id>.tsx`. It registers into the CardPanel / CardFace / PlaneCards slots, replacing `ITEM_VIEWS` / `LIST_VIEWS`.

What one `AbilityDef` declares:

| Part | What it means |
|---|---|
| `id`, `words` | Its name in the window, a one-line hint, and the agent's one-line description (`agent(settings)`) |
| `settings` | A small fixed schema of what the maker picks. Only kinds the window already draws: a choice, a number, a type reference, a link kind, a field reference, a list of options. **No expressions.** Example: counts = `{ link kind, direction, other type, "not in stage X" }` |
| `given(settings)` | The fields it adds to the type, stored in the card's `values` (today's PLAN_FIELDS and TEST_FIELD pattern) |
| `stores` | Where its data lives, picked only from shared homes: `values` keys; card keys (`memberIds`, `w`, `h`); `items` with a `list` key; `evidence`; `edges` of a kind (`part-of`). **No new collection per ability**, so there are no new listeners |
| `clean(card, settings)` / `validate` | Used by clean.ts (import and paste) and ops/validate.ts |
| `rules` | Only generic shapes that hold for every type. The rules cannot read the type without one read per card. Gives the rules key it needs, if any |
| `face` | Slots it may fill: a head candidate with a priority, foot entries, a frame (holds), a growing list (onFace) |
| `panel` | Its section ids and their order weight |
| `facts(card, ctx)` | Read-time facts it adds: a line part, a count with the cards behind it, a `clash`, `sure`. **Never stored** |
| `feeds` | Which views take it: deck fields, priorities (plan), matrix unfold (scored list), filter (a choices field), finder (list rows), timeline (a future date) |
| `ops` | The op names it owns in ops/registry.ts, so the agent gets them only when a type here has the ability |
| `lesson` | Its lesson id and scene in onboarding/lessons.ts. The window's "what it can do" page lists every ability from the registry |
| `requires` / `excludes` | For example, "rests on" needs a planned type, "matched list" needs a target type, "holds" and "parts" can live together |

**2b. On the type doc: one map, not five booleans**
- `cardTypes/{id}.abilities: { tested: {}, parts: {}, holds: {}, plan: {}, list: { one, many, fields, groupBy, matches?, scored? }, counts: [...] , … }`
- `ownTypeDef` reads the map, and keeps reading the old `holds`/`plan`/`tested`/`list`/`role` keys during the move.
- `TypeAbilities` becomes `def.abilities: Record<AbilityId, Settings>`. `typeCan(id, 'holds')` keeps its signature, so about 120 call sites stay as they are.
- Rules: `abilities is map && abilities.keys().hasOnly([...ids])` and a size cap. That is one expression. Settings are not checked deeply, as `list` and `links` aren't today. The app's cleaner holds them.

**2c. How two abilities combine** (fixed rules in the registry, not per pair)
- **Panel:** sections in the order of their weights. Today's order is kept: status → evidence → parts → own fields → lists → holds → link sections.
- **Face head:** one head, picked by priority: a stage or status first, then the plan's priority, then a field the maker chose. This is how today's `face.head` is decided (tested over planned).
- **Face foot and facts line:** all entries joined, cut by room. Holders' "what's inside" first, as `factsOf` does now.
- **Given fields:** added together, and all count against the 24-field cap (as `fieldsMax` does today).
- **Trees:** `parts` (a part-of edge) and `holds` (`memberIds`) are both allowed. `packageTree` already brings members' parts along.
- **Confidence:** reads any card linked or held that has `tested`. Today `RATED` already asks for status, not for a name.
- **Conflicts** are declared by `excludes` and shown greyed in the window with the reason, never failing silently.

**2d. Roles stop being behaviour**
A role is split into abilities any type can switch on:

| Role | Becomes |
|---|---|
| who | `audience`: other cards are "for" it, it brings the FOR filter, and it drives `taggedFor` and `linkKindFor` |
| pain / bet | `tested` + `parts` + `counts` (for example "solved by: solves, in") |
| rival | `list` with `matches: <a planned type>` + `counts` ("vs N") |
| build | `plan` + `restsOn` (settings: the link kind and type it rests on) |
| group | `holds` + `plan` |

- `role` then stays only as a preset ("start like a problem"), a word for the agent, and the ontology label.
- Templates that use `typeOfRole('build')` (table.ts, kanbanCards.ts) ask `plannedTypes()` / `withAbility('list.matches')` instead.
- The `switch (def.role)` in `factsOf` becomes "each ability's `facts()`, joined".

**2e. The Founder six become six docs with abilities**
`src/model/packs/founder.ts` is written as `CardTypeDoc`s (as packs/more.ts already does) with an `abilities` map. They are made into types by the same `ownTypeDef`, keeping `fixed: true`, their ids and their tones.

| Type | Abilities |
|---|---|
| customer | audience + tested + parts |
| problem | tested + parts + counts (solves in, competes) |
| idea | tested + parts + counts |
| competitor | list (features, groupBy category, matches: feature, onFace) + counts + a `choices` field "regions", with the REGION filter made a feature of any `choices` field marked "places" |
| feature | plan (+ its status choice) + parts + list (criteria, scored) + restsOn |
| package | holds + plan (impact and effort only) |

Then `packType`, `packValues` and the `'package'` / `'feature'` checks in firestore.rules become the same generic checks every type gets. The six's ids stay valid by name.

**2f. Propagation and derivation (the user's point 2)**
- **One truth already holds.** A status is one field on one card doc. A deck move writes it, and the plane, table, matrix, filter and agent all read the same doc. Nothing is copied.
- The module format makes this a rule:
  - `stores` = what a person (or an accepted proposal) sets.
  - `facts` = what is worked out from the ontology (links, members, evidence) every time it is read.
  - Both show everywhere.
- What we should NOT do is write a derived value into a stored field, for example setting validated because there are 5 pieces of evidence. Two writers on one field breaks undo, and "who changed it".
- Derived values are shown as derived (`confidence high`, `5 interviews`, a `!` when stored and derived disagree, as the clash already works). An ability may *offer* the change: `onChange` declares offers such as "lost → why?" or "read → log as evidence", each one undo step.
- This gives the connected ontology the user wants without anything moving by itself.

== 3. Migration path (each step shippable, gallery and flows unchanged until it says otherwise) ==

1. **Registry over today's code, no data change.**
   - Make abilities/index.ts plus modules for tested, parts, holds, plan and list. Each wraps the code that already exists: cardInside, cardFacts, CardPanelKinds, ops/evidence, listRows, features.
   - `TypeAbilities` is read from it. ITEM_VIEWS and LIST_VIEWS move into views/workspace/abilities/.
   - Check: all 798 gallery states the same (phase 1.8's method).
2. **The `abilities` map on the type doc.**
   - Read both shapes in `ownTypeDef`, write the new one. ops/cardTypes.ts takes `abilities` steps. The rules add one key check. Run test:rules and the rules R2 cost test.
   - No script is needed, because the cleaner reads the old keys.
3. **Close the gaps.** Open to own types: parts, the scored list, the matched list without a role, and a `choices` field with the region filter. Window rows come from the registry.
   - Rules: `criteria` only for a type with a scored list. The rules can't know that, so either allow `criteria` on any card (the app cleans it) or move criteria into `items` (`list: 'criteria'`) so the cell ids (`card~criterion`) stay. I recommend the second.
   - Also remove the hard-coded lists in validEdge and validEvidence (any `ct-` or pack id).
4. **Roles into abilities.** Add counts, audience and restsOn. `factsOf`'s switch becomes `facts()` joined. agent/skills/checks.ts asks abilities. `role` stays as a preset and a word.
5. **The six as docs.**
   - founder.ts is rewritten. cardMove's flattening stays at first, so every `c.validation` / `c.impact` reader is unchanged.
   - Later, one reader for status and plan (`valueOf(card, key)`), and the `def.fixed` branches go.
   - The rules' `packValues` becomes generic. That is a data-safety loss (the six's values today are checked by kind), to be accepted or kept as a narrow extra check.
6. **New abilities as modules.** Candidates the code supports cheaply, all stored in values, items, evidence or edges:
   - stage + time (`stageAt` in values, plus "N days in stage" as a derived fact)
   - date fields that wake (a field kind; the lamp is derived)
   - counted facts with the cards behind them
   - evidence on any type, without the status
   - readings over time (list rows with a date)
   - a checklist
   - "make linked" offers on change
   - person fields: a field kind, not an ability; the privacy question first

   Each one comes with its lesson, a flow, a situation and a gallery state.

**Accelerator test:** after step 4, a bundle is only type docs (packs/more.ts shape) whose abilities map can hold anything the six hold. Letting someone outside write a bundle (kept types, `users/{uid}/cardTypes`, D-522) needs nothing new.

== 4. Costs and risks ==

- **Rules size:**
  - The type doc is already at the 1000-expression limit with 24 fields. The abilities map adds about 2 expressions; settings are not checked.
  - A card's rule cannot learn its type's abilities without `get()` (one read per card write, and the batch read cap of 20 already limits own types to 15 a batch, `OWN_TYPES_PER_BATCH`).
  - So rules check shapes, not "is this type allowed `memberIds`". This is accepted today (`memberIds` on any own card); generalising widens it to every type. **Risk:** a crafted write can put members or criteria on a type that doesn't hold them. The app's cleaner ignores them, so this is low harm, but it should be noted in the D-entry.
- **Reads and loads:**
  - Every proposed ability stores into collections already listened to (cards, items, edges, evidence), so there are no new listeners.
  - The real cost is CPU: `factsOf` already filters `edges` per card (O(cards × edges)). Counted facts across links need an index built once per pass (edges by card), or a big workspace slows down.
  - `measure:loads` before and after, and a check of "a write draws what it changed" (D-287): facts that read neighbours must be memoised on those neighbours, or one link redraws every card.
- **Bundle size:**
  - The workspace part is at 966 KB, already over budget by the user's call.
  - Ability modules in model are small, but their panel views should be later parts (`abilities.parts.ts`, loaded with the panel), not in the workspace's first chunk. The face parts must stay in it.
  - Expect about 5–15 KB more for the registry and steps 3–4.
- **The agent:**
  - `typeText` grows by one line per ability per type, so up to 15 own types × several abilities. Words must be generated from `ability.agent(settings)`, kept to one line, and measured by tokens.
  - The evals must cover the new combinations. They can't be judged without paid runs.
- **The window:**
  - "Every ability for everyone" can become a settings maze, the "relations trap" from card-depth.md.
  - Settings must be fixed menus with presets ("like a problem" fills them). The window's "what it can do" page lists abilities with one-line hints, and the settings open only when ticked.
- **Regression:** step 5 (the six as docs) is the riskiest. In card-types.md, phase 1 took 8 steps for the same kind of change. Do it last, behind the gallery-equality check and check:flows, as phase 1.8 was.
- **Two status homes** (top-level for the six, `values` for own types) stay until step 5's later part. Every new ability touching status must use one reader helper from the start.

Files most touched: src/model/cardTypes.ts, ownTypes.ts, packs/founder.ts, cardFacts.ts, cardInside.ts, cardMove.ts, clean.ts, planeFilter.ts, table.ts, kanbanCards.ts; src/ops/cardTypes.ts, validate.ts, registry.ts; src/views/workspace/panels/CardPanel.tsx and CardPanelKinds.tsx, cards/PlaneCard.tsx, plane/PlaneCards.tsx, cardTypes/CardTypeWindow.tsx; src/agent/read/ownTypes.ts, agent/skills/checks.ts; firestore.rules (validCardType, validCardsDoc, packValues, validEdge, validEvidence, deckField); onboarding/lessons.ts.

