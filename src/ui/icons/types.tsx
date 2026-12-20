// A card type's sign (D-499, redrawn in "Çizgi" by D-530): one drawn set in the icon catalog's look (D-528: the 20
// grid, square ends and corners, the line `--icon-stroke` at every size), shown on a type's small card in the `+` menu
// and the card types window, never on a card's badge. A type names its sign (model/ownTypes.ts TYPE_ICONS); the
// Founder bundle's six use people, warn, flag, bulb, box and stack. Drawn at .demo/bundles/ §D, picked by the user.
// A record by name, so it is its own file: the card types window, a part, takes it with the `+` menu's squares.
import type { TypeIconName } from '../../model/ownTypes'
import { draw } from './Icon'

// A circle as a path (the frame draws paths): two half arcs from its left.
const o = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`

const SIGNS: Record<TypeIconName, string> = {
  coin: 'M4 5h12v3.5H4zM4 8.5h12V12H4zM4 12h12v3.5H4z',
  scale: 'M10 3v14M5 17h10M4 6h12M4 6l-2 5h4zM16 6l-2 5h4z',
  flag: 'M5 18V3M5 3h10l-2 4 2 4H5',
  warn: 'M10 3 2 17h16zM10 8v4M10 14v1.2',
  box: 'M3 6 10 3l7 3v8l-7 3-7-3zM3 6l7 3 7-3M10 9v8',
  truck: `M2 5h9v8H2zM11 8h4l3 3v2h-7${o(5.5, 14.5, 1.5)}${o(14.5, 14.5, 1.5)}`,
  people: `${o(7.5, 7, 2.7)}M2.5 17v-1a5 5 0 0 1 10 0v1${o(14, 7.5, 2)}M14.5 12a3.5 3.5 0 0 1 3.5 3.5V17`,
  building: 'M3 17V4h8v13M11 8h6v9M2 17h16M6 7h2M6 10h2M6 13h2M13.5 11h1.5M13.5 14h1.5',
  chart: 'M3 3v14h14M6 13l3.5-4 3 2.5L17 6',
  target: `${o(10, 10, 7)}${o(10, 10, 3.5)}M9.5 9.5h1v1h-1z`,
  beaker: 'M7.5 3h5M8.5 3v5L3.5 17h13l-5-9V3M6 13h8',
  calendar: 'M3 4.5h14V17H3zM3 8.5h14M6.5 2.5V6M13.5 2.5V6',
  bolt: 'M11 2 4 11h5.5l-1 7 7-9H10z',
  leaf: 'M4 16C4 8 9 4 17 3.5c0 7.5-4.5 12.5-13 12.5zM4 16l6-6',
  key: `${o(6.5, 13.5, 3.5)}M9 11l8-8M14 6l2.5 2.5M12 8l1.8 1.8`,
  shield: 'M10 2.5 16.5 5v5c0 3.8-2.7 6.4-6.5 7.5C6.2 16.4 3.5 13.8 3.5 10V5z',
  pin: `M10 18s-5.5-5-5.5-9.5a5.5 5.5 0 0 1 11 0C15.5 13 10 18 10 18z${o(10, 8.5, 2)}`,
  chat: 'M3 4h14v9H8l-5 4z',
  star: 'M10 2.5l2.2 4.6 5 .7-3.6 3.5.9 5L10 13.9l-4.5 2.4.9-5-3.6-3.5 5-.7z',
  puzzle: 'M3 7h3.5a1.8 1.8 0 1 1 3.6 0H14v3.3a1.8 1.8 0 1 1 0 3.6V17H3z',
  bulb: 'M7.5 15h5M8.5 17.5h3M10 2.5a5 5 0 0 0-3 9c.5.4.8 1 .8 1.7V15h4.4v-1.8c0-.7.3-1.3.8-1.7a5 5 0 0 0-3-9z',
  stack: 'M10 3 2 6.5 10 10l8-3.5zM2 10l8 3.5 8-3.5M2 13.5 10 17l8-3.5',
}

// A type's sign by its name; one not in the set is the star.
export const TypeIcon = ({ name }: { name: string }) => draw(SIGNS[name as TypeIconName] ?? SIGNS.star)
