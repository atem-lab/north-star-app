import { example } from '../../gallery/example'
import { MenuHead } from './MenuHead'

// The paper it lies on is the menu's (PromptPanel's head); here a piece of it to show it alone.
const paper = (child: React.ReactNode) => (
  <div style={{ width: 'var(--size-md)', padding: 'var(--space-3) var(--space-4)', background: 'var(--paper)' }}>{child}</div>
)
const badge = (word: string, tone: string) => (
  <span style={{ padding: '0 var(--space-1)', background: tone, color: 'var(--on-accent)', fontSize: 'var(--text-xs)' }}>{word}</span>
)

export default example({
  name: 'MenuHead',
  place: 'overlays/menus',
  file: 'src/ui/patterns/MenuHead.tsx',
  note: 'what a menu is about, on its paper head (D-482): a card’s badge or a workspace’s colour, its name, a line about it',
  states: {
    'a card': () => paper(<MenuHead mark={badge('PROBLEM', 'var(--type-problem)')} name="Lunch is greasy and costs €14" meta="testing · +1 · on 01 Lunch" />),
    'a workspace': () => paper(<MenuHead swatch="var(--accent-yellow)" name="Pazar" meta="3 people · you own it · moved 40m ago" />),
    'a name alone': () => paper(<MenuHead name="Add to this canvas" meta="at the middle of the screen" />),
    'a long name': () => paper(<MenuHead mark={badge('IDEA', 'var(--type-idea)')} name="Home cooks sell tomorrow’s lunch to the office workers on their street" />),
  },
})
