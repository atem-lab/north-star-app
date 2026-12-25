# Bundles as data, Founder one of them (a plan, 2026-12-25)

_The user, 2026-12-23: why is Founder fixed? 2026-12-25: no feature may belong to Founder alone. Any bundle may use
any of them, and a bundle brings more than card types: what its words mean, ready-made setups, and one day the
agent's skills. People will make their own bundles and, later, share them in a marketplace. Agreed 2026-12-25 (D-538): the
user took §8's recommendations. (This replaces the first version of this file, which kept Founder's own parts
as code.)_

## 1. The idea

A **bundle** is a set of things that belong together, written as data and installed into a workspace:

- **Card types**, each with its fields and its abilities (what a card of it can do).
- **Setups:** ready-made matrices, tables, decks and filters ("features × competitors", "priorities").
- **Words:** what the bundle is for, and what its terms mean (the meanings a lesson's cyan words show).
- **Skills:** guides the agent follows for a job ("compare competitors", "a SWOT"), in phase 3.
- Later: its lessons, and a canvas to start from.

The app's code knows only **abilities**: what a type can do. It never knows a bundle or a type by name. Founder
becomes the bundle `Test an idea` brings, written in the same format as Product, Research and Sales. Anyone can then
make a bundle that does everything Founder does, and more.

## 2. What is hard-coded today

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

**Setups and words that name the six.**
- The matrix templates (src/model/matrix.ts), table templates (table.ts) and deck templates (kanbanCards.ts) each
  name `feature`, `competitor`, `customer`…
- The agent's 22 skills (src/agent/skills/index.ts) assume the six, and so do its prompt and its checks.
- The onboarding's glossary and the lessons' demo.

**Bundles themselves.**
- They live in code: src/model/packs/more.ts and founder.ts.
- What a workspace installed isn't recorded; only each type's `bundle` is.

## 3. The bundle format

One plain object, the same in the code, in a workspace, in a person's library and, later, in a marketplace:

```
bundle
  id, name, line (what it's for), version, made by
  uses        the use case it belongs to (test an idea, build and ship…), if any
  needs       other bundles it builds on (Sales on Founder's customer, say)
  types       card types by a key of their own: fields, abilities, stage, counts, links to other keys
  setups      matrices, tables, decks, filters, written with the types' keys
  words       terms and what they mean
  skills      (phase 3) a guide: what it's for, steps, the tools it may use
```

Inside a bundle everything refers to its types by their keys, never by a workspace's ids. Installing gives each key
its id there, as bringing types does today (`now` in ops/bringTypes.ts). A key already there by name stays that type.
So one file works in any workspace.

**Where each lives:**

| What | Where |
|---|---|
| Built-in bundles | data files in the repo (`src/bundles/`), the code reading them like any other |
| What a workspace installed | `bundles/{id}` there (which bundle, its version, the ids its keys got); its types in `cardTypes/`, its setups in `setups/` |
| A person's own bundles | `users/{uid}/bundles` (`my types` grows into this) |
| Later | a marketplace collection, with its own review and rules |

## 4. Skills from others are instructions: their limits

A skill is text the agent follows, so one from someone else could try to make it do harm. From the start:

- A skill runs only in the workspace it's installed in. It only proposes, never writes unasked (D-312's previews).
- It names the tools it may use, and it can't use others.
- It never sees keys, other workspaces or the person's account.
- Its words are read as a guide for the job, never as rules above the app's own. The agent's prompt says so, as it
  does for web pages (D-360).
- It is shown to the person before it is installed.
- A marketplace (later) adds review and a maker's name you can trust.

## 5. The plan, in phases

Each step is committed alone and checked before the next. Deploys and pushes are asked first.

**Phase 1: abilities for every type** (nothing about Founder changes yet; each step is useful to every type):
1. The `choices` and `link` field kinds, and a plane's filter by any choice or choices field (REGION becomes one of
   these).
2. Field groups in a type's panel.
3. **Judged on:** any type lists criteria, a matrix unfolds them as rows, cells read from them (what the feature does
   today).
4. **Compared with:** any type's list matched to cards of a type it names, with `≈ ours` on both sides (what a
   competitor's features do today).
5. One rule for confidence and progress for every type. The six's own code paths read through the abilities, so they
   look and work the same.

Each step: its unit tests, a flow, the window's switch, the agent's words and a lesson line (D-536's parity test grows
to hold it).

**Phase 2: the bundle format, setups and words:**
1. The format and its check (a cleaner, as card types have). The four built-in bundles written in it as data files.
   Founder's types are written but not yet used from the file.
2. Installing and taking out as one op (`install_bundle`, `remove_bundle`) in place of bringing types and ticking use
   cases. Each is one undo step. The workspace records it in `bundles/{id}`.
3. **Setups:**
   - The matrix, table and deck menus offer the setups of what's installed, in place of today's templates.
   - "features × competitors" moves into Founder; "priorities" into a bundle; the blank ones stay the app's.
4. **Words:** the bundle's terms in the lessons' and the agent's glossary.
5. Export and import carry what's installed. A person's library of bundles (`my types` grown).

**Phase 3: skills in bundles:**
1. The skill format and its limits (§4). The agent reads the skills of what's installed.
2. The 22 skills split: the app's own (ask, gaps, organize…) and the ones that belong to a bundle (compare, test,
   prioritize, swot, pitch…), which move into it.
3. Evals for the moved skills, the same results as before.

**Phase 4: Founder as data:**
1. The six are installed into a workspace like any bundle's types. Their ids stay `customer`, `problem`…, so no card,
   link, evidence or matrix changes (§7).
2. The rules: the six's own lines go. One check, `a type is known` (an own type, or one of these six ids from before),
   is all that's left.
3. The live move, late and reversible:
   - A script installs Founder into every workspace that tests an idea or has cards of the six, and moves `validation`
     and `criteria` into `values`.
   - Order: a dry run that counts first, then the emulators, then live. Until the next step, the app still reads the
     six from the code if a workspace has no documents.
4. The code's Founder paths are deleted; `fixed` is gone.

**Phase 5, later, its own plan:** a bundle made in the app (from a workspace's types and setups), shared, a
marketplace.

## 6. What the user sees on the way

- After phase 1: any type can be judged on criteria, compared with another, have regions-like fields, groups in its
  panel.
- After phase 2: Settings → card types becomes **bundles**, each showing what it brings (types, setups, words). The
  matrix menu offers the setups of what's installed.
- After phase 3: a bundle's skills show in the `/` menu under its name.
- After phase 4: Founder's types can be edited like any other. Unticking `Test an idea` takes Founder out like any
  bundle.

## 7. Why the six keep their ids

Cards, links, places, tasks, evidence, matrix axes, deck sources and other bundles' links all say `customer`. A new
id (`ct-customer`) would rewrite all of them in the live data, with nothing gained for the user. Kept, the id is
only a name inside. The type itself is then as editable as any.

## 8. Questions for the user

1. **Skills:** in this plan as phase 3 (recommended: the format has room for them from phase 2, built after setups
   and words), or a plan of their own later?
2. **The order:** phases 1 to 4 before the two windows' UI pass (recommended: the pass then draws bundles, types and
   abilities once, as they will stay), or the UI pass first?
3. **Settings' name:** `card types` becomes `bundles` once bundles bring more than types (recommended), or both
   pages?
4. **A preview first?** The bundle format on screen (what a bundle shows before it's installed, and Settings'
   bundles page) as options on a local port before phase 2, as with card depth.
