# Bundles and use cases (D-530)

_Since D-538 phase 2 step 5 (2026-12-29): the use cases page (`What you do here`), the card types window and Settings'
card types page are gone; a bundle is added and taken out in Bundles' place, and a new workspace's tile picks its
bundles (founder-bundle.md §4, §8). What this page says of `uses` still holds for the six until phase 4: Test an idea
installed is `uses` holding `idea`._

Picked by the user 2026-12-21 from `.demo/bundles/` (port 5471): the `+` menu's types as small card faces under their
bundles' names (A1 with A2's heads), bundles chosen by **use cases**, not from a shop (B2), the use cases on the new
workspace's tile (C2), and the types' signs redrawn in "Çizgi" (D-503, D-528's catalog). Two answers with it: the
Founder bundle's six are **chosen like any other**, no longer in every workspace; and a use case unticked takes away
the types it brought that have no cards, those with cards staying.

What D-499 and D-522 said about packs holds, but for these: "pack" is **bundle** on the screen; the six are no longer
always there; a bundle is not brought from a list of bundles but by a use case.

## 1. Words
- A **bundle** is a set of card types that belong together: Founder (the six), Product, Research, Sales.
- A **use case** is what a workspace is for, said by its people: `Test an idea` (Founder), `Build and ship` (Product),
  `Learn from people` (Research), `Sell` (Sales). Several at once. None ticked is a workspace with no card types until
  someone makes one (`Something else` says so).
- On the screen: `bundle`, `use case` only where it explains (`what you do here` is the page's name). Code says
  `bundle` in new code; `FOUNDER_PACK` and the comments rename when touched.

## 2. Data
- `workspaces/{wid}.uses`: the use cases ticked, a list of ids (`idea`, `build`, `learn`, `sell`), at most 8. The rules
  take it from owners and editors (content), each id from the list.
- A workspace's own type keeps the bundle it came with: `cardTypes/{ct}.bundle` (`product`, `research`, `sales`),
  absent for one made here. The rules take it.
- The six are shown in a workspace (in the `+` menu, the window, the agent's tools, Settings) when `idea` is ticked,
  or, unticked, each one of them that still has cards there (a card is never left with no type). Nothing about them is
  stored: they stay code (D-499), and their cards keep working, rules unchanged.
- A package, the six's holder, follows the six: it is drawn from the `+` and offered by `group as` only while shown;
  an own type with `holds` beside it (D-531, holders.md).
- A workspace with no `uses` (every one made before D-530) tests an idea: `usesOf` reads it as `['idea']`, so nothing
  moves and no script runs. A workspace made with none ticked keeps `uses: []`.
- Where it is read: `data/workspaceData.ts` tells the registry which of the six are shown (`showOwnTypes`' `six`);
  `shownSix()` and `shownHolder()` in model/cardTypes.ts are what the `+`, the right-click's `group as`,
  Settings, the window's door, a card's `change its type`, the agent's prompt and map read; `create_card` and
  `create_package` refuse one of the six not shown. `findType` still reads every card's type.

Each bundle's types say where their cards are and what they count (D-536 step 5, `src/model/packs/more.ts`): a bug's, a
release's and a question's state, a deal's stage; a request's customers asking, a release's open bugs, a question's
findings, a finding's sources, an account's open deals and their worth, an objection's deals and what is at stake.

## 3. Ticking and unticking (one undo step each)
- Ticked: the bundle's types come in as the workspace's own (ops/bringTypes.ts, names met as today: a type of that
  name already here is that type); Founder's need nothing brought.
- Unticked: that bundle's own types (by `bundle`) with no cards are deleted, with the links to them (D-517); those with
  cards stay and are said: `Bug stays: 4 cards`. The six with cards stay shown. Nothing is asked first: it is one step,
  undone by ⌘Z, and what stays is said in the page.
- A type made here is never taken by a use case. One brought from my types or another workspace keeps the bundle it
  came with (its `bundle` travels with it), so it is that bundle's.

## 4. Where
- **The card types window**, a page `What you do here` first under the side head: the use cases as boxes ticked in
  place (their bundle's signs on them), and at the right what this workspace has, by bundle, as it changes. It replaces
  the `a pack` source of `bring types in`; `my types` and `a workspace` stay.
- **Settings → workspace → card types**: a row `what you do here` with the ticked ones' names and `change`, opening
  the window on that page.
- **The `+` menu**: its foot `card types…` opens the window on that page when the workspace has no own type yet.
- **A new workspace's tile** (workspaces page): under its name `What will you do here?`, the use cases as chips
  (`Test an idea` ticked to start), the types they bring as small marks under them, `N card types to start. You can
  add more, or make your own, any time.` A first visit's big tile the same.

## 5. The `+` menu
- On a plane, the card types under their bundles' names (`Founder 6`, `Product 4`, `Made here 1`), a small rule after
  each. Founder first, then the bundles in the use cases' order, then made here (brought from my types or a workspace
  counts as made here).
- Each type a small card face, everything on one left edge: its colour a strip inside the left edge (as a card's,
  D-380), the sign at the top, the name at the bottom. No box round the sign. The bundle isn't written in the square:
  the head says it.
- The kind guide beside the menu reads the same heads.

## 6. The signs
- The 22 signs redrawn in Çizgi (20 grid, 1.6, square ends, miter joins), drawn at `.demo/bundles/` §D, into the icon
  catalog: `src/ui/icons/types.tsx`, a record by `TypeIconName`, its own file (the card types window is a part). A
  sign that is a catalog icon by meaning (talk, flag, pin, star) is that icon. `TypeIcon.tsx` goes.

## 7. Steps
Each its own commit, checked (tsc, unit, gallery, flows, situations, check:kit, check:bundle) before the next.

| Step | What |
|---|---|
| 1 | **Done 2026-12-21.** The signs into the catalog, in Çizgi: src/ui/icons/types.tsx. |
| 2 | **Done 2026-12-21.** The `+` menu's (and the right-click's `add here`) faces and bundle heads (the kit's `face` and `group` on a square); `TypeMark` a face too; `bundle` on an own type (rules, test:rules 1093/0), a bundle's types carry it. |
| 3 | **Done 2026-12-21.** `uses` on the workspace (rules, test:rules 1092/0), the six shown by it (`shownSix`, `shownHolder`: the `+`, the right-click, the window's door, Settings, a card's retype, the agent's prompt, map and ops). |
| 4 | **Done 2026-12-21.** The window's `What you do here` page (UsesPage, UsesLive), ticking and unticking (`set_use_cases`, src/ops/uses.ts, one undo step; the workspace doc's `uses` tracked in history and taken by validate), Settings' row and lists by bundle, the `+` door; `bring types in` keeps only mine and another workspace. |
| 5 | **Done 2026-12-21.** The new workspace's tile (C2), the first visit's too: StartWith in the `packs` part (soft while it comes; failed, the workspace is still made, testing an idea), `createWorkspace(…, uses)`, `startWith` the bundles in one batch. |
| 6 | **Done 2026-12-21.** Words (bundle), the card-types lesson v8 (`What you do here` in place of `Bring some in`), what's new `2026-12-21-uses`, the bring-in flow, eight situations (check:situations 156/0, check:flows 90/0), docs. Left: the welcome when no card type is there (not needed while a new workspace starts testing an idea). |
| 7 | **Done 2026-12-21.** The rules deployed (validUses, `bundle` on a type; test:rules 1093/0) and pushed, the budgets raised (the user's call): right after 681, a workspace 966, bringing in 8, packs 4 KB. Before: Then the budgets: a workspace ~965 of 959 KB, right after ~680 of 678, `card types: bringing in` 7.3 of 6, `packs` 3.9 of 3 (most from chunks split for code now shared), the user's call. |
