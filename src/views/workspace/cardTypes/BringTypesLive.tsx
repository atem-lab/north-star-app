// The page that brings card types in, on what's really there (D-522): the person's library live while it's open, the
// workspaces they're in, another's types read once picked. It comes with the card types window (cardTypes.parts.ts).
import { useAuthStore } from '../../../data/auth'
import { bringTypesIn, forgetType, typesOf, useMyTypes } from '../../../data/myTypes'
import { useMyWorkspaces } from '../../../data/workspaces'
import type { CardTypeDef } from '../../../model/cardTypes'
import { useHistory } from '../../../data/history'
import { BringTypes } from './BringTypes'

export function BringTypesLive({ wid, here, onBrought }: { wid: string; here: readonly CardTypeDef[]; onBrought: (first: string) => void }) {
  const uid = useAuthStore((s) => s.user?.id)
  const mine = useMyTypes(uid)
  const all = useMyWorkspaces(uid ?? '')
  if (!uid) return null
  return (
    <BringTypes
      here={here}
      mine={mine.error ?? (mine.isLoading ? null : [...mine.data].sort((a, b) => (a.createdAt ?? 0) - (b.createdAt ?? 0)))}
      workspaces={all.error ?? (all.isLoading ? null : all.data.filter((w) => w.id !== wid).map((w) => ({ id: w.id, name: w.name })))}
      look={typesOf}
      bring={(types, there) => bringTypesIn(wid, types, there).then((first) => first && onBrought(first))}
      forget={(id) => void forgetType(uid, id).catch(() => useHistory.getState().say('It couldn’t be taken out of your types.'))}
    />
  )
}
