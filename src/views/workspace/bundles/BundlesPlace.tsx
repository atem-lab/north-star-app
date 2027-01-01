// Bundles as a place (D-538 phase 2 step 3, docs/specs/founder-bundle.md §4): the bundles of card types this workspace
// has, `Made here` (its own types in no bundle), and North Star's others, which could be added. Beside the canvas one
// column: the list, then what's picked in its place (`‹` back); as the page the list on the left and the picked thing
// beside it. With nothing picked the overview is the map: every bundle a frame of its types, the links between them
// drawn (across bundles dashed; inside one solid, while one of its types is pointed at), a type pointed at lighting its own. A bundle's page: what it is,
// its types as small cards, and adding it or taking it out (owners and editors); a type's pane: the type as the card
// types window shows it (TypeBody), changed in place with `edit` … `done` when it's this workspace's own.
// A part (bundles.parts.ts, D-458): fetched when Bundles is opened. Where it is is bundlesAt.ts.
import { isSixId, sixDocs } from '../../../model/packs/founder'
import { useEffect, useLayoutEffect, useMemo, useRef, useState, type CSSProperties } from 'react'
import { learn } from '../../../onboarding/events'
import { useWs } from '../canvas/context'
import { useAuth } from '../../../data/auth'
import { roleOf } from '../../../data/workspaces'
import { addBundle, putBack, takeOutBundle } from '../../../data/bundles'
import { changeTypeDoc, createType, removeType } from '../../../data/cardTypes'
import { bundlesShown, changedHere, fileDocOf, MADE_HERE, type ShownBundle } from '../../../bundles/shown'
import { stepsBack } from '../../../bundles/back'
import { installedOf } from '../../../model/installed'
import { usesOf } from '../../../model/uses'
import { inFlow, shownSix, type CardTypeDef } from '../../../model/cardTypes'
import { ownTypeDef, type CardTypeDoc } from '../../../model/ownTypes'
import type { InstalledBundle } from '../../../model/installed'
import { OWN_TYPES_MAX } from '../../../model/limits'
import { askAgent } from '../../../state/askAgent'
import { PartView } from '../../../ui/patterns/PartView'
import { plural } from '../../../model/words'
import { useEscapeLayer } from '../../../ui/foundation/useEscapeLayer'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Empty } from '../../../ui/primitives/Empty'
import { Label } from '../../../ui/primitives/Label'
import { CardRow } from '../cards/CardRow'
import { TypeMark } from '../cards/TypeMark'
import { NewType, TypeBody } from '../cardTypes/TypeBody'
import { PlaceHead, PlaceSpread } from '../places/Places'
import { closePlace } from '../places/placeStore'
import { pickBundle, pickType, useBundlesAt } from './bundlesAt'
import { typeLinks } from './bundles.parts'
import styles from './BundlesPlace.module.css'
import { KIND_ICON } from '../../../ui/icons/kinds'
import { usePart } from '../../../ui/foundation/usePart'
import { bundleSkills } from '../../../agent/agent.parts'
import { reachWords } from '../../../bundles/skills'

// A setup's kind as the piece it makes.
const SETUP_PIECE = { matrix: 'matrix', table: 'table', deck: 'kanban' } as const

// What the place reads, for both its forms.
function useBundles() {
  const { workspace, cardTypes, bundles, cards } = useWs()
  const { user } = useAuth()
  const role = roleOf(workspace, user?.id)
  const installed = useMemo(() => installedOf({ bundles }, usesOf(workspace)), [bundles, workspace])
  const own = useMemo(() => cardTypes ?? [], [cardTypes])
  const shown = useMemo(() => bundlesShown({ installed, own, six: shownSix() }), [installed, own])
  const all = useMemo(() => [...shown.here, shown.made, ...shown.could], [shown])
  const at = useBundlesAt()
  // A type opened from elsewhere names no bundle: the one here that holds it, else the first that does.
  const bundle = all.find((b) => b.id === at.bundle) ?? (at.type ? (all.find((b) => b.installed && b.types.some((t) => t.id === at.type)) ?? all.find((b) => b.types.some((t) => t.id === at.type))) : undefined) ?? null
  const type = bundle?.types.find((t) => t.id === at.type) ?? null
  // What's here by name: a type a bundle would bring that is here already is that type (D-522).
  const names = useMemo(() => new Set([...shownSix(), ...own].map((t) => t.name.toLowerCase())), [own])
  return { ...shown, all, bundle, type, own, bundles, cards, names, editor: role === 'owner' || role === 'editor' }
}
type Shown = ReturnType<typeof useBundles>

