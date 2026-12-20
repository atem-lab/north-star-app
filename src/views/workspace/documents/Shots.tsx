// A site as it looked (D-526, docs/specs/media.md §8f): a link's page with its pictures over time. A row of its days, the
// one picked whole under it with its pins; `two days` puts an earlier one beside it, scrolling together (both are in
// one scroller), with what changed in the page's words over them. Taking one, putting one of your own where the site
// wouldn't let it be taken, deleting one (asked first: no undo). Also what a piece says while one is taken or refused
// (ShotState). A part: it comes with the first link's page or picture.
import { useEffect, useMemo, useRef, useState } from 'react'
import type { WithId } from '../../../data/hooks'
import { linkHost, useFileUrl, type Doc } from '../../../data/documents'
import { deleteShot, readShotWords, useShots } from '../../../data/shots'
import { useHistory } from '../../../data/history'
import { roleOf } from '../../../data/workspaces'
import { canPin } from '../../../model/pins'
import { mayShoot, shotDays, shotPicture, SHOTS_MAX, wordsChanged, type Shot } from '../../../model/shots'
import { plural } from '../../../model/words'
import { Failed } from '../../../ui/patterns/Failed'
import { HazardConfirm } from '../../../ui/patterns/HazardConfirm'
import { Select } from '../../../ui/patterns/Select'
import { Button } from '../../../ui/primitives/Button'
import { ButtonGroup } from '../../../ui/primitives/ButtonGroup'
import { Light } from '../../../ui/primitives/Light'
import { Soft } from '../../../ui/primitives/Soft'
import { Spinner } from '../../../ui/primitives/Spinner'
import { useWs } from '../canvas/context'
import { myUid } from '../threads/Threads'
import { fileFactsCode } from './documents.parts'
import { PinLayer } from './PinLayer'
import { startPinning } from './pinning'
import { forgetShooting, putPicture, takePicture, useShooting } from './shooting'
import styles from './Shots.module.css'

type OneShot = WithId<Shot>
const NONE: OneShot[] = []
// A word changed more often than this reads as a list of everything: the rest behind a button.
const CHANGES_SHOWN = 30 // tokens-ok: how many changed lines before `all`

const useMay = (d: WithId<Doc>) => {
  const { workspace, documents } = useWs()
  return documents.some((x) => x.id === d.id) && mayShoot(myUid(), roleOf(workspace, myUid()), d)
}

