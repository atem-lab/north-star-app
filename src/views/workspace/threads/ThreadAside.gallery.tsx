import { useState } from 'react'
import { example } from '../../../gallery/example'
import { P, PAZAR } from '../../../gallery/canvas'
import { none } from '../../../gallery/samples'
import { threadMessages, THREADS, withThreads } from '../../../gallery/panels'
import { ThreadAside } from './ThreadAside'

// In a box as wide as a page that has room for it, in a track as wide as the page's grid gives it.
function Beside({ id, channel, draft }: { id?: string; channel?: boolean; draft?: boolean }) {
  useState(threadMessages)
  const thread = THREADS.find((t) => t.id === id) ?? null
  return (
    <div style={{ containerType: 'inline-size', width: '100%', height: '100%', display: 'flex', justifyContent: 'flex-end' }}>
      <div style={{ width: 'var(--size-md)', display: 'flex', flexDirection: 'column' }}>
        <ThreadAside
          wid={PAZAR.wid}
          thread={thread}
          draft={draft ? { on: 'card', targetId: 'r-same', planeId: P.lunch, at: [0, 0] } : null}
          thing={channel ? { kind: 'channel', name: '# general' } : draft ? { kind: 'problem', name: 'The canteen serves the same five dishes every week', tone: 'var(--type-problem)' } : { kind: 'feature', name: 'Pickup shelf', tone: 'var(--type-feature)' }}
          where={channel ? undefined : draft ? '01 Lunch' : '02 Product'}
          channel={!!channel}
          onShow={channel || draft ? undefined : none}
        />
      </div>
    </div>
  )
}

export default example({
  name: 'ThreadAside',
  place: 'panels/comments',
  file: 'src/views/workspace/threads/ThreadAside.tsx',
  note: 'what a conversation is about, in the right margin of Talk’s page where there’s room (D-435, D-457): a picture of where the thing is, every card in its own colour and the thing lit, then who has written in it and who of them is here; no box and no line',
  states: {
    'a card': { size: [1300, 600], fixture: withThreads(PAZAR), render: () => <Beside id="t-pickup" /> },
    'a channel': { size: [1300, 600], fixture: withThreads(PAZAR), render: () => <Beside id="ch-general" channel /> },
    'a comment being started': { size: [1300, 600], fixture: withThreads(PAZAR), render: () => <Beside draft />, note: 'nobody in it yet: the picture alone, no way there until it’s said' },
  },
})