export function BundlesPlace({ page = false }: { page?: boolean }) {
  const s = useBundles()
  // Its lesson (onboarding: `bundles`).
  useEffect(() => learn('bundles-open'), [])
  // Escape steps back (D-419): a type to its bundle, a bundle to them all, before Bundles closes.
  useEscapeLayer(() => (s.type && s.bundle ? pickBundle(s.bundle.id) : pickBundle(null)), { on: !!s.bundle })
  if (page)
    return (
      <PlaceSpread side={<><PlaceHead place="bundles" /><List s={s} /></>} title={<Title s={s} />}>
        {/* Each change here is one of the workspace's undo steps: ⌘Z takes it back (useEditKeys' `data-undo`). */}
        <div className={styles.main} data-scrolls data-undo={s.editor || undefined}>
          <Picked s={s} />
        </div>
      </PlaceSpread>
    )
  return (
    <div className={styles.column} data-scrolls data-undo={s.editor || undefined}>
      {s.bundle ? <Picked s={s} narrow /> : <List s={s} />}
    </div>
  )
}

// The page's head over what's picked: where it is, each part a way back.
function Title({ s }: { s: Shown }) {
  return (
    <div className={styles.title}>
      {s.bundle ? (
        <Button link onClick={() => pickBundle(null)}>
          All bundles
        </Button>
      ) : (
        <span>All bundles, and how they link</span>
      )}
      {s.bundle && <span aria-hidden>/</span>}
      {s.bundle && (s.type ? <Button link onClick={() => pickBundle(s.bundle!.id)}>{s.bundle.name}</Button> : <span>{s.bundle.name}</span>)}
      {s.type && <span aria-hidden>/</span>}
      {s.type && <span>{s.type.name}</span>}
    </div>
  )
}

// The list: those here (and `Made here`, while it holds a type), then those that could be added.
function List({ s }: { s: Shown }) {
  const page = useBundlesAt((x) => x.bundle)
  const row = (b: ShownBundle) => (
    <CardRow
      key={b.id}
      className={styles.row}
      selected={page === b.id}
      title={b.name}
      lead={<Strip types={b.types} />}
      end={<span className={styles.meta}>{plural(b.types.length, 'type')}</span>}
      onClick={() => pickBundle(b.id)}
    />
  )
  return (
    <div className={styles.list}>
      <CardRow className={styles.row} selected={!page} title="All, and how they link" onClick={() => pickBundle(null)} />
      <Label as="h3" tone="faint" className={styles.group}>
        in this workspace
      </Label>
      {s.here.map(row)}
      {(s.made.types.length > 0 || s.editor) && row(s.made)}
      {s.here.length === 0 && s.made.types.length === 0 && !s.editor && <Empty className={styles.none}>No card types yet.</Empty>}
      {s.could.length > 0 && (
        <Label as="h3" tone="faint" className={styles.group}>
          you could add
        </Label>
      )}
      {s.could.map(row)}
    </div>
  )
}

// A bundle's colours, one stripe a type.
function Strip({ types }: { types: readonly CardTypeDef[] }) {
  return (
    <span className={styles.strip} aria-hidden>
      {types.map((t) => (
        <span key={t.id} style={{ '--tone': t.tone } as CSSProperties} />
      ))}
      {/* None yet (Made here, for an owner or editor): an empty stripe, so its name stands in line with the others'. */}
      {types.length === 0 && <span data-empty />}
    </span>
  )
}

