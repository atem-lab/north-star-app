# Founder like the other bundles (a plan, 2026-12-25)

_Asked by the user 2026-12-23 ("neden founder zoraki olcak … ortak olması gerekmez mi?"); written 2026-12-25 from a
survey of the code at 6a075b8c. Not agreed yet: the questions in §6 are the user's. Q-046._

## 1. What is wrong today

A workspace has two kinds of card type, and they behave differently:

- **Product, Research and Sales** (src/model/packs/more.ts) are brought into a workspace as its own types
  (`cardTypes/{ct-…}`). There they can be renamed and recoloured, get fields, a stage and counts, and `edit its type…`
  opens them on any card.
- **Founder's six** (customer, problem, competitor, idea, feature, package; src/model/packs/founder.ts) live only in
  the code, `fixed: true`. `Test an idea` only shows or hides them (`sixShown`). On their cards the menu says
  `see its type…`, and the window reads them but changes nothing.

The user's ask is one behaviour: Founder is a bundle like the others. Ticking `Test an idea` brings its six as the
workspace's own types, so everything that works for a made type works for them.

## 2. What the user will see when it is done

- On a customer card, the right-click says `edit its type…`, and the window opens it as it does a Deal.
- `Customer` can be renamed (`Segment`), its colour and icon changed, fields added (`Budget`, money), a stage picked,
  counts added (`3 problems`). Every card, menu, table and the agent then say the new name.
- What only the six can do stays, shown in the window as **built in**, readable but not removable:
  - evidence and the status;
  - a competitor's features with `≈ our`;
  - a feature's criteria (`judged on`) for matrices;
  - regions and the REGION filter;
  - a customer's profile;
  - the matrix templates (features × competitors…).
- Unticking `Test an idea` takes away the six that have no cards, as the other bundles do. The ones with cards stay
  and are named.
- Settings → card types lists Founder's six like the other bundles' types, each with `edit`.
- Nothing about existing cards changes: same cards, links, evidence, matrices, decks.

## 3. Ways to do it

**A. The six keep their ids (`customer`, …) and become type documents `cardTypes/{customer}` (recommended).**
- A type's definition is the code's built-in part with the workspace's document on top: name, plural, meaning,
  colour, icon, added fields, stage, counts and extra links.
- Cards, links, places, tasks, evidence, matrix axes, deck sources and the agent's chats already say `customer`, so
  none of them is touched.
- The only live write is six small type documents per workspace.
- The rules keep one short list of the six ids as types that exist without a document from before. It decides
  nothing else.
- Cost: medium, about 40 places that ask `fixed` today. Risk: low.

**B. New ids (`ct-customer`, …) and every stored type id rewritten.**
- Rewritten: links, places, tasks, evidence, matrix axes, table, deck and lens rules, other bundles' links and counts,
  about 70 fixtures, evals and lessons.
- `validation` and `criteria` moved into `values`.
- Only B removes the six ids from the rules completely. But it means hundreds of lines and a live move that can't
  be cleanly undone. Risk: high.

**C. The six stay code, and a workspace keeps a "patch" document (name, fields).** Cheapest, but it keeps two paths
(bringing, unticking, export), so it isn't one behaviour. Not recommended.

## 4. The plan (A), step by step

Each step is committed alone and checked before the next. Deploys and pushes are asked first, as always.

1. **Split `fixed` in two.** `fromCode` (a type the code knows) and `builtIn` (it has the built-in parts and the old
   shape in memory). Nothing changes for the user yet.
   - Check: unit tests, every flow, check:kit.
2. **Two more field kinds for any type: `choices` (several values) and `link` (an address).** A competitor's regions
   and site need them, and every made type gets them too.
   - In the window, the cleaner, safe turns, the agent's arguments, and a lesson line.
   - Check: unit tests, a flow that adds a choices field.
3. **The six read through their document.** `founderDef(doc)`: the pack's definition with the document's changes on
   top. With no document, exactly as today.
   - Every place that says a type's name reads the merged one: cards, menus, Settings, tables, decks, filters and the
     agent's map and prompt.
   - Check: a unit test that a rename shows everywhere and no document is today's look; check:situations; the
     agent's prompt test.
4. **Rules (a deploy).**
   - A type document may have one of the six ids, with a limited set of keys.
   - The six's cards may hold added fields in `values`. The built-in ones are still checked by their values.
   - One `knownType()` in place of the lists of six ids.
   - Check: test:rules with new cases: an editor makes and changes `cardTypes/customer`, a viewer can't, a feature
     with an added value, a hand-made bad document refused.
5. **Ticking and editing.**
   - `Test an idea` writes the six documents and unticking takes away those with no cards, in the same one undo step
     as today. A new workspace gets them from its tile.
   - The window, the type map and the right-click offer `edit` for the six, with the built-in parts locked and marked.
   - Export puts the six's documents in the file, and import takes them.
   - Check: flows (tick, untick, rename, add a field, a card's type changed both ways, a viewer), an export/import
     test, the card types lesson (a version up) and a what's-new line.
6. **One rule for confidence, progress and matrix checks.** Today these branch on `fixed`; they become by ability, so
   a package shows its progress like any holder.
   - Check: the same results on the old fixtures (cardFacts tests).
7. **The live move (the risky step, late, can be undone).**
   - A script writes the six documents into every workspace that tests an idea or has cards of the six.
   - Order: a dry run that counts first, then the emulators, then live.
   - To undo it, delete the documents: until the next step the app still reads the six from the code without them.
   - Then the fallback goes: no document means the type isn't here, as for the other bundles. `sixShown` goes too.
   - Check: the script's counts; old workspaces opened on a copy.
8. **Tidy up.** The code-only paths are deleted, and docs/specs/card-types.md, bundles.md, PRODUCT.md and the memory
   bank are brought up to date.

Deploys: rules at step 4 (and 7 if the fallback's rule changes). The app with each pushed step. Functions: none.

## 5. What stays special, and why

These are parts of the six that no ability expresses yet. Each could become an ability later, its own plan:

| What | Why it stays | Later as |
|---|---|---|
| Evidence and the status kept on the card's top level | the rules check it there; moving it into `values` is a data move | step 7b, if wanted |
| A competitor's features matched to ours (`≈ our`) | only the six's feature is "ours" | an ability "is compared with" |
| A feature's criteria for a matrix | own types have no criteria | an ability "judged on" |
| The matrix templates | they name the six | templates by role |
| A customer's profile | a panel part of its own | a field group |

## 6. Questions for the user

1. **The way:** A (ids stay, the six become documents) as recommended, or B (new ids, everything rewritten, the rules
   clean)?
2. **What of the six may change?**
   - Recommended: name, plural, meaning, colour (its own or one of the six own colours), icon, added fields, a stage,
     counts and extra links.
   - The built-in parts stay and can't be removed.
   - Or should a built-in part be removable too (a workspace with no evidence, say)?
3. **Old workspaces:** write the six documents into every workspace that has `Test an idea` ticked or cards of the six
   (recommended), or only when someone opens it?
4. **The order:** this before the two windows' UI pass (recommended, since the pass then draws one kind of type), or
   after?
