// A card type's sign (D-499): one drawn set on a 24-unit grid, a 1.5 line with round ends, shown only on a type's
// small card in the `+` menu (TypeMark), never on a card's badge. A type names its sign (model/ownTypes.ts TYPE_ICONS);
// the Founder pack's six use people, warn, flag, bulb, box and stack. Picked from the set drawn at .demo/card-types/.

import type { ReactNode } from 'react'
import type { TypeIconName } from '../../model/ownTypes'

const PATHS: Record<TypeIconName, ReactNode> = {
  coin: <><circle cx="12" cy="12" r="8.5" /><path d="M14.5 9h-3.5a1.75 1.75 0 0 0 0 3.5h2a1.75 1.75 0 0 1 0 3.5H9.5M12 7.5v1.5M12 16v1.5" /></>,
  scale: <><path d="M12 4v16M7 20h10M5 7h14M5 7l-3 6a3 3 0 0 0 6 0zM19 7l-3 6a3 3 0 0 0 6 0z" /></>,
  flag: <><path d="M5 21V4M5 4h12l-2.5 4L17 12H5" /></>,
  warn: <><path d="M12 3.5 2.5 20h19zM12 10v4.5M12 17.2v.3" /></>,
  box: <><path d="M3.5 7.5 12 3.5l8.5 4v9L12 20.5l-8.5-4zM3.5 7.5 12 11.5l8.5-4M12 11.5v9" /></>,
  truck: <><path d="M2.5 6.5h11v9h-11zM13.5 9.5h4.5l3 3.5v2.5h-7.5" /><circle cx="6.5" cy="17.5" r="1.8" /><circle cx="17" cy="17.5" r="1.8" /></>,
  people: <><circle cx="9" cy="8" r="3.2" /><path d="M3 20a6 6 0 0 1 12 0" /><circle cx="17" cy="9" r="2.5" /><path d="M16 13.6A5 5 0 0 1 21 19" /></>,
  building: <><path d="M4 21V5.5L12 3v18M12 8.5h8V21M3 21h18M7.5 8h1.5M7.5 12h1.5M7.5 16h1.5M15.5 12h1.5M15.5 16h1.5" /></>,
  chart: <><path d="M4 4v16h16M7.5 15l4-4.5 3 3 5-6" /></>,
  target: <><circle cx="12" cy="12" r="8.5" /><circle cx="12" cy="12" r="4.5" /><circle cx="12" cy="12" r="1" /></>,
  beaker: <><path d="M9 3.5h6M10 3.5V9l-5.2 9.6A1.6 1.6 0 0 0 6.2 21h11.6a1.6 1.6 0 0 0 1.4-2.4L14 9V3.5M7.5 15h9" /></>,
  calendar: <><path d="M3.5 5.5h17v15h-17zM3.5 10h17M8 3v4M16 3v4" /></>,
  bolt: <><path d="M13 2.5 4.5 13.5H11l-1 8 8.5-11H12z" /></>,
  leaf: <><path d="M5 19.5C5 10 11 5 20 4.5c0 9-5.5 15-15 15zM5 19.5l7-7" /></>,
  key: <><circle cx="8" cy="15.5" r="4" /><path d="M11 12.5 20 3.5M16.5 7l3 3M14.5 9l2 2" /></>,
  shield: <><path d="M12 3 19.5 6v6c0 4.6-3.2 7.8-7.5 9-4.3-1.2-7.5-4.4-7.5-9V6z" /></>,
  pin: <><path d="M12 21s-6.5-6-6.5-11.5a6.5 6.5 0 0 1 13 0C18.5 15 12 21 12 21z" /><circle cx="12" cy="9.5" r="2.3" /></>,
  chat: <><path d="M4 5h16v11H9.5L4 20z" /></>,
  star: <><path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.8L12 16.8l-5.2 2.8 1-5.8-4.3-4.1 5.9-.8z" /></>,
  puzzle: <><path d="M4 8.5h4a2.2 2.2 0 1 1 4.4 0H16.5v4a2.2 2.2 0 1 1 0 4.4v3.6H4z" /></>,
  bulb: <><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3z" /></>,
  stack: <><path d="M12 3.5 2.5 8 12 12.5 21.5 8zM2.5 12 12 16.5 21.5 12M2.5 16 12 20.5 21.5 16" /></>,
}

export function TypeIcon({ name }: { name: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name as TypeIconName] ?? PATHS.star}
    </svg>
  )
}
