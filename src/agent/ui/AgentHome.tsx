// The agent's page with no conversation open (D-535, docs/specs/agent-live.md §5): what needs you now, the field, what it
// noticed and can do for you, what came of the conversations before, and everything it knows, each line forgotten with a
// press.
import { useMemo, type ReactNode } from 'react'
import { useAuth } from '../../data/auth'
import { ago } from '../../ui/foundation/ago'
import { Button } from '../../ui/primitives/Button'
import { DeleteIcon } from '../../ui/icons/icons'
import { useWs } from '../../views/workspace/canvas/context'
import { noticed } from '../notice'
import { knownOf, without } from '../recipes'
import { agentActions, canRun, isViewer, useAgent } from './agentStore'
import { KeyNeeded } from './AgentLog'
import { Noticed, Recipes, AskRow } from './AgentOpening'
import { firstAsks } from './suggest'
import styles from './AgentPanel.module.css'

const MADE = 6

const Part = ({ name, children }: { name: string; children: ReactNode }) => (
  <section className={styles.homePart}>
    <h2 className={styles.partName}>{name}</h2>
    {children}
  </section>
)

const COUNT = ['Nothing', 'One thing', 'Two things', 'Three things', 'Four things']

export function AgentHome({ field, write }: { field: ReactNode; write: (t: string) => void }) {
  const ws = useWs()
  const { user } = useAuth()
  const wid = useAgent((s) => s.wid)
  const chats = useAgent((s) => s.chats)
  const seen = useMemo(() => noticed(ws), [ws])
  const asks = useMemo(() => firstAsks(ws), [ws])
  const past = (chats ?? []).filter((c) => c.uid === user?.id).slice(0, MADE)
  return (
    <div className={styles.home} data-agent-log>
      <h1 className={styles.hero}>
        {COUNT[seen.length] ?? `${seen.length} things`} {seen.length === 1 ? 'needs' : seen.length ? 'need' : 'needs'} you{seen.length ? '.' : ' right now.'}
      </h1>
      <div className={styles.homeField}>{field}</div>
      {!canRun() && <KeyNeeded />}
      <div className={styles.columns}>
        <Part name="Now">
          {seen.length > 0 && <Noticed list={seen} />}
          <div className={styles.rows}>
            {asks.slice(0, seen.length ? 2 : 4).map((a) => (
              <AskRow key={a} data="ask" onClick={() => agentActions.send(a)}>
                {a[0].toUpperCase() + a.slice(1)}
              </AskRow>
            ))}
            <Button link onClick={() => write('/')}>
              Everything it can do
            </Button>
          </div>
        </Part>
        <Part name="How we work">
          <Recipes canTeach={!isViewer(wid)} />
        </Part>
        <Part name="What we made">
          {past.length ? (
            <div className={styles.rows}>
              {past.map((c) => (
                <AskRow key={c.id} sub={ago(c.updatedAt)} onClick={() => void agentActions.openChat(c.id)}>
                  {c.title}
                </AskRow>
              ))}
              <Button link onClick={() => agentActions.show('chats')}>
                All of them
              </Button>
            </div>
          ) : (
            <p className={styles.quiet}>What comes of a conversation is listed here.</p>
          )}
        </Part>
        <Part name="What I know">
          <Known />
        </Part>
      </div>
    </div>
  )
}

function Known() {
  const notes = useAgent((s) => s.notes)
  const wid = useAgent((s) => s.wid)
  const viewer = isViewer(wid)
  const list = useMemo(() => knownOf(notes), [notes])
  if (!list.length) return <p className={styles.quiet}>Nothing yet. Tell it “remember …”, or it asks when it learns something.</p>
  return (
    <ul className={styles.known}>
      {list.map((k, i) => (
        <li key={`${i}:${k}`} className={styles.fact}>
          <span>{k}</span>
          {!viewer && (
            <Button icon className={styles.forget} label="forget this" onClick={() => void agentActions.saveNotes(without(notes ?? '', k))}>
              <DeleteIcon />
            </Button>
          )}
        </li>
      ))}
    </ul>
  )
}
