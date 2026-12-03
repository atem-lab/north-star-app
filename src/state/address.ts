// The router's address, for code that runs outside a component (a key handler on the window, a function called from
// anywhere) and so can't ask the router (D-455). In the app the router is the window's (BrowserRouter): the window's
// address is it. A demo stage has a router of its own (MemoryRouter: demo.html's address is the page's, not the
// stage's), and says its address here (`useOwnAddress`); reading the window's there read nothing, and a card's panel
// or a key in a focus acted as if no plane were in focus.
import { useLayoutEffect } from 'react'
import { useLocation } from 'react-router-dom'

let own: string | null = null

export const addressNow = () => new URLSearchParams(own ?? (typeof location === 'undefined' ? '' : location.search))
// The plane (or lens) in focus, `?focus=`.
export const focusNow = () => addressNow().get('focus')

// A router of its own (one on the page at a time: a demo stage) says its address while it's mounted.
export function useOwnAddress() {
  const { search } = useLocation()
  useLayoutEffect(() => {
    own = search
    return () => void (own = null)
  }, [search])
}
