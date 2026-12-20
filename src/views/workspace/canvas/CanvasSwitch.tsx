// The canvases at the spine's top (D-302, docs/specs/canvases.md; its look D-496 "Kapak"): the canvas shown as a cover
// (a picture of its pieces, the workspace's name over it and the canvas's under it). Wide: with more than one canvas, a
// tab says which of how many, arrows step to the one before and after and a bar a canvas goes to it; with one, the
// workspace's line instead and `+ canvas` for those who edit. Folded: the workspace's name and the canvas's (the
// workspace's alone with one canvas) written up the spine; resting on it shows the canvases beside the spine with the
// cover on top, a press keeps them. Either way a press opens the canvases' menu: the canvases in order (the one shown
// marked), then `new canvas`, rename, move up or down and delete for those who edit; typing a name nobody has offers it
// as a new canvas. Naming (new or rename) turns the same menu into its field. Delete asks in the hazard confirm.
import { MenuHead } from '../../../ui/patterns/MenuHead'
import { DeleteIcon, EditIcon, NextIcon, PlusIcon, PrevIcon } from '../../../ui/icons/icons'
import { memo, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { canvasPath } from '../../../app/paths'
import { useAuth } from '../../../data/auth'
import { addCanvas, canvasGoes, CANVAS_NAME_MAX, deleteCanvas, MAIN, moveCanvas, piecesOn, renameCanvas, type Canvas } from '../../../data/canvases'
import type { Piece } from '../../../data/model'
import type { WithId } from '../../../data/hooks'
import { canEditIn } from '../../../data/workspaces'
import { HazardConfirm } from '../../../ui/patterns/HazardConfirm'
import type { PromptEntry } from '../../../ui/foundation/promptModel'
import { PIECE_TONE } from '../../../ui/foundation/pieceTone'
import { learn } from '../../../onboarding/learn'
import { ContextMenu } from '../../../ui/patterns/ContextMenu'
import { Button } from '../../../ui/primitives/Button'
import { useWs, useWsNow } from './context'
import styles from './CanvasSwitch.module.css'
import { plural, cut } from '../../../model/words'
import { tokenPx } from '../../../styles/cssToken'
import { Label } from '../../../ui/primitives/Label'

type Mode = 'list' | 'new' | 'rename'
// How the menu came: pressed (it takes the keys, stays until a pick, a press outside or Escape) or rested on, folded
// (it leaves the keys where they are and goes once the pointer has left the name and it).
type Open = { at: [number, number]; mode: Mode; rested?: boolean }

// How long the pointer rests on the folded name before the canvases show, and how long they wait after it leaves.
const REST_MS = 300 // tokens-ok: as Resting's chip waits, a pass over the spine opens nothing
const LEAVE_MS = 250 // tokens-ok: long enough to cross the gap between the spine and the menu

// The canvas's pieces as boxes in their kind's colour, fitted in the cover: a canvas known by its shape.
const Picture = memo(function Picture({ pieces }: { pieces: WithId<Piece>[] }) {
  const box = useMemo(() => {
    if (!pieces.length) return null
    const x0 = Math.min(...pieces.map((p) => p.x)), y0 = Math.min(...pieces.map((p) => p.y))
    const x1 = Math.max(...pieces.map((p) => p.x + p.w)), y1 = Math.max(...pieces.map((p) => p.y + p.h))
    return { x0, y0, w: Math.max(1, x1 - x0), h: Math.max(1, y1 - y0) }
  }, [pieces])
  if (!box) return <span className={styles.empty}>Nothing on it yet</span>
  // A band on top of each, as a piece has: a fiftieth of the picture's height.
  const band = box.h / 50 // tokens-ok: the band's share of the picture, not a size
  return (
    <svg /* kit-ok: a picture, not an icon: a canvas's map */ className={styles.picture} viewBox={`${box.x0} ${box.y0} ${box.w} ${box.h}`} preserveAspectRatio="xMidYMid meet" aria-hidden>
      {pieces.map((p) => (
        <g key={p.id} style={{ ['--tone' as string]: PIECE_TONE[p.kind] }}>
          <rect className={styles.piece} x={p.x} y={p.y} width={p.w} height={p.h} />
          <rect className={styles.band} x={p.x} y={p.y} width={p.w} height={Math.min(band, p.h)} />
        </g>
      ))}
    </svg>
  )
})

export function CanvasCover({ narrow }: { narrow?: boolean }) {
  const { wid, workspace, canvas, canvases, pieces, spots } = useWs()
  const now = useWsNow()
  const { user } = useAuth()
  const editor = canEditIn(workspace, user?.id)
  const navigate = useNavigate()
  const [open, setOpen] = useState<Open | null>(null)
  const [deleting, setDeleting] = useState<Canvas | null>(null)
  const rest = useRef(0)
  const index = Math.max(0, canvases.findIndex((c) => c.id === canvas))
  const shown = canvases[index] ?? canvases[0]
  const several = canvases.length > 1
  const onIt = useMemo(() => piecesOn(shown.id, pieces, spots), [shown.id, pieces, spots])
  const go = (id: string) => id !== canvas && navigate(canvasPath(wid, id))
  const step = (by: number) => go(canvases[(index + by + canvases.length) % canvases.length].id)
  const close = () => (window.clearTimeout(rest.current), setOpen(null))
  const make = async (name: string) => {
    close()
    const id = await addCanvas(wid, name, now().canvases, user?.id)
    go(id)
  }
  const taken = (name: string) => canvases.some((c) => c.name.toLowerCase() === name.toLowerCase())
  // Beside the spine, level with what opened it.
  const beside = (el: Element): [number, number] => {
    const r = el.getBoundingClientRect()
    const spine = el.closest('nav')?.getBoundingClientRect().right ?? r.right
    return [spine + tokenPx('--space-2'), r.top]
  }
  const press = (el: Element, mode: Mode = 'list') => {
    if (open && !open.rested && open.mode === mode) return close()
    window.clearTimeout(rest.current)
    setOpen({ at: beside(el), mode })
    learn('crumb-open')
  }
  // Folded: resting on the name shows the canvases, unless something is being typed in (it would lose the keys).
  const typing = () => !!document.activeElement?.closest('input, textarea, [contenteditable="true"]')
  const restOn = (el: Element) => {
    window.clearTimeout(rest.current)
    if (open) return
    rest.current = window.setTimeout(() => !typing() && setOpen((o) => o ?? { at: beside(el), mode: 'list', rested: true }), REST_MS)
  }
  const leave = () => {
    window.clearTimeout(rest.current)
    if (open?.rested) rest.current = window.setTimeout(() => setOpen((o) => (o?.rested ? null : o)), LEAVE_MS)
  }

  const list: PromptEntry[] = [
    ...canvases.map((c, i) => ({
      key: c.id,
      label: c.name,
      current: c.id === canvas,
      // ⌥1–⌥9 go there from anywhere (MoveToCanvas' CanvasKeys).
      letter: i < 9 ? String(i + 1) : undefined,
      onSelect: () => void go(c.id),
    })),
    ...(editor
      ? [
          { key: 'rule', heading: '' },
          { key: 'new', label: 'new canvas', quick: true, icon: <PlusIcon />, letter: 'n', onSelect: () => (setOpen((o) => o && { ...o, mode: 'new', rested: false }), 'keep') },
          { key: 'rename', label: 'rename', quick: true, icon: <EditIcon />, letter: 'r', onSelect: () => (setOpen((o) => o && { ...o, mode: 'rename', rested: false }), 'keep') },
          ...(several && canvases[0].id !== shown.id ? [{ key: 'up', label: 'move it up', icon: <PrevIcon />, onSelect: () => void moveCanvas(wid, canvases, shown.id, -1) }] : []),
          ...(several && canvases[canvases.length - 1].id !== shown.id ? [{ key: 'down', label: 'move it down', icon: <NextIcon />, onSelect: () => void moveCanvas(wid, canvases, shown.id, 1) }] : []),
          // Not the first (`main`): every workspace has it (D-302's review).
          ...(several && shown.id !== MAIN ? [{ key: 'delete', label: 'delete', icon: <DeleteIcon />, letter: 'x', danger: true, onSelect: () => setDeleting(shown) }] : []),
        ]
      : []),
  ]
  // Typed: a name nobody has is a new canvas.
  const offerNew = (typed: string): PromptEntry[] =>
    editor && typed && !taken(typed) ? [{ key: 'make', label: `new canvas "${typed.slice(0, CANVAS_NAME_MAX)}"`, icon: <PlusIcon />, onSelect: () => void make(typed) }] : []
  const naming = (typed: string): PromptEntry[] =>
    !typed
      ? []
      : open?.mode === 'rename'
        ? [{ key: 'rename', label: `rename to "${typed.slice(0, CANVAS_NAME_MAX)}"`, icon: <EditIcon />, onSelect: () => void renameCanvas(wid, shown, typed) }]
        : [{ key: 'make', label: `make "${typed.slice(0, CANVAS_NAME_MAX)}"`, icon: <PlusIcon />, onSelect: () => void make(typed) }]

  const name = workspace.name
  const which = `Canvas ${index + 1} / ${canvases.length}`
  // The cover's words over its picture: the menu's head when folded (the cover isn't on the spine then).
  const words = (
    <>
      {several && <Label face="control" className={styles.tab}>{which}</Label>}
      <span className={styles.ws}>{name}</span>
      {several ? <span className={styles.cv}>{shown.name}</span> : workspace.description && <span className={styles.line}>{workspace.description}</span>}
    </>
  )
  const label = several ? `${name}, canvas ${shown.name}, ${index + 1} of ${canvases.length}. The canvases` : `${name}. The canvases`
  const goes = deleting ? canvasGoes(deleting.id, now()) : null
  return (
    <div className={styles.cover} data-narrow={narrow || undefined} onPointerLeave={narrow ? leave : undefined} onPointerEnter={narrow ? () => window.clearTimeout(rest.current) : undefined}>
      {narrow ? (
        <button /* kit-ok: the folded spine's names, written up it, opening the canvases */
          className={styles.up}
          data-learn="crumb"
          aria-haspopup="menu"
          aria-expanded={!!open}
          aria-label={label}
          onPointerEnter={(e) => restOn(e.currentTarget)}
          onClick={(e) => press(e.currentTarget)}
        >
          <span className={styles.upWs}>{name}</span>
          {several && <span className={styles.upCv}>{shown.name}</span>}
        </button>
      ) : (
        <>
          <button /* kit-ok: the cover itself, opening the canvases */
            className={styles.face}
            data-learn="crumb"
            aria-haspopup="menu"
            aria-expanded={!!open}
            aria-label={label}
            title="the canvases"
            onClick={(e) => press(e.currentTarget)}
          >
            <Picture pieces={onIt} />
            {words}
          </button>
          {several ? (
            <>
              <span className={styles.steps}>
                <Button icon size="sm" label="The canvas before" onClick={() => step(-1)}>
                  <PrevIcon />
                </Button>
                <Button icon size="sm" label="The canvas after" onClick={() => step(1)}>
                  <NextIcon />
                </Button>
              </span>
              <span className={styles.bars} role="group" aria-label="Canvases">
                {canvases.map((c) => (
                  <button /* kit-ok: a canvas as a bar under the cover, going to it */ key={c.id} className={styles.bar} aria-current={c.id === shown.id || undefined} aria-label={c.name} title={c.name} onClick={() => go(c.id)} />
                ))}
              </span>
            </>
          ) : (
            editor && (
              <Button size="sm" className={styles.add} title="another canvas" onClick={(e) => press(e.currentTarget.parentElement!, 'new')}>
                + canvas
              </Button>
            )
          )}
        </>
      )}
      {/* The menu floats over everything in the one positioner (ContextMenu's Popover, D-482). */}
      {open &&
        (open.mode === 'list' ? (
          <ContextMenu
            key="list"
            at={open.at}
            what="canvas"
            focus={!open.rested}
            head={
              narrow ? (
                <span className={styles.headCover}>
                  <Picture pieces={onIt} />
                  {words}
                </span>
              ) : (
                <MenuHead name={shown.name} meta={several ? `one of ${canvases.length} canvases` : 'the only canvas'} />
              )
            }
            items={list}
            onClose={close}
            prompt="find or name a canvas…"
            more={offerNew}
          />
        ) : (
          <ContextMenu
            key={open.mode}
            at={open.at}
            what="canvas"
            items={[]}
            onClose={close}
            head={<MenuHead name={open.mode === 'new' ? 'A new canvas' : `Rename "${shown.name}"`} />}
            line
            prompt="its name…"
            empty={`a name, up to ${CANVAS_NAME_MAX} letters`}
            more={naming}
          />
        ))}
      {deleting && goes && (
        <HazardConfirm
          title={`delete the canvas "${cut(deleting.name, 40)}"?`}
          lines={[
            goes.pieces.length ? `${plural(goes.pieces.length, 'piece')} on it ${goes.pieces.length === 1 ? 'goes' : 'go'}${goes.gone.length ? `, with ${plural(goes.gone.length, 'card')}` : ''}, and the text on it.` : 'Nothing is on it but its text.',
            ...(goes.stay.length ? [`${plural(goes.stay.length, 'card')} also on planes elsewhere ${goes.stay.length === 1 ? 'stays' : 'stay'} there.`] : []),
            // A piece also on another canvas stays there (D-302's session 3).
            ...(goes.kept.length ? [`${plural(goes.kept.length, 'piece')} also on other canvases ${goes.kept.length === 1 ? 'stays' : 'stay'} there.`] : []),
            'You can undo it.',
          ]}
          confirm="delete"
          onCancel={() => setDeleting(null)}
          onConfirm={() => {
            const d = deleting
            setDeleting(null)
            // Off it first when it's the one shown: to its neighbour.
            const all = now().canvases
            if (d.id === canvas) go(all.find((c) => c.id !== d.id)!.id)
            void deleteCanvas(wid, d.id, now())
          }}
        />
      )}
    </div>
  )
}
