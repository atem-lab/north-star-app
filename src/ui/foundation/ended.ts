// How a piece of work ended, for the control that started it (D-453, docs/specs/waiting.md): `<Button ended={ended}>`
// closes the light into a ring. One that went well is shown a moment and forgotten; one that did not stays until the
// next try (`end()` with nothing, when it starts again) or until the component goes.
import { useCallback, useEffect, useRef, useState } from 'react'

export type Ended = 'well' | 'ill' | undefined

// How long a green ring is held. A notice's time is longer: this is a glance, not a sentence.
const HELD_MS = 1600 // tokens-ok: how long an ending is seen, not a design value

export function useEnded(): [Ended, (how?: Ended) => void] {
  const [ended, setEnded] = useState<Ended>()
  const timer = useRef(0)
  const end = useCallback((how?: Ended) => {
    window.clearTimeout(timer.current)
    setEnded(how)
    if (how === 'well') timer.current = window.setTimeout(() => setEnded(undefined), HELD_MS)
  }, [])
  useEffect(() => () => window.clearTimeout(timer.current), [])
  return [ended, end]
}