// `wide`: its focus, where the page is the whole window; else inside a reading column.
export function ShotPage({ d, wide }: { d: WithId<Doc>; wide?: boolean }) {
  const { wid } = useWs()
  const may = useMay(d)
  const state = useShooting((s) => s.at[d.id])
  const { data, isLoading, error } = useShots(wid, d.id)
  const shots = useMemo(() => [...(data ?? NONE)].sort((a, b) => b.at - a.at || (a.id < b.id ? 1 : -1)), [data])
  const days = useMemo(() => shotDays(shots), [shots])
  const [picked, setPicked] = useState<string | null>(null)
  const [two, setTwo] = useState(false)
  const [earlier, setEarlier] = useState<string | null>(null)
  const [own, setOwn] = useState(false)
  const [deleting, setDeleting] = useState(false)
  // Gone (deleted by someone): the newest again.
  const shown = shots.find((s) => s.id === picked) ?? shots[0]
  const at = shown ? shots.indexOf(shown) : -1
  const beside = two ? (shots.find((s) => s.id === earlier && s.id !== shown?.id) ?? shots[at + 1] ?? shots[at - 1]) : undefined
  const working = state === 'work'
  const full = shots.length >= SHOTS_MAX
  const take = () => void takePicture(wid, d.id).then((id) => id && setPicked(id))
  if (!shots.length && !may) return null
  return (
    <section className={styles.shots} data-wide={wide || undefined} aria-label="how it looked">
      <div className={styles.head}>
        <h2 className={styles.name}>{wide ? d.title : 'How it looked'}</h2>
        {wide && (
          <Button link href={d.url} away>
            {linkHost(d.url)}
          </Button>
        )}
        {may && (
          <ButtonGroup className={styles.tools} label="its pictures">
            <Button tone={shots.length ? undefined : 'main'} working={working} disabled={full} onClick={take} title={full ? `${SHOTS_MAX} are kept: delete one first` : 'the page as it looks now'}>
              {shots.length ? 'take it again' : 'take its picture'}
            </Button>
            {typeof state !== 'object' && <Button pressed={own} disabled={full || working} onClick={() => setOwn((o) => !o)} title="a screenshot of yours, as its picture today">
              use my own
            </Button>}
          </ButtonGroup>
        )}
      </div>
      {typeof state === 'object' && !own && (
        <Failed says={state.why}>
          <Button onClick={() => setOwn(true)}>use my own</Button>
          {!state.refused && <Button onClick={take}>try again</Button>}
        </Failed>
      )}
      {own && may && <Own d={d} onDone={(id) => (setOwn(false), id && setPicked(id))} />}
      {full && may && <p className={styles.note}>{SHOTS_MAX} are kept here: delete one to take another.</p>}
      {error ? (
        <Failed says="Its pictures couldn’t be read. Reload the page to try again." />
      ) : isLoading && d.shot ? (
        <Soft label="its pictures" lines={2} />
      ) : !shown ? (
        !own && typeof state !== 'object' && <p className={styles.note}>{working ? 'The page is opened, read through once and drawn: some seconds.' : 'A picture of the whole page as it looks today, kept here with its day, to see what changes.'}</p>
      ) : (
        <>
          <ButtonGroup className={styles.days} label="days">
            {shots.map((s) => (
              <Button key={s.id} pressed={s.id === shown.id} onClick={() => setPicked(s.id)}>
                {days.get(s.id)}
              </Button>
            ))}
          </ButtonGroup>
          <div className={styles.head}>
            <p className={styles.said}>
              {shown.by === 'person' ? 'A picture put by' : 'Taken by'} {shown.uid === myUid() ? 'you' : shown.name || 'someone'}
              {shown.covered && ', with the site’s cookie box over it'}
            </p>
            <ButtonGroup className={styles.tools} label={`the picture of ${days.get(shown.id)}`}>
              {shots.length > 1 && (
                <Button pressed={two} onClick={() => setTwo((t) => !t)} title="an earlier day beside it, and what changed">
                  two days
                </Button>
              )}
              {canPin(d) && (
                <Button title="then press the spot" onClick={() => startPinning(d.id)} disabled={two}>
                  comment on a spot
                </Button>
              )}
              {may && !two && (
                <Button tone="danger" onClick={() => setDeleting(true)}>
                  delete this picture
                </Button>
              )}
            </ButtonGroup>
          </div>
          {beside ? (
            <>
              <Changes key={`${beside.id}:${shown.id}`} d={d} a={beside.at < shown.at ? beside : shown} b={beside.at < shown.at ? shown : beside} />
              <div className={styles.two}>
                <div className={styles.column}>
                  <Select ariaLabel="the day beside it" value={beside.id} onChange={setEarlier} options={shots.filter((s) => s.id !== shown.id).map((s) => ({ value: s.id, label: days.get(s.id)! }))} />
                  <Picture d={d} s={beside} day={days.get(beside.id)!} />
                </div>
                <div className={styles.column}>
                  <p className={styles.day}>{days.get(shown.id)}</p>
                  <Picture d={d} s={shown} day={days.get(shown.id)!} />
                </div>
              </div>
            </>
          ) : (
            <Picture d={d} s={shown} day={days.get(shown.id)!} pins />
          )}
        </>
      )}
      {deleting && shown && (
        <HazardConfirm
          title={`delete the picture of ${days.get(shown.id)}?`}
          context={d.title}
          lines={['It can’t be brought back, and its comments lose what they are on.']}
          confirm="delete it"
          onCancel={() => setDeleting(false)}
          onConfirm={() => {
            setDeleting(false)
            setPicked(null)
            deleteShot(wid, d.id, shown.id).catch((e: Error) => useHistory.getState().say(e.message))
          }}
        />
      )}
    </section>
  )
}

// One day whole, at the column's width; its place kept while it comes.
function Picture({ d, s, day, pins }: { d: WithId<Doc>; s: OneShot; day: string; pins?: boolean }) {
  const url = useFileUrl(s.path)
  if (url === false) return <p className={styles.note}>This picture couldn’t be read.</p>
  return (
    <div className={styles.picture} style={{ aspectRatio: `${s.width} / ${s.height}` }} data-coming={!url || undefined}>
      {url && <img src={url} alt={`${d.title}, ${day}`} draggable={false} />}
      {pins && <PinLayer d={shotPicture(d, s)} />}
    </div>
  )
}

