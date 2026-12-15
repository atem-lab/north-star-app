// Whether an element is on the screen, or near it (a screen's height above and below): for what is worth listening
// to only while it can be seen (the workspaces page's "here now", docs/specs/glance.md §3.4). Off until the browser
// first says where it is (so nothing starts and stops at once); a browser without IntersectionObserver has it on.
import { useEffect, useState, type RefObject } from 'react'

export function useOnScreen(ref: RefObject<Element | null>): boolean {
  const [on, setOn] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') return setOn(true)
    const seen = new IntersectionObserver(([e]) => setOn(e.isIntersecting), { rootMargin: '100% 0px' })
    seen.observe(el)
    return () => seen.disconnect()
  }, [ref])
  return on
}
