// The templates a matrix, table or deck starts from here (D-538 phase 2 step 6): the app's own and the setups of the
// bundles installed in this workspace (bundles/setups.ts), the same list the agent's `template` reads.
import { useMemo } from 'react'
import { installedHere, templatesFor, type SetupKind } from '../../../bundles/setups'
import { useWs } from '../canvas/context'

export function useTemplates<K extends SetupKind>(kind: K) {
  const { workspace, bundles } = useWs()
  return useMemo(() => templatesFor(kind, installedHere({ workspace, bundles }), bundles), [kind, workspace, bundles])
}