// What the page said then and says now (model/shots.ts): not its pixels, which all move when one line is added.
function Changes({ d, a, b }: { d: WithId<Doc>; a: OneShot; b: OneShot }) {
  const { wid } = useWs()
  const [said, setSaid] = useState<ReturnType<typeof wordsChanged> | 'none' | 'failed' | null>(null)
  const [all, setAll] = useState(false)
  useEffect(() => {
    let gone = false
    Promise.all([a, b].map((s) => readShotWords(wid, d.id, s.id))).then(
      ([was, now]) => gone || setSaid(was && now ? wordsChanged(was, now) : 'none'),
      () => gone || setSaid('failed'),
    )
    return () => void (gone = true)
  }, [wid, d.id, a, b])
  if (!said) return (
    <p className={styles.note}>
      <Spinner /> what changed
    </p>
  )
  if (said === 'failed') return <Failed says="What the page said couldn’t be read." />
  if (said === 'none') return <p className={styles.note}>A picture someone put has no words kept, so only the two pictures can be compared.</p>
  if (!said.length) return <p className={styles.note}>Its words are the same on both days.</p>
  return (
    <div className={styles.changes}>
      <p className={styles.day}>{plural(said.length, 'line')} changed</p>
      <ul>
        {(all ? said : said.slice(0, CHANGES_SHOWN)).map((c, i) => (
          <li key={i}>
            {c.was && (
              <del>
                <span className={styles.only}>was: </span>
                {c.was}
              </del>
            )}
            {c.now && (
              <ins>
                <span className={styles.only}>now: </span>
                {c.now}
              </ins>
            )}
          </li>
        ))}
      </ul>
      {!all && said.length > CHANGES_SHOWN && (
        <Button link onClick={() => setAll(true)}>
          all {said.length}
        </Button>
      )}
    </div>
  )
}

// A screenshot of one's own as the link's picture today: pasted here, or chosen.
function Own({ d, onDone }: { d: WithId<Doc>; onDone: (shot?: string) => void }) {
  const { wid } = useWs()
  const state = useShooting((s) => s.at[d.id])
  const box = useRef<HTMLDivElement>(null)
  const input = useRef<HTMLInputElement>(null)
  useEffect(() => {
    forgetShooting(d.id)
    box.current?.focus({ preventScroll: true })
  }, [d.id])
  const put = (file: File | undefined) => file && void putPicture(wid, d.id, async () => (await fileFactsCode.load()).shotOf(file)).then((id) => id && onDone(id))
  return (
    <div
      ref={box}
      className={styles.own}
      tabIndex={0}
      role="group"
      aria-label="Paste a screenshot of the page, or choose a file"
      onPointerDown={(e) => e.stopPropagation()}
      onKeyDown={(e) => e.key === 'Escape' && (e.stopPropagation(), onDone())}
      onPaste={(e) => {
        const file = [...e.clipboardData.files].find((f) => f.type.startsWith('image/'))
        // Its own: the canvas would make a picture of it there.
        e.stopPropagation()
        if (file) e.preventDefault()
        put(file)
      }}
    >
      <p className={styles.note}>Paste a screenshot of the page here, or choose a file.</p>
      {typeof state === 'object' && <Failed says={state.why} />}
      <ButtonGroup>
        <Button tone="main" working={state === 'work'} onClick={() => input.current?.click()}>
          choose a file
        </Button>
        <Button onClick={() => onDone()}>not now</Button>
      </ButtonGroup>
      <input /* kit-ok: the browser's own file chooser, never seen */ ref={input} type="file" accept="image/png,image/jpeg,image/webp" hidden onChange={(e) => (put(e.target.files?.[0]), (e.target.value = ''))} />
    </div>
  )
}

// On its piece: the light round it while one is taken; refused, why, and the way to put one's own.
export function ShotState({ d, onOwn }: { d: WithId<Doc>; onOwn: () => void }) {
  const state = useShooting((s) => s.at[d.id])
  if (state === 'work') return <Light state="work" wide />
  if (!state) return null
  return (
    <div className={styles.refused} onPointerDown={(e) => e.stopPropagation()}>
      <Failed says={state.why}>
        <Button onClick={() => (forgetShooting(d.id), onOwn())}>use my own</Button>
        <Button onClick={() => forgetShooting(d.id)}>not now</Button>
      </Failed>
    </div>
  )
}
