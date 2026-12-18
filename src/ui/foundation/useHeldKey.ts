// A key held down to do something for as long as it's held (D-516: space, to see through the agent's box), never while
// something has the keyboard (a field, a button, a list: there the key is theirs). Let go of, or the window left: off.
import { useEffect, useRef } from 'react'
import { keysTaken } from './focus'

const PRESSES = 'button, a, summary, [role=button], [role=option], [role=menuitem], [role=tab], [role=radio], [role=checkbox]'

export function useHeldKey(code: string, on: boolean, held: (on: boolean) => void) {
  const say = useRef(held)
  say.current = held
  useEffect(() => {
    if (!on) return
    let down = false
    const off = () => {
      if (!down) return
      down = false
      say.current(false)
    }
    const press = (e: KeyboardEvent) => {
      if (e.code !== code || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey || e.defaultPrevented) return
      if (keysTaken(e.target) || (e.target as Element | null)?.closest?.(PRESSES)) return
      e.preventDefault()
      if (down) return
      down = true
      say.current(true)
    }
    const release = (e: KeyboardEvent) => void (e.code === code && off())
    window.addEventListener('keydown', press)
    window.addEventListener('keyup', release)
    window.addEventListener('blur', off)
    return () => {
      window.removeEventListener('keydown', press)
      window.removeEventListener('keyup', release)
      window.removeEventListener('blur', off)
      off()
    }
  }, [code, on])
}
