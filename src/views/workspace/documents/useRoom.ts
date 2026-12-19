// The room an element has, in its own px (no canvas zoom), followed as it changes: where a picture stands whole in it is
// worked out from this (Pins.tsx, Parts.tsx; D-521).
import { useLayoutEffect, useState, type RefObject } from 'react'

export function useRoom(ref: RefObject<HTMLElement | null>) {
  const [room, setRoom] = useState<{ w: number; h: number } | null>(null)
  useLayoutEffect(() => {
    const el = ref.current
    if (!el) return
    const look = () => setRoom({ w: el.offsetWidth, h: el.offsetHeight })
    const ro = new ResizeObserver(look)
    look()
    ro.observe(el)
    return () => ro.disconnect()
  }, [ref])
  return room
}