// What's picked: a type's pane, a bundle's page or the map. `narrow`: beside the canvas, with a way back on top.
function Picked({ s, narrow }: { s: Shown; narrow?: boolean }) {
  const stays = useBundlesAt((x) => x.stays)
  if (!s.bundle) return <Overview s={s} />
  const back = narrow && (
    <Button className={styles.back} onClick={() => (s.type ? pickBundle(s.bundle!.id) : pickBundle(null))}>
      ‹ {s.type ? s.bundle.name : 'All bundles'}
    </Button>
  )
  if (s.type)
    return (
      <>
        {back}
        <TypePane s={s} b={s.bundle} t={s.type} />
      </>
    )
  return (
    <>
      {back}
      <BundlePage s={s} b={s.bundle} narrow={narrow} />
      {stays?.bundle === s.bundle.id && <p className={styles.said}>{stays.said}</p>}
    </>
  )
}

// A bundle's page: who made it, what it's for, its types, and adding it or taking it out.
function BundlePage({ s, b, narrow }: { s: Shown; b: ShownBundle; narrow?: boolean }) {
  const [working, setWorking] = useState(false)
  const { wid } = useWs()
  const made = b.id === MADE_HERE
  // Those of its types whose name is here already: brought, they are those (D-522).
  const already = b.installed ? [] : b.types.filter((t) => s.names.has(t.name.toLowerCase()))
  const add = () => (setWorking(true), void addBundle(wid, b.id).finally(() => setWorking(false)))
  const takeOut = () => {
    setWorking(true)
    void takeOutBundle(wid, b.id)
      .then((stays) => {
        const said = stays?.length ? `${stays.map((x) => x.name).join(', ')} ${stays.length > 1 ? 'stay' : 'stays'}: ${stays.length > 1 ? 'they have' : 'it has'} cards. ${stays.length > 1 ? 'They are' : 'It is'} this workspace's now.` : ''
        useBundlesAt.setState({ stays: stays && said ? { bundle: b.id, said } : null })
      })
      .finally(() => setWorking(false))
  }
  return (
    <article className={styles.bundle} aria-label={b.name}>
      <Label tone="faint">{made ? 'this workspace' : `bundle · by ${b.by} · ${b.version}`}</Label>
      <h2 className={styles.name}>{b.name}</h2>
      <p className={styles.line}>{b.line}</p>
      {b.needs.length > 0 && <p className={styles.meta}>Builds on {b.needs.join(' and ')}.</p>}
      <Strip types={b.types} />
      <Label as="h3" tone="faint" className={styles.group}>
        card types · {b.types.length}
      </Label>
      <div className={styles.types}>
        {b.types.map((t) => (
          <CardRow key={t.id} className={styles.typeRow} tone={t.tone} lead={<TypeMark def={t} />} title={t.name} end={narrow ? undefined : <span className={styles.meaning}>{t.meaning}</span>} onClick={() => pickType(b.id, t.id)} />
        ))}
        {b.types.length === 0 && <Empty>None.</Empty>}
      </div>
      {made && s.editor && <MakeType s={s} />}
      {b.setups.length > 0 && (
        <>
          <Label as="h3" tone="faint" className={styles.group}>
            ready-made · {b.setups.length}
          </Label>
          <ul className={styles.setups}>
            {b.setups.map((x) => (
              <li key={`${x.kind}/${x.key}`}>
                <span className={styles.setupIcon}>{KIND_ICON[SETUP_PIECE[x.kind]]}</span>
                <span className={styles.setupName}>{x.name}</span>
                {!narrow && <span className={styles.meaning}>{x.hint}</span>}
              </li>
            ))}
          </ul>
          <p className={styles.meta}>{b.installed ? 'In the + menu’s matrix, table and deck.' : 'In the + menu’s matrix, table and deck once it is added.'}</p>
        </>
      )}
      {b.words.length > 0 && (
        <>
          <Label as="h3" tone="faint" className={styles.group}>
            words
          </Label>
          <dl className={styles.words}>
            {b.words.map((w) => (
              <div key={w.term}>
                <dt>{w.term}</dt>
                <dd>{w.means}</dd>
              </div>
            ))}
          </dl>
        </>
      )}
      {!made && <Skills id={b.id} installed={b.installed} narrow={narrow} />}
      {s.editor && !made && (
        <div className={styles.bar}>
          {b.installed ? (
            <>
              <Button tone="danger" working={working} onClick={takeOut}>
                take it out
              </Button>
              <span className={styles.meta}>Types with cards stay.</span>
            </>
          ) : (
            <>
              <Button tone="primary" working={working} onClick={add}>
                add to this workspace
              </Button>
              {already.length > 0 && <span className={styles.meta}>Already here: {already.map((t) => t.name).join(', ')}.</span>}
            </>
          )}
        </div>
      )}
    </article>
  )
}

