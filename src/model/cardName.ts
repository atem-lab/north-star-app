// A card's name wherever it's written (D-358): its title, or `untitled <type>` while it has none. On the card's own
// face an empty card asks its question instead (`cardPlaceholder`, faint), so it reads as something to fill in.
import type { AnyType, Card } from './cards'
import { typeMap, typeWord } from './cardTypes'

export const cardName = (c: Pick<Card, 'title' | 'type'>) => c.title || `untitled ${typeWord(c.type)}`

// Each type's question, from its definition (D-499).
export const CARD_PLACEHOLDER = typeMap((t) => t.placeholder)
export const cardPlaceholder = (type: AnyType) => CARD_PLACEHOLDER[type]
