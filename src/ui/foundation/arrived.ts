// Whether what a component shows now was waited for while it was on screen (D-453, docs/specs/waiting.md): true once
// `loading` has been true and is no longer. What arrives that way comes into focus (Enter.module.css `focus`); what was
// already there when the component came is simply shown, so nothing blurs in on every visit.
import { useRef } from 'react'

export function useArrived(loading: boolean): boolean {
  const waited = useRef(loading)
  if (loading) waited.current = true
  return waited.current && !loading
}
