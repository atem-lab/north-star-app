// Where Bundles is (D-538 phase 2 step 3), for what reads it without Bundles being open (the address, the ways in):
// apart from BundlesPlace, whose code comes when Bundles is opened (D-458).
import { create } from 'zustand'
import { openPlace, setPage, usePlace } from '../places/placeStore'

// The bundle picked (null: all of them and how they link), the type picked in it, and whether that type is being
// changed (`edit` to `done`, as in Docs; with nothing picked, the map's links). `stays`: what stayed of a bundle just
// taken out, said until the next pick. `naming`: `+ new type` pressed on Made here's page (step 5).
export const useBundlesAt = create<{ bundle: string | null; type: string | null; editing: boolean; stays: { bundle: string; said: string } | null; naming: boolean }>(() => ({
  bundle: null,
  type: null,
  editing: false,
  stays: null,
  naming: false,
}))
export const pickBundle = (bundle: string | null) => useBundlesAt.setState({ bundle, type: null, editing: false, stays: null, naming: false })
// A type opened from elsewhere (a card's `edit its type…`): Bundles as the page with it picked, in whichever bundle holds
// it here (BundlesPlace finds it: `bundle` stays null until then). `more types…`: beside the canvas, all of them.
// `edit`: the row said `edit its type…`, so it opens changing.
export function openType(type: string, edit = false) {
  useBundlesAt.setState({ bundle: null, type, editing: edit, stays: null, naming: false })
  if (usePlace.getState().open !== 'bundles') openPlace('bundles')
  setPage(true)
}
export function openBundles() {
  useBundlesAt.setState({ bundle: null, type: null, editing: false, stays: null, naming: false })
  if (usePlace.getState().open !== 'bundles') openPlace('bundles')
}
export const pickType = (bundle: string, type: string) => useBundlesAt.setState({ bundle, type, editing: false, stays: null, naming: false })
