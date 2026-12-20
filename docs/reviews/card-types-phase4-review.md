# Review: card types phase 4 (D-499, steps 4.1–4.4)

2026-12-18. Commits read: 9f5f2280, a0dfa955, 1d1c9833, 0cfb80d5, and the fixes 939a148a and fb6ab0e5. The media
commits were left out. Nothing was fixed.

**Ran** = I made it happen with a small test outside the repo. **Read** = found by reading the code, not run.

## Summary

- 8 bugs, 3 test gaps, 7 nits.
- Fix first: P4-01 (merging loses rows), P4-02 (renamed choices leave dead values) and P4-03 (the panel then hides
  those rows). These lose or hide what people typed.
- Every check passes. They miss these bugs because no test covers them.

## Bugs

### P4-01 · bug · Merging two cards loses the merged card's rows · Ran
`src/ops/merge.ts:139` (and `FILL`, line 43)

- **Wrong:** `mergeCards` moves evidence, tasks and competitor features to the kept card, but not list rows. It also
  doesn't copy `values`, so a made type's fields are lost (this part is older than phase 4).
- **How:** Supplier One has row R1. Supplier Two has R2, R3 and Size = b. Merge Two into One. One still has only R1 and no
  Size. R2 and R3 stay in `items`, pointing at a deleted card, where nobody can see or delete them.
- **Fix:** move `ws.listRows` to the kept card as competitor features are. Refuse, with a reason, if that passes 200 rows.
  Fill empty `values` by key. Say the rows in the merge's preview line (`changeset.ts:462`).

### P4-02 · bug · Two renames of a choice in one step, or a rename and a drop, leave a dead value · Ran
`src/ops/cardTypes.ts:291-310`, used at `:376` (rows) and `:407` (cards). From fb6ab0e5.

- **Wrong:** each rename is kept as "old word → new word" and followed once only. A drop looks for the new word, but the
  cards still hold the old one.
- **How:** options a, b, c and a card with `a`.
  - Rename a→x, then x→y: options are y, b, c, but the card holds `x`.
  - Rename a→x and drop x: options are b, c, but the card holds `x`.
  - Rows do the same on a double rename. The agent can send this; the window can't.
- **Fix:** keep a map from each value as stored to its final word, or to "gone", and write from that.

### P4-03 · bug · The panel hides rows whose group value is no longer a choice · Read
`src/views/workspace/panels/CardPanel.tsx:515`

- **Wrong:** groups are made only for "no value" and the current choices. Any other row is counted but not drawn. The
  card's face does draw it, so the two disagree.
- **How:** the list is grouped by Kind. One person removes `bread` while another saves a row as `bread`. The heading says
  3 and two rows show. The third can't be opened or deleted. P4-02 leads here too.
- **Fix:** group with `byCategory`, as the face does, or put unknown values under "no value".

### P4-04 · bug · The agent's preview says "nothing to change" for rows · Ran
`src/ops/diff.ts:46`, `src/agent/changeset.ts:265, 343, 521`, `src/agent/preview.ts:141, 323`

- **Wrong:** these lists know competitor features but not `items`, so a row's change is never found.
- **How:** adding a row reads `add product New (nothing to change)`. An edit reads `edit product Z (nothing to change)`
  and a delete `remove a row (nothing to change)`. All are under "the workspace", with no mark on the card. The person is
  asked to accept a change the preview says is empty.
- **Fix:** add `['items', ws.listRows ?? []]` to `diff`, and an `items` case beside each `competitorFeatures` one: the
  row's name, its card, its plane, and a mark on the card.

### P4-05 · bug · The agent can take away rows' values or a card's members without saying it deletes · Ran
`src/agent/changeset.ts:128` (`clearsValues`)

- **Wrong:** the check for "this takes values away, so it needs a why" looks only at cards' `values`. It misses rows'
  values and `memberIds`.
- **How:** dropping the list field Price, which two rows hold, is shown as a plain change and needs no why. Setting
  `holds: false` on a type whose card holds something does the same. Switching the whole list off is handled well.
- **Fix:** also compare `listRows` values and cards' `memberIds` before and after.

### P4-06 · bug · Import writes rows and members for cards that didn't come over · Ran
`src/data/importWorkspace.ts:167-175` (rows), `:161` (members)

- **Wrong:** a card gets its new id before the import knows whether it can be written. Rows and members check only that
  id. The comments say such rows and members are left out. Links to a card are checked the same way; that is older.
- **How:** a file has a Supplier whose plane is missing, with one row. The card is skipped, but its row is written to an id
  that doesn't exist. A holder that listed the card keeps that dead id too.
- **Also:** 205 rows for one card were all written, though a card holds at most 200.
- **Fix:** ask `homes.has(card.id)`, as places do. Members need it after every card is cleaned. Stop at
  `OWN_LIST_ROWS_MAX` and count the rest as skipped.

### P4-07 · bug · A card whose type is gone loses its rows' values when given a type · Ran
`src/model/retype.ts:117`

- **Wrong:** with the type gone there is no list to read, so only each row's name goes into the notes. The rows are then
  deleted. The card's own values are kept by key just above, so this was only missed for rows.
- **How:** a card of an unknown type has the row R1 with price 2 and cat a. Make it an idea. The notes say `- R1`. The
  price and cat are gone, with no word about it.
- **Fix:** when there is no list, write each row's other values by key, as is done for the card.

