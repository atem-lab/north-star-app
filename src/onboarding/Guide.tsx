// The `?` guide (D-315, onboarding.md §4.6): every note again, as a book. A Window with its paper head down the left
// side (D-491): the find field and the pages under the title (start here, each area, every shortcut); the page beside
// it in the body. A note is a card (its state, its title, its first line, its area and pages); a press plays it in the
// player at the top right (`onPlay`). Start here replays the welcome and what's new and lists what isn't seen yet;
// `tips as I go` switches the lessons' chips off. Typing finds notes and keys. Escape or `×` closes it; the coach gives
// the focus back. A part (guide.parts.ts): fetched the first time `?` is pressed; its state is guideState.ts.
import { useMemo, useState } from 'react'
import { AREA_NAME, guideModel, type GuideModel, type Note } from './guideModel'
import type { KeyRow } from './keys'
import type { Role } from './lessons'
import { useProgress } from './progress'
import styles from './Guide.module.css'
import { Label } from '../ui/primitives/Label'
import { Checkbox } from '../ui/primitives/Checkbox'
import { Field } from '../ui/primitives/Field'
import { Window } from '../ui/patterns/Window'
import { SideList } from '../ui/patterns/SideList'
import { PieceCard } from '../ui/patterns/PieceCard'

type Props = {
  onClose: () => void
  onPlay: (lessonId: string) => void
  // This person's role here, to list only their notes (none: every note; the workspaces page).
  role?: Role | null
}

// `whats-new` and `welcome` are what start here plays: the coach knows both (welcome is a lesson; what's new its own).
const WHATS_NEW = 'whats-new'

// Keys pressed anywhere in the guide stay in it (the canvas's and the app's own never hear them), except `?`, which the
// coach hears to close it.
const keepKeys = (e: React.KeyboardEvent) => void (e.key !== '?' && e.stopPropagation())

function useModel(role: Role | null): GuideModel {
  const seen = useProgress((s) => s.seen)
  const armed = useProgress((s) => s.armed)
  const welcome = useProgress((s) => s.welcome)
  return useMemo(() => guideModel({ seen, armed, welcome }, role), [seen, armed, welcome, role])
}

type Page = 'start' | 'keys' | 'found' | string

const pagesWord = (n: number) => `${n} ${n === 1 ? 'page' : 'pages'}`
const unticked = (line: string) => line.replace(/`/g, '')

export function Guide({ onClose, onPlay, role = null }: Props) {
  const model = useModel(role)
  const [page, setPage] = useState<Page>('start')
  const [query, setQuery] = useState('')
  const q = query.trim().toLowerCase()
  const shown: Page = q ? 'found' : page
  const unseen = model.total - model.seen
  const area = model.areas.find((a) => a.area === shown)
  const notSeen = model.areas.flatMap((a) => a.notes.filter((n) => !n.seen))
  const nav = (
    <>
      <div className={styles.search}>
        <Field look="well" value={query} onChange={setQuery} placeholder="find a note or a key" label="Find a note or a key" />
      </div>
      <SideList<Page>
        label="Guide"
        on="paper"
        current={shown}
        onPick={(id) => {
          setQuery('')
          setPage(id)
        }}
        groups={[
          { name: 'start', items: [{ id: 'start', label: 'start here', note: unseen ? `${unseen} not seen yet` : undefined }] },
          { name: 'areas', items: model.areas.map((a) => ({ id: a.area, label: a.name, note: a.isNew ? 'new' : a.seen < a.notes.length ? `${a.notes.length - a.seen} not seen` : undefined })) },
          { name: 'keys', items: [{ id: 'keys', label: 'every shortcut', note: `${model.keys.length} keys` }] },
        ]}
      />
    </>
  )
  return (
    <Window title="Guide" head="side" nav={nav} onClose={onClose} flush focus={false} className={styles.book} label="Guide: every note again" data-coach>
      <div className={styles.page} key={shown} onKeyDown={keepKeys}>
        {shown === 'start' && (
          <>
            <Head title="Start here" about={unseen ? `You've seen ${model.seen} of the ${model.total} notes. Each one offers itself where it belongs; play one again any time.` : 'Every note seen. Play one again any time.'} />
            <div className={styles.cards} data-big>
              {model.start.map((st) => (
                <NoteCard key={st.id} title={st.title} line={st.line} fresh={st.isNew} seen={st.seen} foot={st.off ? 'nothing new yet' : 'play'} onPlay={() => !st.off && onPlay(st.id === 'welcome' ? 'welcome' : WHATS_NEW)} />
              ))}
            </div>
            {notSeen.length > 0 && (
              <>
                <Label face="control" className={styles.group}>
                  not seen yet
                </Label>
                <Notes notes={notSeen.slice(0, 6)} onPlay={onPlay} where />
              </>
            )}
            <TipsBox />
          </>
        )}
        {area && (
          <>
            <Head title={area.name.charAt(0).toUpperCase() + area.name.slice(1)} about={`${area.notes.length} ${area.notes.length === 1 ? 'note' : 'notes'}${area.seen < area.notes.length ? `, ${area.notes.length - area.seen} not seen yet` : ', all seen'}.`} />
            <Notes notes={area.notes} onPlay={onPlay} />
          </>
        )}
        {shown === 'keys' && (
          <>
            <Head title="Every shortcut" about="As this computer writes them." />
            <Keys rows={model.keys} />
          </>
        )}
        {shown === 'found' && (
          <>
            <Head title={`“${query.trim()}”`} about="Notes and keys with it." />
            <Notes notes={model.areas.flatMap((a) => a.notes).filter((n) => (n.title + ' ' + n.body).toLowerCase().includes(q))} onPlay={onPlay} />
            <Keys rows={model.keys.filter((k) => (k.keys + ' ' + k.what).toLowerCase().includes(q))} />
          </>
        )}
      </div>
    </Window>
  )
}