// Its skills (D-538 phase 3, founder-bundle.md §7), shown before it is added: each `/name` and what it is for, then
// what they may do beyond reading this workspace, those alike together. Read from their part; until it comes, none.
function Skills({ id, installed, narrow }: { id: string; installed: boolean; narrow?: boolean }) {
  const book = usePart(bundleSkills).here
  const list = book?.SKILLED.find((x) => x.id === id)?.file.skills ?? []
  if (!list.length) return null
  const byReach = new Map<string, string[]>()
  for (const x of list) byReach.set(reachWords(x.tools), [...(byReach.get(reachWords(x.tools)) ?? []), `/${x.name}`])
  // All alike: said once for all of them.
  const alike = byReach.size === 1 ? [...byReach.keys()][0] : null
  return (
    <>
      <Label as="h3" tone="faint" className={styles.group}>
        skills · {list.length}
      </Label>
      <ul className={styles.setups} data-bundle-skills={id}>
        {list.map((x) => (
          <li key={x.name}>
            <span className={styles.setupName}>/{x.name}</span>
            {!narrow && <span className={styles.meaning}>{x.summary}</span>}
          </li>
        ))}
      </ul>
      <p className={styles.meta}>
        {installed ? 'Ask the agent with one: type / in its box. ' : 'The agent’s once it is added. '}
        Each reads this workspace{alike !== null ? (alike ? ` and may ${alike}` : '') : [...byReach].map(([reach, names]) => (reach ? `; ${names.join(', ')} may also ${reach}` : '')).join('')}. They only propose: nothing changes until you accept it.
      </p>
    </>
  )
}

// `+ new type` on `Made here`'s page (it was the card types window's): its name, made as typed, then its pane in edit;
// or described, and the agent shows one (Bundles gives way to it, so its preview is in sight).
function MakeType({ s }: { s: Shown }) {
  const { wid } = useWs()
  const naming = useBundlesAt((x) => x.naming)
  const setNaming = (naming: boolean) => useBundlesAt.setState({ naming })
  const full = s.own.length >= OWN_TYPES_MAX
  if (!naming)
    return (
      <div className={styles.bar}>
        <Button disabled={full} onClick={() => setNaming(true)}>
          + new type
        </Button>
        {full && <span className={styles.meta}>At most {OWN_TYPES_MAX} here: delete one to make another.</span>}
      </div>
    )
  return (
    <div className={styles.naming}>
      <NewType
      full={full}
      onMade={(name) =>
        void createType(wid, name).then((id) => {
          if (!id) return
          setNaming(false)
          pickType(MADE_HERE, id)
          useBundlesAt.setState({ editing: true })
        })
      }
      describe={(words) => {
        closePlace()
        askAgent(`Make a card type for this: ${words}`)
      }}
      />
    </div>
  )
}

