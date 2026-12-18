// A phone (D-511): where the HUD is a bar at the foot instead of the mark and corner (the workspaces page, Hud.tsx) or
// the spine down the left (a workspace, Spine.tsx). The same width as the CSS's `max-width: 640px`.
import { useEffect, useState } from 'react'

const PHONE = '(max-width: 640px)' // tokens-ok: the app's phone width, as the CSS's `max-width: 640px`

// Asked once, outside a component.
export const isPhone = () => typeof window !== 'undefined' && window.matchMedia(PHONE).matches

export function usePhone() {
  const [phone, setPhone] = useState(isPhone)
  useEffect(() => {
    const q = window.matchMedia(PHONE)
    const on = () => setPhone(q.matches)
    q.addEventListener('change', on)
    return () => q.removeEventListener('change', on)
  }, [])
  return phone
}
