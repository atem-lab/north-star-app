// What a workspace is for, on what's really there (D-530): its use cases from its doc, the types it shows and how many
// cards each has, ticked through `changeUses` (one undo step). It comes with the card types window's bringing in
// (cardTypes.parts.ts).
import { useState } from 'react'
import { useWs } from '../canvas/context'
import { changeUses } from '../../../data/uses'
import { shownSix } from '../../../model/cardTypes'
import { ownTypeDef } from '../../../model/ownTypes'
import { usesOf } from '../../../model/uses'
import type { Stays } from '../../../ops/bundles'
import { UsesPage } from './UsesPage'

export function UsesLive({ editor }: { editor: boolean }) {
  const { wid, workspace, cardTypes, cards } = useWs()
  const [stays, setStays] = useState<Stays>()
  const uses = usesOf(workspace)
  const count = new Map<string, number>()
  for (const c of cards) count.set(c.type, (count.get(c.type) ?? 0) + 1)
  return (
    <UsesPage
      uses={uses}
      types={[...shownSix(), ...(cardTypes ?? []).map(ownTypeDef)]}
      cards={count}
      stays={stays}
      change={editor ? (to) => void changeUses(wid, uses, to).then((s) => s && setStays(s)) : undefined}
    />
  )
}