// A type's pane: read, or this workspace's own changed in place (`edit` … `done`). Test an idea's six change their words
// and look (D-538 phase 4 step 4.3b; as their file has them where the workspace hasn't written them); a type of a
// bundle not added only reads.
function TypePane({ s, b, t }: { s: Shown; b: ShownBundle; t: CardTypeDef }) {
  const { wid, listRows, evidence, competitorFeatures } = useWs()
  const editing = useBundlesAt((x) => x.editing)
  const stored = b.installed ? s.own.find((d) => d.id === t.id) : undefined
  const doc = stored ?? (b.installed && isSixId(t.id) ? sixDocs().find((d) => d.id === t.id) : undefined)
  const record = s.bundles?.find((r) => r.id === b.id)
  const changed = !!stored && b.id !== MADE_HERE && !isSixId(t.id) && changedHere(stored, record)
  const mayEdit = s.editor && !!doc
  const backed = useMemo(() => new Set(evidence.map((e) => e.nodeId)), [evidence])
  const featured = useMemo(() => new Set(competitorFeatures.map((f) => f.competitorId)), [competitorFeatures])
  // The card types' lesson (onboarding: `card-types`), the first time a type is opened.
  useEffect(() => learn('types-open'), [])
  return (
    <article className={styles.type} aria-label={t.name} data-type-pane={t.id} data-editing={(editing && !!doc) || undefined}>
      <div className={styles.typeHead}>
        <TypeMark def={t} />
        <h2 className={styles.name}>{t.name}</h2>
        {mayEdit && (
          <ButtonGroup className={styles.typeTools}>
            <Button tone={editing ? 'main' : undefined} onClick={() => useBundlesAt.setState({ editing: !editing })}>
              {editing ? 'done' : 'edit'}
            </Button>
          </ButtonGroup>
        )}
      </div>
      {changed && <Changed s={s} b={b} doc={doc!} record={record} />}
      {!b.installed && <p className={styles.meta}>Comes with {b.name}, once it's added.</p>}
      <TypeBody
        stacked
        t={t}
        doc={doc}
        cards={s.cards}
        rows={listRows}
        backed={backed}
        featured={featured}
        change={editing && doc ? (c) => void changeTypeDoc(wid, doc.id, c) : undefined}
        remove={stored && !isSixId(stored.id) ? () => (void removeType(wid, stored.id), pickBundle(b.id)) : undefined}
      />
    </article>
  )
}

// `Changed in this workspace.`, and for an owner or editor `back to Sell's`: the type as its bundle's file has it, one
// undo step. What that takes away (a field made here and what cards hold in it, a status switched on here) is said
// first, and it goes only once that is pressed.
function Changed({ s, b, doc, record }: { s: Shown; b: ShownBundle; doc: CardTypeDoc; record?: InstalledBundle }) {
  const { wid } = useWs()
  const [asking, setAsking] = useState(false)
  const [working, setWorking] = useState(false)
  const file = fileDocOf(doc, record)
  const back = file && stepsBack(doc, file)
  const loses = back ? [...back.drops, ...back.off] : []
  const go = () => (setWorking(true), void putBack(wid, doc.id).finally(() => (setWorking(false), setAsking(false))))
  return (
    <div className={styles.changed}>
      <p className={styles.meta}>Changed in this workspace.</p>
      {s.editor && back && !asking && (
        <Button size="sm" working={working} onClick={() => (loses.length ? setAsking(true) : go())}>
          back to {b.name}'s
        </Button>
      )}
      {asking && (
        <>
          <p className={styles.meta}>As {b.name} has it, these go from every card: {loses.join(', ')}.</p>
          <ButtonGroup>
            <Button size="sm" tone="danger" working={working} onClick={go}>
              put it back
            </Button>
            <Button size="sm" onClick={() => setAsking(false)}>
              keep mine
            </Button>
          </ButtonGroup>
        </>
      )}
    </div>
  )
}

// Nothing picked: the map, and for an owner or editor `edit links` … `done`, the types here on D-517's map, where a link
// is drawn from a type of this workspace's own to another and changed by its word (TypeMap.tsx, fetched then).
function Overview({ s }: { s: Shown }) {
  const { wid } = useWs()
  const editing = useBundlesAt((x) => x.editing)
  // Test an idea's six once: as its bundle shows them, not again from the docs the workspace keeps them in (D-538 step 5).
  const types = useMemo(() => {
    const six = s.here.find((b) => b.id === 'founder')?.types ?? []
    return [...six, ...inFlow(s.own.filter((d) => !six.some((t) => t.id === d.id)).map(ownTypeDef))]
  }, [s.here, s.own])
  return (
    <div className={styles.overview} data-editing={(editing && s.editor) || undefined}>
      {s.editor && (
        <div className={styles.mapHead}>
          <Button tone={editing ? 'main' : undefined} onClick={() => useBundlesAt.setState({ editing: !editing })}>
            {editing ? 'done' : 'edit links'}
          </Button>
        </div>
      )}
      {editing && s.editor ? (
        <PartView of={typeLinks}>{(m) => <m.TypeMap types={types} change={(id, links) => void changeTypeDoc(wid, id, { links })} />}</PartView>
      ) : (
        <BundleMap s={s} />
      )}
    </div>
  )
}

// The overview: each bundle here and to add a frame of its types; links between types drawn over them, measured from
// where each type stands (they wrap with the room there is). A type pointed at lights its links; pressed, it's picked.
function BundleMap({ s }: { s: Shown }) {
  const box = useRef<HTMLDivElement>(null)
  const [lit, setLit] = useState<string | null>(null)
  const [at, setAt] = useState<Map<string, { x: number; y: number }>>(new Map())
  const frames = useMemo(() => [...s.here, ...(s.made.types.length ? [s.made] : []), ...s.could], [s])
  // Each type's frame, and its links to types in a frame here (a type in two frames: the first, the one in use).
  const home = useMemo(() => {
    const m = new Map<string, string>()
    for (const b of frames) for (const t of b.types) if (!m.has(t.id)) m.set(t.id, b.id)
    return m
  }, [frames])
  const links = useMemo(
    () => frames.flatMap((b) => b.types.flatMap((t) => (home.get(t.id) === b.id ? t.relations.filter((r) => r.from === t.id && home.has(r.to) && r.to !== t.id).map((r) => ({ from: t.id, to: r.to, across: home.get(r.to) !== b.id, key: `${t.id}-${r.kind}-${r.to}` })) : []))),
    [frames, home],
  )
  useLayoutEffect(() => {
    const el = box.current
    if (!el) return
    const measure = () => {
      const o = el.getBoundingClientRect()
      const m = new Map<string, { x: number; y: number }>()
      el.querySelectorAll<HTMLElement>('[data-type-at]').forEach((n) => {
        const r = n.getBoundingClientRect()
        if (!m.has(n.dataset.typeAt!)) m.set(n.dataset.typeAt!, { x: r.left - o.left + r.width / 2, y: r.top - o.top + r.height / 2 })
      })
      setAt(m)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(el)
    return () => ro.disconnect()
  }, [frames])
  return (
    <div ref={box} className={styles.map}>
      <svg className={styles.lines} aria-hidden /* kit-ok: a picture, the map's links between types, not an icon */>
        {links.map((l) => {
          const a = at.get(l.from)
          const b = at.get(l.to)
          if (!a || !b) return null
          const on = lit === l.from || lit === l.to
          // Inside a frame its types stand side by side: their links only while one of them is pointed at.
          if (!l.across && !on) return null
          return <line key={l.key} x1={a.x} y1={a.y} x2={b.x} y2={b.y} data-across={l.across || undefined} data-lit={on || undefined} data-back={(lit && !on) || undefined} />
        })}
      </svg>
      {frames.map((b) => (
        <section key={b.id} className={styles.frame} data-here={b.installed || undefined} aria-label={b.name}>
          <Button link className={styles.frameName} onClick={() => pickBundle(b.id)}>
            {b.name}
          </Button>
          <span className={styles.meta}>{b.installed ? (b.id === MADE_HERE ? 'made here' : 'here') : 'could add'}</span>
          <div className={styles.chips}>
            {b.types.map((t) => (
              <CardRow
                key={t.id}
                className={styles.chip}
                tone={t.tone}
                lead={<TypeMark def={t} />}
                title={t.name}
                data-type-at={home.get(t.id) === b.id ? t.id : undefined}
                onClick={() => pickType(b.id, t.id)}
                {...{ onPointerEnter: () => setLit(t.id), onPointerLeave: () => setLit(null) }}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  )
}
