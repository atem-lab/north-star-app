// The icon catalog's frame (D-528, icons.tsx): one 20 grid, square ends and corners, the line one width at every size.
// Apart from icons.tsx so the landing (firstLoad.tsx) takes it without the rest of the catalog.
import type { ReactNode } from 'react'

// Its line one width at every size (each path's `vectorEffect`), beside the text's baseline. Inline, not a stylesheet:
// the landing's sign-in draws one, and the first load has no room for a file more.
const LOOK = { flex: 'none', strokeWidth: 'var(--icon-stroke)', verticalAlign: '-0.15em' } as const
export function Icon({ children }: { children: ReactNode }) {
  return (
    <svg viewBox="0 0 20 20" width="1em" height="1em" style={LOOK} aria-hidden fill="none" stroke="currentColor" strokeLinecap="square" strokeLinejoin="miter">
      {children}
    </svg>
  )
}
// An icon from its outline and, when it has one, its filled part. Each icon is a function calling it, so a file takes
// only the icons it draws (a call at the top would keep every one in every file).
export const draw = (d: string, filled?: string) => (
  <Icon>
    {d && <path d={d} vectorEffect="non-scaling-stroke" />}
    {filled && <path d={filled} fill="currentColor" stroke="none" />}
  </Icon>
)
