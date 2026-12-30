// The skills of the bundles this workspace has (D-538 phase 3, skills/bundled.ts), for the `/` menu and the opening:
// none until their part comes (the app's are drawn at once), the same array while the same bundles are here. Outside a
// workspace (a gallery's page) none.
import { useCallback, useContext, useMemo, useSyncExternalStore } from 'react'
import { usePart } from '../../ui/foundation/usePart'
import { WorkspaceContext } from '../../views/workspace/canvas/context'
import { installedOf } from '../../model/installed'
import { usesOf } from '../../model/uses'
import { bundleSkills } from '../agent.parts'
import { skillsHere, type Skill } from '../skills'

const NONE: readonly Skill[] = []

export function useBundleSkills(): readonly Skill[] {
  const store = useContext(WorkspaceContext)
  const book = usePart(bundleSkills).here
  const subscribe = useCallback((tell: () => void) => store?.subscribe(tell) ?? (() => {}), [store])
  const key = useSyncExternalStore(subscribe, () => (store ? [...installedOf(store.get(), usesOf(store.get().workspace))].join(' ') : ''))
  return useMemo(() => (book ? skillsHere(book.SKILLED, key.split(' ').filter(Boolean)).here : NONE), [book, key])
}
