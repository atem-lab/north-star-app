// One state of one example, mounted fresh (D-324, gallery.md §2–§4): every outside-React store reset (realm.ts), its
// world and its workspace planted alone in Firebase in memory and the workspace opened as the app opens one
// (OpenWorkspace, D-494), a router, an error boundary of its own (an example that throws says so; the page goes on),
// then, once the workspace is whole, the state's `setup` and its held hover.
import { Component, useLayoutEffect, useRef, useState, type ReactNode } from 'react'
import { MemoryRouter } from 'react-router-dom'
import { OpenWorkspace } from '../views/workspace/canvas/OpenWorkspace'
import { tiny, workspace, WID } from '../demo/fixtures/tiny'
import { CAST_PEOPLE } from '../demo/fixtures/cast'
import { fresh } from '../demo/realm'
import { plantAnew } from '../memory/world'
import { specOf, type GalleryCtx, type State } from './example'
import styles from './Gallery.module.css'

const frames = (n: number) => new Promise<void>((r) => (n <= 0 ? r() : requestAnimationFrame(() => void frames(n - 1).then(r))))

function ctxOf(root: HTMLElement): GalleryCtx {
  const find = (sel: string) => root.querySelector<HTMLElement>(sel) ?? document.querySelector<HTMLElement>(sel)
  return {
    root,
    click: (sel) => {
      const el = find(sel)
      if (!el) return console.warn(`[gallery] click: nothing matches ${sel}`)
      const r = el.getBoundingClientRect()
      const at = { bubbles: true, cancelable: true, composed: true, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, view: window }
      el.dispatchEvent(new PointerEvent('pointerdown', { ...at, pointerId: 1, pointerType: 'mouse', isPrimary: true, buttons: 1 }))
      el.dispatchEvent(new MouseEvent('mousedown', { ...at, buttons: 1 }))
      el.dispatchEvent(new PointerEvent('pointerup', { ...at, pointerId: 1, pointerType: 'mouse', isPrimary: true }))
      el.dispatchEvent(new MouseEvent('mouseup', at))
      el.dispatchEvent(new MouseEvent('click', at))
    },
    key: (key, sel) => {
      const el = (sel ? find(sel) : null) ?? (document.activeElement as HTMLElement | null) ?? document.body
      el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }))
      el.dispatchEvent(new KeyboardEvent('keyup', { key, bubbles: true, cancelable: true }))
    },
    type: (text, sel) => {
      const el = ((sel ? find(sel) : null) ?? document.activeElement) as HTMLInputElement | HTMLTextAreaElement | null
      if (!el || !('value' in el)) return console.warn('[gallery] type: no field')
      const proto = el instanceof HTMLTextAreaElement ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype
      Object.getOwnPropertyDescriptor(proto, 'value')!.set!.call(el, el.value + text)
      el.dispatchEvent(new Event('input', { bubbles: true }))
    },
    wait: (ms) => new Promise((r) => setTimeout(r, ms)),
  }
}

// The outside-React stores reset once the example before is gone (after the commit that took it away, never while
// drawing: a store it still listened to would be changed mid-render), then the example drawn.
export function Mount(props: { state: State; onError: (message: string | null) => void }) {
  // Null until planted; then whether the example is drawn in an opened workspace (its fixture, or tiny), or bare.
  const [opens, setOpens] = useState<boolean | null>(null)
  useLayoutEffect(() => {
    fresh()
    // What the state says is there and its workspace, alone in Firebase in memory (D-494).
    const spec = specOf(props.state)
    const world = spec.world?.() ?? {}
    const opens = !spec.bare
    const own = opens ? [structuredClone(spec.fixture ?? { ...tiny, wid: WID, workspace })] : []
    plantAnew({ people: CAST_PEOPLE, ...world, workspaces: [...(world.workspaces ?? []), ...own] })
    setOpens(opens)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])
  return opens === null ? null : <Example {...props} opens={opens} />
}

function Example({ state, onError, opens }: { state: State; onError: (message: string | null) => void; opens: boolean }) {
  const spec = specOf(state)
  return (
    <Boundary onError={onError}>
      <MemoryRouter initialEntries={[spec.route ?? `/workspaces/${spec.fixture?.wid ?? WID}`]}>
        {opens ? <OpenWorkspace wid={spec.fixture?.wid ?? WID}>{({ whole }) => whole && <Shown state={state} onError={onError} />}</OpenWorkspace> : <Shown state={state} onError={onError} />}
      </MemoryRouter>
    </Boundary>
  )
}

// The example drawn (in its opened workspace, if it has one), then its setup run and its hover held.
function Shown({ state, onError }: { state: State; onError: (message: string | null) => void }) {
  const spec = specOf(state)
  const box = useRef<HTMLDivElement>(null)

  useLayoutEffect(() => {
    let gone = false
    onError(null)
    void (async () => {
      await frames(2)
      if (gone || !box.current) return
      try {
        await spec.setup?.(ctxOf(box.current))
      } catch (e) {
        onError(`setup: ${e instanceof Error ? e.message : String(e)}`)
      }
      await frames(1)
      if (gone || !spec.hover) return
      document.querySelectorAll(spec.hover).forEach((el) => el.setAttribute('data-demo-hover', ''))
    })()
    return () => {
      gone = true
      document.querySelectorAll('[data-demo-hover]').forEach((el) => el.removeAttribute('data-demo-hover'))
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const size = spec.size
  const style = size === 'full' ? { width: '100%', height: '100%' } : size ? { width: size[0], height: size[1] } : undefined
  return (
    <div ref={box} className={styles.example} data-size={size === 'full' ? 'full' : size ? 'fixed' : 'auto'} style={style}>
      {spec.render()}
    </div>
  )
}

class Boundary extends Component<{ onError: (message: string) => void; children: ReactNode }, { failed: string | null }> {
  state = { failed: null as string | null }
  static getDerivedStateFromError(e: unknown) {
    return { failed: e instanceof Error ? e.message : String(e) }
  }
  componentDidCatch(e: unknown) {
    this.props.onError(e instanceof Error ? e.message : String(e))
  }
  render() {
    return this.state.failed ? <p className={styles.failed}>this example threw: {this.state.failed}</p> : this.props.children
  }
}
