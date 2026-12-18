import { example } from '../../../gallery/example'
import { PanelRow } from './PanelRow'

const go = () => {}
const Box = ({ children }: { children: React.ReactNode }) => <div style={{ width: 360 }}>{children}</div>

export default example({
  name: 'PanelRow',
  place: 'panels/cards',
  also: ['panels/tasks'],
  file: 'src/views/workspace/panels/PanelRow.tsx',
  note: 'one row of a panel’s list (D-361, D-516): what it is in a word, a square in its card’s colour, its name, a quiet word',
  states: {
    links: () => (
      <Box>
        <PanelRow kind="solves" tone="var(--type-problem)" name="Cooks waste an hour a day" onGo={go} type="testing" onRemove={go} removeTitle="Unlink" />
        <PanelRow kind="" tone="var(--type-problem)" name="Menus change daily" onGo={go} onRemove={go} />
        <PanelRow kind="which solves" faint tone="var(--type-problem)" name="Nobody knows what’s left" onGo={go} type="testing" />
        <PanelRow kind="matched by" tone="var(--type-competitor)" name="Toast · Order ahead" onGo={go} type="paid" onRemove={go} />
      </Box>
    ),
    'one under another': () => (
      <Box>
        <PanelRow tone="var(--type-feature)" name="Lunch preorder" onGo={go} type="P1" onRemove={go} />
        <PanelRow depth={1} tone="var(--type-feature)" name="Pick a slot" onGo={go} type="planned" />
        <PanelRow depth={1} tone="var(--type-feature)" name="Pay ahead" onGo={go} type="idea" />
      </Box>
    ),
    'read only, no square': () => (
      <Box>
        <PanelRow name="01 Pazar" onGo={go} type="here" />
      </Box>
    ),
  },
})
