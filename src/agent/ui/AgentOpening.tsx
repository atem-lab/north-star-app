// What the agent's panel shows before anything is said (D-535, docs/specs/agent-live.md §4). By a card, or several, or an
// empty spot: what could be asked of that. At home: where you left off, what it noticed, what it can do, as tabs.
import { useMemo, useState, type ReactNode } from 'react'
import { ago } from '../../ui/foundation/ago'
import { Button } from '../../ui/primitives/Button'
import { Tabs } from '../../ui/primitives/Tabs'
import { CloseIcon, DeleteIcon, PlusIcon } from '../../ui/icons/icons'
import { cardName } from '../../model/cardName'
import { hasRole, typeWord } from '../../model/cardTypes'
import { cut } from '../../model/words'
import { cardRefText } from '../../model/cardRefs'
import { useWs } from '../../views/workspace/canvas/context'
import type { Notice } from '../notice'
import { recipeLine, recipesOf, without, type Recipe } from '../recipes'
import { SKILLS, type Skill, type SkillGroup } from '../skills'
import { useBundleSkills } from './useBundleSkills'
import { agentActions, canRun, isViewer, useAgent } from './agentStore'
import { KeyNeeded } from './AgentLog'
import { Teach } from './Teach'
import { firstAsks } from './suggest'
import { hush, useNoticed } from './unprompted'
import styles from './AgentPanel.module.css'

// `write`: into the field, for what needs a word more before it goes.
type Give = { write: (text: string) => void }

export const AskRow = ({ children, sub, onClick, data }: { children: ReactNode; sub?: ReactNode; onClick: () => void; data?: string }) => (
  <button /* kit-ok: a whole row that does what it says, in the agent's round look */ type="button" className={styles.row} data-row={data} onClick={onClick}>
    <span>{children}</span>
    {sub && <span className={styles.rowSub}>{sub}</span>}
  </button>
)

type Tab = 'on' | 'saw' | 'can'

export function AgentOpening({ focus, ask, write }: Give & { focus: string | null; ask: string }) {
  const by = useAgent((s) => s.by)
  const about = useAgent((s) => s.about)
  const spot = by && 'spot' in by
  return (
    <div className={styles.opening}>
      {spot ? <AtSpot write={write} /> : about.length ? <About ids={about} /> : <AtHome focus={focus} ask={ask} write={write} />}
      {!canRun() && <KeyNeeded />}
    </div>
  )
}

function About({ ids }: { ids: string[] }) {
  const ws = useWs()
  const cards = ws.cards.filter((c) => ids.includes(c.id))
  const one = cards.length === 1 ? cards[0] : null
  const said = useNoticed().find((n) => n.cards.length === 1 && n.cards[0] === one?.id)
  const pain = !!one && hasRole(one.type, 'pain')
  const asks = one
    ? ['How could we test this?', pain ? 'Who else has solved this?' : 'What does this rest on?', 'What are we missing here?']
    : ['What do they share?', 'Plan a test for each', 'Group them']
  return (
    <>
      <h2 className={styles.title}>{one ? `About this ${typeWord(one.type)}` : `About these ${cards.length}`}</h2>
      {said && <Said n={said} />}
      <div className={styles.rows}>
        {asks.map((a) => (
          <AskRow key={a} onClick={() => agentActions.send(a)}>
            {a}
          </AskRow>
        ))}
      </div>
    </>
  )
}

function AtSpot({ write }: Give) {
  const ws = useWs()
  const by = useAgent((s) => s.by)
  const space = by && 'spot' in by ? by.spot.space : ''
  const plane = ws.pieces.find((p) => p.id === space)
  const on = plane?.name ? ` on ${plane.name}` : ''
  const cards = ws.cards.filter((c) => !plane || c.pieceId === plane.id)
  const pain = cards.find((c) => hasRole(c.type, 'pain') && c.title.trim())
  return (
    <>
      <h2 className={styles.title}>What goes here?</h2>
      <div className={styles.rows}>
        {plane ? (
          <>
            {pain && (
              <AskRow onClick={() => agentActions.send(`Add three ideas${on} for ${cardRefText(pain.id, cardName(pain))}, near it.`)}>Three ideas for “{cut(cardName(pain), 40)}”</AskRow> // tokens-ok: a name's length in a row
            )}
            <AskRow onClick={() => write(`Add a card${on} that says `)}>A card that says…</AskRow>
            <AskRow onClick={() => agentActions.send(`What is missing${on}? Suggest the cards that would fill it.`)}>What’s missing here</AskRow>
          </>
        ) : (
          <>
            <AskRow onClick={() => write('Make a new plane here for ')}>A plane for…</AskRow>
            <AskRow onClick={() => agentActions.send('Compare our competitors in a table on this canvas.')}>A table of our competitors</AskRow>
            <AskRow onClick={() => agentActions.send('What would help on this canvas next? Suggest one thing and why.')}>Whatever would help most</AskRow>
          </>
        )}
      </div>
    </>
  )
}

function Said({ n }: { n: Notice }) {
  return (
    <span className={styles.kept}>
      <AskRow data="said" sub={n.ask} onClick={() => (hush(n.id), agentActions.askThis(n))}>
        {n.says}
      </AskRow>
      <Button icon className={styles.forget} label="not now" onClick={() => hush(n.id)}>
        <CloseIcon />
      </Button>
    </span>
  )
}

