import { example } from '../../../gallery/example'
import { onCanvas, P } from '../../../gallery/canvas'
import { HOLDER, PACKAGE, withHolder, withMatch, withPackage, withParts } from '../../../gallery/panels'
import { useCanvasView } from '../canvas/viewStore'

const scroll = (to: string) => async () => {
  await new Promise((r) => setTimeout(r, 500))
  const panel = document.querySelector<HTMLElement>('[data-learn="card-panel"]')
  const head = [...(panel?.querySelectorAll<HTMLElement>('h3') ?? [])].find((h) => h.textContent?.toLowerCase().includes(to))
  head?.scrollIntoView({ block: 'start' })
}

export default example({
  name: 'Card panel parts',
  place: 'panels/cards',
  file: 'src/views/workspace/panels/CardPanelKinds.tsx',
  note: 'the kind-specific sections of a card’s panel: a competitor’s profile and features, a feature’s parts, criteria, what backs it, matched by, packages',
  states: {
    'competitor profile': onCanvas({ only: [P.product], focus: P.product, card: 'k-shef' }),
    'competitor features: one open': onCanvas({
      only: [P.product], focus: P.product, card: 'k-shef',
      then: async (c) => { useCanvasView.setState({ cfOpen: 's-1' }); void c; await scroll('what they offer')() },
    }),
    'feature: criteria': onCanvas({ only: [P.product], focus: P.product, card: 'f-pickup', then: scroll('judged') }),
    'feature: rests on': onCanvas({ only: [P.product], focus: P.product, card: 'f-pickup', then: scroll('what backs it') }),
    'feature: parts': onCanvas({ only: [P.product], focus: P.product, change: withParts, card: 'f-pickup', then: scroll('made of') }),
    'part: its parent': onCanvas({ only: [P.product], focus: P.product, change: withParts, card: 'f-cutoff' }),
    'feature: matched by': onCanvas({ only: [P.product], focus: P.product, change: withMatch, card: 'f-pickup', then: scroll('tied to') }),
    'member: in package': onCanvas({ only: [P.product], focus: P.product, change: withPackage, card: 'f-qr', note: `in ${PACKAGE.title} ↑` }),
    'member: in a made type’s card': onCanvas({ only: [P.product], focus: P.product, change: withHolder, card: 'f-qr', note: `in release, ${HOLDER.title} ↑: the type that holds it by its name` }),
  },
})
