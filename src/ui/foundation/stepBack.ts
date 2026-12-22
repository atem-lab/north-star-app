// The island steps back while you work (D-534, docs/specs/island.md §1): up while the pointer moves over what it's
// over, then gone once it has rested away from the foot a moment; up again as the pointer moves, nears the foot, comes
// to the island or the keyboard reaches it. Up all along while it's pointed at, its drawer or a setup is open, or the
// pointer is inside a frame (a live site: its moves don't reach us, so nothing could bring it back). Said by
// `data-away` on the island; its look is the island's CSS.
import { useEffect, type RefObject } from 'react'
import { ISLAND } from './feel'

export function useStepBack(el: RefObject<HTMLElement | null>, on: boolean, stays: (el: HTMLElement) => boolean) {
  useEffect(() => {
    const me = el.current
    const host = me?.offsetParent as HTMLElement | null
    if (!on || !me || !host) return
    let t: ReturnType<typeof setTimeout> | undefined
    const up = () => (clearTimeout(t), me.removeAttribute('data-away'))
    const later = () => {
      clearTimeout(t)
      t = setTimeout(() => {
        if (!me.matches(':hover, :focus-within') && !stays(me)) me.setAttribute('data-away', '')
      }, ISLAND.stayMs)
    }
    const moved = (e: PointerEvent) => {
      up()
      if (host.getBoundingClientRect().bottom - e.clientY > ISLAND.nearPx) later()
    }
    // Into a frame (a live site) or out of the page: up, and no timer.
    const out = (e: PointerEvent) => {
      if (!e.relatedTarget || (e.relatedTarget as Element).tagName === 'IFRAME') up()
    }
    host.addEventListener('pointermove', moved)
    host.addEventListener('pointerdown', up)
    host.addEventListener('pointerout', out)
    me.addEventListener('focusin', up)
    later()
    return () => {
      clearTimeout(t)
      me.removeAttribute('data-away')
      host.removeEventListener('pointermove', moved)
      host.removeEventListener('pointerdown', up)
      host.removeEventListener('pointerout', out)
      me.removeEventListener('focusin', up)
    }
  }, [el, on, stays])
}