function AtHome({ focus, ask, write }: Give & { focus: string | null; ask: string }) {
  const seen = useNoticed()
  const last = (useAgent((s) => s.own) ?? []).slice(0, LAST)
  const [picked, setTab] = useState<Tab | null>(null)
  const tab = picked ?? (last.length ? 'on' : seen.length ? 'saw' : 'can')
  return (
    <>
      <h2 className={styles.title}>What are we working out?</h2>
      <Tabs
        look="segments"
        boxed
        className={styles.tabs}
        label="Where to start"
        value={tab}
        onChange={setTab}
        options={[
          { value: 'on', label: 'Go on' },
          { value: 'saw', label: 'I noticed', ...(seen.length ? { count: seen.length } : {}) },
          { value: 'can', label: 'What I can do' },
        ]}
      />
      {tab === 'on' ? <GoOn focus={focus} ask={ask} last={last} /> : tab === 'saw' ? <Noticed list={seen} /> : <Shelf write={write} />}
    </>
  )
}

type Past = { id: string; title: string; made?: string; updatedAt: number }
// A conversation before, by what came of it, then what was asked.
export const PastRow = ({ c }: { c: Past }) => (
  <AskRow data="past" sub={[...(c.made ? [c.title] : []), ago(c.updatedAt)].join(', ')} onClick={() => void agentActions.openChat(c.id)}>
    {c.made ?? c.title}
  </AskRow>
)

const LAST = 3
function GoOn({ focus, ask, last }: { focus: string | null; ask: string; last: Past[] }) {
  const ws = useWs()
  const asks = useMemo(() => firstAsks(ws, focus), [ws, focus])
  return (
    <div className={styles.rows}>
      {last.map((c) => (
        <PastRow key={c.id} c={c} />
      ))}
      {asks.slice(0, last.length ? 2 : 4).map((a) => (
        <AskRow key={a} data="ask" onClick={() => agentActions.send(a)}>
          {a[0].toUpperCase() + a.slice(1)}
        </AskRow>
      ))}
      {!asks.length && !last.length && <p className={styles.quiet}>Ask anything about {ask}.</p>}
    </div>
  )
}

export function Noticed({ list }: { list: Notice[] }) {
  if (!list.length) return <p className={styles.quiet}>Nothing stands out right now.</p>
  return (
    <div className={styles.rows}>
      {list.map((n) => (
        <Said key={n.id} n={n} />
      ))}
    </div>
  )
}

const GROUP: Record<SkillGroup, string> = { analysis: 'Look into it', building: 'Build', documents: 'Write', catalyst: 'Business model' }
const named = (s: Skill) => s.summary[0].toUpperCase() + s.summary.slice(1)

function Shelf({ write }: Give) {
  const wid = useAgent((s) => s.wid)
  // The bundles' skills here after the app's, a group for each bundle (D-538 phase 3).
  const more = useBundleSkills()
  const bundles = [...new Map(more.map((s) => [s.bundle!.id, s.bundle!.name])).entries()]
  const row = (s: Skill) => (
    <AskRow key={s.name} data="skill" sub={`/${s.name}`} onClick={() => (s.usage ? write(`/${s.name} `) : agentActions.send(`/${s.name}`))}>
      {named(s)}
    </AskRow>
  )
  return (
    <div className={styles.shelf}>
      <Recipes canTeach={!isViewer(wid)} />
      {(Object.keys(GROUP) as SkillGroup[]).map((g) => (
        <section key={g} className={styles.group}>
          <h3 className={styles.groupName}>{GROUP[g]}</h3>
          <div className={styles.rows}>
            {SKILLS.filter((s) => s.group === g).map(row)}
          </div>
        </section>
      ))}
      {bundles.map(([id, name]) => (
        <section key={id} className={styles.group} data-bundle-skills={id}>
          <h3 className={styles.groupName}>{name}</h3>
          <div className={styles.rows}>{more.filter((s) => s.bundle!.id === id).map(row)}</div>
        </section>
      ))}
    </div>
  )
}

const saying = (r: Recipe) => `${r.name}: ${r.steps}`

// The ways of working this workspace taught it: run, written, forgotten.
export function Recipes({ canTeach }: { canTeach: boolean }) {
  const notes = useAgent((s) => s.notes)
  const list = useMemo(() => recipesOf(notes), [notes])
  const [making, setMaking] = useState(false)
  if (!list.length && !canTeach) return null
  return (
    <section className={styles.group}>
      <h3 className={styles.groupName}>Yours</h3>
      <div className={styles.rows}>
        {list.map((r) => (
          <span key={r.name} className={styles.kept}>
            <AskRow sub={r.steps} onClick={() => agentActions.send(saying(r))}>
              {r.name}
            </AskRow>
            {canTeach && (
              <Button icon className={styles.forget} label={`forget ${r.name}`} onClick={() => void agentActions.saveNotes(without(notes ?? '', recipeLine(r)))}>
                <DeleteIcon />
              </Button>
            )}
          </span>
        ))}
        {making ? (
          <Teach onDone={() => setMaking(false)} />
        ) : (
          canTeach && (
            <Button className={styles.teach} onClick={() => setMaking(true)}>
              <PlusIcon /> Teach it a way of working
            </Button>
          )
        )}
      </div>
    </section>
  )
}
