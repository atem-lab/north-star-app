// The card types window's door (D-499 step 3.1): the window drawn while `typesOpen` names a type, opened by the `+`'s
// `card types…`, a card's `see its type…` or `edit its type…`, and Settings → workspace → card types. The pack's six to
// read, the workspace's own to make, change and delete (owners and editors; a viewer reads them all). Mounted with the
// workspace's screen (WorkspaceScreen), not with the canvas's tools, so it opens over Talk, Tasks or Docs as the page too;
// leaving the workspace (or going to another) shuts it, and a card's type change asked there with it.
import { useEffect } from 'react'
import { useCanvasView, NEW_TYPE } from '../canvas/viewStore'
import { useWs } from '../canvas/context'
import { shownSix } from '../../../model/cardTypes'
import { ownTypeDef } from '../../../model/ownTypes'
import { bringInPage, cardTypeWindow } from './cardTypes.parts'
import { PartView } from '../../../ui/patterns/PartView'
import { askAgent } from '../../../state/askAgent'
import { closeSettings } from '../../../ui/patterns/SettingsButton'
import { useAuthStore } from '../../../data/auth'

export function CardTypesDoor({ editor }: { editor: boolean }) {
  const open = useCanvasView((s) => s.typesOpen)
  const { wid, cardTypes, cards, listRows, evidence, competitorFeatures, workspace } = useWs()
  useEffect(() => () => useCanvasView.setState({ typesOpen: null, retyping: null }), [wid])
  const uid = useAuthStore((s) => s.user?.id)
  if (!open) return null
  const docs = cardTypes ?? []
  const pick = (id: string) => useCanvasView.setState({ typesOpen: id })
  return (
    <PartView of={cardTypeWindow}>
      {(m) => (
        <m.CardTypeWindow
          pack={shownSix()}
          uses={<PartView of={bringInPage}>{(b) => <b.UsesLive editor={editor} />}</PartView>}
          own={docs.map(ownTypeDef)}
          stored={docs}
          edit={
            editor
              ? {
                  // Its id is known once the write is made (a name's id may be taken, `-2`); the window goes to it then,
                  // and stays where it is when it was refused (said in the toast).
                  create: (name) => (void m.createType(wid, name).then((id) => id && useCanvasView.getState().typesOpen === NEW_TYPE && pick(id)), null),
                  change: (id, change) => void m.changeTypeDoc(wid, id, change),
                  remove: (id) => void m.removeType(wid, id),
                  keep: uid ? (d) => bringInPage.load().then((b) => b.keepType(uid, d)) : undefined,
                  bring: <PartView of={bringInPage}>{(b) => <b.BringTypesLive wid={wid} here={docs.map(ownTypeDef)} onBrought={pick} />}</PartView>,
                  // Over to the agent: this window and Settings under it go, so its preview is in sight.
                  describe: (words) => {
                    useCanvasView.setState({ typesOpen: null })
                    closeSettings()
                    askAgent(`Make a card type for this: ${words}`)
                  },
                }
              : undefined
          }
          cards={cards}
          rows={listRows}
          backed={new Set(evidence.map((e) => e.nodeId))}
          featured={new Set(competitorFeatures.map((f) => f.competitorId))}
          current={open}
          onPick={pick}
          onClose={() => useCanvasView.setState({ typesOpen: null })}
          workspaceName={workspace?.name}
        />
      )}
    </PartView>
  )
}