### P4-08 · bug · Refused writes in two panel sections are not caught · Read
`src/views/workspace/panels/CardPanel.tsx:415` (holds), `:471` (a made type's fields)

- **Wrong:** 0cfb80d5 caught refused row writes, but these two still use a bare `void`. `updateCard` and
  `updateCardValues` reject when the server refuses, which leaves an unhandled rejection.
- **How:** the server refuses a member picked in `holds`. The foot says so, but the page also gets an unhandled error,
  the fault that broke the situations before.
- **Fix:** settle it in `data/cards.ts`, as `data/cardTypes.ts` does with `settled`. That also covers the older
  `void updateCard` calls (tags, notes, status).

## Test gaps

### P4-09 · test gap · No test for rows in a merge, the preview or a lost import card
`tests/unit/ownLists.test.ts`, `tests/unit/agentOwnTypes.test.ts`, `tests/unit/importReads.test.ts`

- P4-01, 02, 04, 05, 06 and 07 each need a failing test first.
- The import test has a row whose card is not in the file, but not one whose card is in the file and then skipped. That is
  the case that fails.
- I found no unit test for the limit of 200 rows.

### P4-10 · test gap · "A list's row's change refused" doesn't check its own result
`src/views/workspace/cardTypes/cardTypes.situation.ts:298-312`

- It says the row is Croissant again, but stops once the foot shows the refusal. It would pass if Brioche stayed.
- **Fix:** add the check for Croissant, as the delete situation does.

### P4-11 · test gap · Nothing covers refused member or field writes, or taking a list away
- A situation for P4-08: a refused pick in `holds`, and a refused field value.
- A flow that switches a list off when it has rows: it asks first, the rows go, and one ⌘Z brings back all of them.

## Nits

- **P4-12 · The holds section shows a made type's id** (Read). `CardPanel.tsx:425` prints `c.type`, so a member reads
  `ct-partner`. 939a148a fixed this in other places. Use `typeWord(c.type)`.
- **P4-13 · The agent isn't told a new row's short id** (Read). `src/agent/change.ts:333` lists the kinds for `New: …` and
  leaves out `row`. It has to read the card again to change the row. Add `'row'`.
- **P4-14 · The undo label counts rows as cards** (Ran). `src/ops/cardTypes.ts:222-226`: two cards with three rows read
  `rows changed on 3 cards`. Count the different `cardId`s.
- **P4-15 · A made type's card can hold itself, or its own holder** (Ran). `src/ops/cardTypes.ts:472` (`membersOf`) accepts
  both from the agent. Only the panel's picker stops it. The tree code guards against loops, so it doesn't hang. Refuse it
  in the op.
- **P4-16 · `validate` is looser than it says** (Read). `src/ops/validate.ts:297-304`: the comment says the row's card is of
  a type with a list, but only the card is checked. A name over 200 characters passes here and is refused by the rules. The
  ops themselves are strict, so people don't meet this today.
- **P4-17 · Words still say "package" for made types** (Read). `CardPanel.tsx:426` (`Take it out of the package`),
  `CardPanelKinds.tsx:545` (`in package`), `src/ops/cards.ts:193` (`fold a package`), and `src/ops/registry.ts:88`
  (`package only`), which tells the agent the opposite of line 270.
- **P4-18 · Small leftovers** (Read).
  - `60` typed at `CardPanel.tsx:417`: use `PACKAGE_MEMBERS_MAX`.
  - `'rows'` and `'name'` typed at `src/model/clean.ts:217, 220`: use `OWN_LIST` and `ROW_NAME`.
  - `+ product` is still offered at 200 rows; the refusal comes only after typing.
  - Pasting a card deleted since it was copied brings it back without its rows (`src/ops/cards.ts:437`).
  - Old comments: `firestore.rules:468` ("only a competitor's features"), and `src/model/fromDocs.ts:179`, where
    `listRowsFrom` sits between `featureRowsFrom` and its comment.
  - `docs/specs/card-types.md:423-424` says the rules are not deployed; `state.md` says they were, on 2026-12-18.

## Checked and fine

**Checks run, all passing**

| Check | Result |
|---|---|
| Typecheck | passes |
| Unit tests | 1660 pass |
| `test:rules` | 987 pass, 0 fail |
| `check:flows -- card-types` | 5 pass |
| `check:situations -- "card types"` | 17 pass |
| `check:kit`, `check:gallery`, `check:tokens`, `check:lessons`, `check:memory` | pass |
| `check:repeats -- --names` | passes (the fast part only) |

Not run: the production build, `check:bundle`, the full `check:repeats`, `check:gallery:live`, `check:scenes`,
`measure:loads`. I didn't look at the screens by eye in either theme or on touch.

**Read and fine**

- **Deleting:** rows go with their card, and with their plane. Switching a list off deletes its rows in the same step.
- **A list's fields:** a dropped field leaves every row. `groupBy` goes when its field goes or stops being a choice. A
  field called "Name" gets its own key and can't overwrite the row's name.
- **Limits:** 60 members and 6 fields a row are the same in the rules, `clean.ts` and `limits.ts`. The 200 rows are held by
  the op only; the rules can't count them.
- **Copies:** duplicate and paste bring rows and values. Export keeps rows. Import gives members new ids and cleans rows.
- **The agent:** rows have their own short ids, an id of another kind is refused, and names are cut. A row named to look
  like a closing tag is made safe before the model reads it.
- **The panel:** moving to another card starts it fresh, so a half-typed row name doesn't follow. A viewer gets no add,
  edit or remove.
- **The window:** it asks before taking away values, rows or members, and says how many.
- **Repo rules:** no made type is asked for by name. The lesson is v2 with its scene and a what's-new entry. The gallery
  shows a holder and a list, open and closed.
