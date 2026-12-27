// A field's looks on a card's face (card-types.md §4.2, D-538 step 1.5), and which a field of a kind may take in each
// place. Its own module, read by the type model, the cleaner and the ops alike, with nothing of theirs.
// A field's look on the face: `row` its label and value
// (`impact high`, the default), `word` its value alone (`planned`), `chip` its value(s) in small boxes, `lamp` a dot
// before its value, `text` its value alone over up to two lines, `bar` a choice as cells, lit up to its value's place.
export const FACE_LOOKS = ['row', 'word', 'chip', 'lamp', 'text', 'bar'] as const
export type FaceLook = (typeof FACE_LOOKS)[number]
// The looks a field of a kind may take in a place of the face (§4.2): by the badge a word, a lamp or a chip; a row
// anything that fits its kind; at the foot, a small fact, its label and value or its value alone. The first is its
// default. A bar needs places to fill, so only a choice's; long text is never one word.
const LOOKS_AT: Record<'head' | 'face' | 'foot', readonly FaceLook[]> = { head: ['word', 'lamp', 'chip'], face: ['row', 'word', 'chip', 'lamp', 'text', 'bar'], foot: ['row', 'word'] }
const LOOKS_OF_KIND: Record<string, readonly FaceLook[]> = { text: ['row', 'word', 'chip', 'text'], long: ['row', 'text'], number: ['row', 'word'], money: ['row', 'word'], date: ['row', 'word'], link: ['row', 'word'], choice: ['row', 'word', 'chip', 'lamp', 'bar'], choices: ['row', 'word', 'chip'] }
export const looksFor = (kind: string, place: string): readonly FaceLook[] => (place === 'head' || place === 'face' || place === 'foot' ? LOOKS_AT[place].filter((l) => (LOOKS_OF_KIND[kind] ?? LOOKS_OF_KIND.text).includes(l)) : [])
