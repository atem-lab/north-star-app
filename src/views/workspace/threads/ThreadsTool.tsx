// Talk's button (D-412: the threads are a place, beside the canvas or as the page), at the HUD's foot. Before, the threads tool in the HUD's bottom-left corner, above your square (D-402, as D-193 had it; for a while a tab on the
// screen's foot, D-393): the comment mark, lit while the list is open; a magenta count of new mentions in its corner, or
// a magenta dot while anything else is new.
import type { WithId } from '../../../data/hooks'
import type { Thread } from '../../../data/model'
import { useReads } from '../../../data/threads'
import { freshTalk } from '../../../model/talk'
import { useAgentSaid } from '../../../state/agentSaid'
import { myUid } from './Threads'
import { openPlace, usePlace } from '../places/placeStore'
import { Button } from '../../../ui/primitives/Button'
import { TalkIcon } from '../../../ui/icons/icons'
import { plural } from '../../../model/words'

export function ThreadsTool({ wid, threads }: { wid: string; threads: WithId<Thread>[] }) {
  const open = usePlace((s) => s.open === 'talk')
  const me = myUid()
  const seen = useReads(wid, me || null).data?.seen
  const { fresh, mentions } = freshTalk(threads, seen, me)
  // What your agent told you while you were away is new too (D-535).
  const told = useAgentSaid((s) => s.said.length)
  const news = fresh.length + told
  return (
    <Button icon size="md"
      word="Talk"
      pressed={open}
      badge={mentions}
      dot={news > 0}
      label={`Talk${mentions ? `, ${plural(mentions, 'new mention')}` : news ? `, ${news} new` : ''}`}
      title={mentions ? plural(mentions, 'new mention') : fresh.length ? `${plural(fresh.length, 'thread')} with something new` : told ? 'your agent has something for you' : 'Talk: every conversation in the workspace'}
      data-viewer-ok
      onClick={() => openPlace('talk')}
    >
      <TalkIcon />
    </Button>
  )
}