// Tips as I go: off, no lesson waits in the corner by itself; resting on a thing and `?` still offer every one.
function TipsBox() {
  const tipsOff = useProgress((s) => s.tipsOff)
  const setTipsOff = useProgress((s) => s.setTipsOff)
  return <Checkbox checked={!tipsOff} onChange={(on) => setTipsOff(!on)} label="tips as I go" />
}

function Head({ title, about }: { title: string; about: string }) {
  return (
    <header className={styles.head}>
      <h3 className={styles.title}>{title}</h3>
      <p className={styles.about}>{about}</p>
    </header>
  )
}

// Notes as cards; `where` puts each one's area in its foot (Start here's list, from every area).
function Notes({ notes, onPlay, where }: { notes: readonly Note[]; onPlay: (id: string) => void; where?: boolean }) {
  return (
    <div className={styles.cards}>
      {notes.map((n) => (
        <NoteCard key={n.id} title={n.title} line={unticked(n.line)} fresh={n.isNew} seen={where ? false : n.seen} foot={where ? `${AREA_NAME[n.area]} · ${pagesWord(n.pages)}` : pagesWord(n.pages)} onPlay={() => onPlay(n.id)} />
      ))}
    </div>
  )
}

// A note as a card: the whole of it plays the note.
function NoteCard({ title, line, fresh, seen, foot, onPlay }: { title: string; line: string; fresh: boolean; seen: boolean; foot: string; onPlay: () => void }) {
  return (
    <PieceCard as="button" bare onOpen={onPlay} className={styles.card} data-fresh={fresh || undefined}>
      <span className={styles.state}>
        <i className={styles.dot} data-on={!seen || undefined} aria-hidden />
        <Label face="control">{fresh ? 'new' : seen ? 'seen' : 'not seen'}</Label>
      </span>
      <span className={styles.cardTitle}>{title}</span>
      <span className={styles.line}>{line}</span>
      <span className={styles.foot}>{foot}</span>
    </PieceCard>
  )
}

function Keys({ rows }: { rows: readonly KeyRow[] }) {
  if (!rows.length) return null
  return (
    <dl className={styles.keys}>
      {rows.map((k, i) => (
        <span key={i} className={styles.keyRow}>
          <kbd>{k.keys}</kbd>
          <span>{k.what}</span>
          <span className={styles.keyWhere}>{k.where ?? ''}</span>
        </span>
      ))}
    </dl>
  )
}
