// Where Bundles is (D-538 phase 2 step 3), for what reads it without Bundles being open (the address, the ways in):
// apart from BundlesPlace, whose code comes when Bundles is opened (D-458).
import { create } from 'zustand'

// The bundle picked (null: all of them and how they link), the type picked in it, and whether that type is being
// changed (`edit` to `done`, as in Docs). `stays`: what stayed of a bundle just taken out, said until the next pick.
export const useBundlesAt = create<{ bundle: string | null; type: string | null; editing: boolean; stays: { bundle: string; said: string } | null }>(() => ({
  bundle: null,
  type: null,
  editing: false,
  stays: null,
}))
export const pickBundle = (bundle: string | null) => useBundlesAt.setState({ bundle, type: null, editing: false, stays: null })
export const pickType = (bundle: string, type: string) => useBundlesAt.setState({ bundle, type, editing: false, stays: null })
