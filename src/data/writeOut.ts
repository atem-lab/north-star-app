// A recording written out, as the app asks for it (D-521, functions/src/writeOut.ts): who could pay for it, and the
// asking. The words come back into the recording's own content (documents.ts' useDocBody), written by the server alone.
import { useEffect, useState } from 'react'
import { WRITE_OUT_MODEL } from '../model/writeOut'
import { labStatusOf, watchAccountKeys, type LabStatus, type PaidBy } from './agentServer'
import { callFunction } from './firebase'
import { mayUseWorkspaceKey, useAiConfig } from './workspaceKey'
import type { Role } from './model'

// `key`: one kept in this browser, sent with this one asking and deleted there when the run ends (D-434).
export const askWriteOut = (wid: string, doc: string, pay: { paidBy: PaidBy; key?: string }) =>
  callFunction<{ run: string }>('writeOut', { wid, doc, ...pay }, 'It couldn’t be started. Try again.')

export type Payers = {
  // Everything asked has been answered.
  known: boolean
  // In the order they're taken: one's own key, the workspace's, North Star's.
  may: PaidBy[]
  // The workspace has a key this person may use, but its owners haven't ticked recordings.
  untick: boolean
}
// Who may pay for this person here; `hasKey`: one is kept in this browser.
export function usePayers(wid: string, uid: string | undefined, role: Role | null, hasKey: boolean): Payers {
  const config = useAiConfig(wid)
  const [account, setAccount] = useState<boolean | null>(null)
  const [lab, setLab] = useState<LabStatus | null | 'asking'>('asking')
  useEffect(() => (uid ? watchAccountKeys(uid, (k) => setAccount(!!k.openai)) : setAccount(false)), [uid])
  useEffect(() => {
    let gone = false
    labStatusOf().then((l) => gone || setLab(l), () => gone || setLab(null))
    return () => void (gone = true)
  }, [])
  const ws = mayUseWorkspaceKey(config.data, uid, role)
  const ticked = !!config.data?.allowedModels?.includes(WRITE_OUT_MODEL)
  const may: PaidBy[] = []
  if (hasKey || account) may.push('own')
  if (ws && ticked) may.push('workspace')
  if (lab && lab !== 'asking' && lab.state === 'open' && lab.agreed && lab.models.includes(WRITE_OUT_MODEL)) may.push('lab')
  return { known: !config.isLoading && account !== null && lab !== 'asking', may, untick: ws && !ticked }
}
