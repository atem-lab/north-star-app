# Cards that hold cards (D-531)

_2026-12-21. Picked from `.demo/holders/` (port 5471): **A, draw a frame**, plus the frame resized from its corners
and edges (the user: "çerçeve çizerek olsun … alanı köşelerden falan büyütülebilirse süper olur")._

A holder is any card type that holds cards: the Founder bundle's package, the Product bundle's release, a type of
one's own with `holds` on (D-239, D-499 phase 4.1). Today they are made two ways (a package by picking cards, the
others born as an empty card filled from the panel), cards go in or out only from the panel, `package these` is the
package's alone, and an empty one folded could not be opened (fixed apart, 0e5fade7).

## What holds after this

1. **One behaviour for every holder type.** Whatever says it here says it for a package, a release, a crew.
2. **Made by drawing a frame.** A holder type in the `+` menu or the plane's right-click turns the pointer into a
   crosshair, as a section is drawn (D-188): drag a box; the cards wholly inside go in; a box over nothing makes an
   empty frame. Snapped to the grid, alt free, Escape or a press with no drag stops. One undo step. The frame is
   named at once, as a section is.
3. **From a selection.** Several cards selected: the right-click's `group as…` lists every holder type shown here (as
   the `+` shows them, in their colour), replacing `package these`.
4. **In and out by dragging.** A card (or a selection) dragged so its middle is over an open frame lights that
   frame's edge cyan; let go, it is in. A member dragged wholly out of its frame is taken out (the frame says `let
   go to take it out` while it would). The move and the change of what it holds are one undo step. A holder can go
   in another (never in itself or in what it holds: the panel's rule).
5. **The frame is its own size.** Drawn or resized, the frame keeps that box (`x`, `y`, `w`, `h` on the holder's
   card); its members always fit: it grows to take a member moved past its edge and can't be made smaller than
   them. Selected, in an editor's hands, it is resized from every corner and edge as a section is (D-376: the
   Marks' handles, snapped, alt free, one undo step). Dragged by its band it moves with everything in it; an empty
   one moves alone. A holder made before this has no size of its own and is drawn round its members as today.
6. **Empty is a frame.** An empty holder is an open frame whose inside says `drop cards here`; its fold button is
   off (`nothing to fold yet`). One folded while empty (before this) is drawn open.
7. **Folding unchanged.** One button in one place: `fold` on the band, `+ N inside` on the folded card's foot (its
   face's own rows give way to the rows inside, 0e5fade7).
8. **The panel's `holds` stays** (adding from a list of the plane's cards, `×` out): the keyboard's way and a
   viewer's way to read it.

## Not now
- Touch: drawing and resizing work with a finger as a section's do; nothing more.
- A frame's size per plane: one size for a card on several planes (its spot's `x`, `y` are per plane, as today).

## Built (2026-12-22)
All six steps, each committed: data (`w`, `h`; rules not deployed yet), drawn (`frameOf`, `holderOpen`), made by
drawing (`packing` = `{ plane, type }`, DrawSection's `holder`, `holderEntries` for the `+` and the right-click,
`group as` on a selection and in its panel, PackPick gone), in and out (`onPlane.regroup`, each frame as it stood
before the drag, the frame it would go into lit by `dropInto`, written in the move's step by `regroupPlans`),
resized (Marks' handles, `resizeHolder`, never smaller than its members' box) and taught (the package lesson v3 with
an `in & out` page, the kind guide's row v2, what's new `2026-12-22-holders`). Flows in tests/flows/card-types.flow.mjs
(`D-531 …`). Left: the agent's `move_into` was not needed (`update_card`'s `memberIds` and `w`/`h` do it).

Then (the user's test, 2026-12-22): a holder's right-click has `edit its type…` (`see its type…` on the package) and
`change type…` as every card has, and so does its panel. A holder becomes only another holder (a package a release),
its members and frame going with it in one undo step; a card that holds nothing can't become one, nor one that holds
cards a type that doesn't (model/retype.ts says why and what to do instead).

## Steps (each committed when its checks pass)
1. **Data.** A holder's `w`, `h` (card docs, the rules, `validate.ts`, the cleaner, export/import, limits
   `HOLDER_MIN`/`HOLDER_MAX` in world.ts); `create_package` becomes any holder type's (`type`, default the
   package), takes `w`, `h`, and may be empty when it has them; `update_card` takes a holder's frame. Rules tested.
2. **Drawn.** `frameOf` (model/cardInside.ts): the drawn box and the members' as one; an empty holder a frame with
   `drop cards here`, its fold off; PlaneCards draws it so, and moves an empty one by its band.
3. **Made by drawing.** `drawing` takes a holder type; DrawSection draws its frame and makes it with the cards
   wholly inside; the `+` and the right-click start it; `group as…` on a selection; PackPick and `packing` go.
4. **In and out.** startMove asks what's under the moved things (`over`), the frame lights; let go, one op moves and
   changes what it holds (`move_into`, in ops/cards.ts), one undo step.
5. **Resized.** The frame's handles when selected, the least its members' box.
6. **Taught and checked.** Lessons (package's page bumped, the made type's holds page), a what's-new line, flows
   (draw, group as, drag in and out, resize, empty), situations (a refused write), the gallery's states, docs
   (PRODUCT.md, card-types.md), memory (D-531).
