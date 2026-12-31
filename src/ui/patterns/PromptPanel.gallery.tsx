import { useState } from 'react'
import { example } from '../../gallery/example'
import { PromptPanel } from './PromptPanel'
import { Tabs } from '../primitives/Tabs'
import type { PromptEntry } from '../foundation/promptModel'
import { none } from '../../gallery/samples'
import { MenuHead } from './MenuHead'
import { TypeIcon } from '../icons/types'
import { CommentIcon, CopyIcon, DeleteIcon, DuplicateIcon, EditIcon, FoldIcon, MoveIcon, OpenIcon } from '../icons/icons'

const ADD: PromptEntry[] = [
  { key: 'h1', heading: 'pieces' },
  { key: 'plane', label: 'plane', letter: 'p', glyph: '▦', hint: 'cards and links', onSelect: none },
  { key: 'matrix', label: 'matrix…', letter: 'm', glyph: '▤', onSelect: none },
  { key: 'table', label: 'table…', letter: 't', glyph: '▥', onSelect: none },
  { key: 'deck', label: 'deck…', letter: 'd', glyph: '▧', onSelect: none },
  { key: 'h2', heading: 'text' },
  { key: 'heading', label: 'heading', letter: 'h', glyph: 'T', onSelect: none },
  { key: 'sticky', label: 'sticky note', letter: 's', glyph: '▆', tone: 'var(--accent-yellow)', onSelect: none },
  { key: 'r', heading: '' },
  { key: 'existing', label: 'existing card…', letter: 'e', glyph: '⧉', hint: 'from another plane', onSelect: none },
]

// The `+` on a plane (D-530): card types as small faces under their bundles' names, a group three to a row.
const TYPES: PromptEntry[] = [
  ...([['customer', 'people'], ['problem', 'warn'], ['competitor', 'flag'], ['idea', 'bulb'], ['feature', 'box'], ['package', 'stack']] as const).map(([t, i]) => ({ key: t, label: t, quick: true, face: true, group: 'Test an idea', icon: <TypeIcon name={i} />, tone: `var(--type-${t})`, onSelect: none })),
  { key: 'bug', label: 'Bug', quick: true, face: true, group: 'Build and ship', icon: <TypeIcon name="bolt" />, tone: 'var(--type-fuchsia)', onSelect: none },
  { key: 'release', label: 'Release', quick: true, face: true, group: 'Build and ship', icon: <TypeIcon name="calendar" />, tone: 'var(--type-lime)', onSelect: none },
  { key: 'supplier', label: 'Supplier', quick: true, face: true, group: 'Made here', icon: <TypeIcon name="truck" />, tone: 'var(--type-gold)', onSelect: none },
  { key: 'h', heading: 'text' },
  { key: 'heading', label: 'heading', glyph: 'T', onSelect: none },
]

function Ticks() {
  const [on, setOn] = useState(['home'])
  const flip = (k: string) => setOn((o) => (o.includes(k) ? o.filter((x) => x !== k) : [...o, k]))
  const items: PromptEntry[] = [
    { key: 'any', label: 'any customer', checked: on.length === 0, onSelect: () => setOn([]) },
    ...['Gym-goers', 'Home cooks', 'Night shifts', 'Office workers'].map((t, i) => {
      const k = ['gym', 'home', 'night', 'office'][i]
      return { key: k, label: t, checked: on.includes(k), tone: 'var(--type-customer)', hint: `${[3, 5, 1, 7][i]}`, onSelect: () => flip(k) }
    }),
  ]
  return <PromptPanel items={items} ariaLabel="for" onClose={none} />
}

function Scoped() {
  const [scope, setScope] = useState('canvas')
  const items: PromptEntry[] = [
    { key: 'title', label: 'Pazar', glyph: '★', hint: 'project', onSelect: none },
    { key: 'lunch', label: '01 Lunch', glyph: '▦', hint: 'plane', onSelect: none },
    { key: 'matrix', label: '03 Who covers what', glyph: '▤', hint: 'matrix', onSelect: none },
  ]
  return (
    <PromptPanel
      items={items}
      ariaLabel="go to"
      line
      prompt="find a place…"
      hitTone="found"
      onClose={none}
      tools={<Tabs look="segments" label="where" value={scope} onChange={setScope} options={[{ value: 'here', label: 'here' }, { value: 'canvas', label: 'this canvas' }, { value: 'all', label: 'everywhere' }]} />}
    />
  )
}

// What a right-click on a card offers (D-482): what it's about on paper, what you do most side by side, the rest as
// rows (a line under the one that needs it), deleting apart at the foot.
const ON_CARD: PromptEntry[] = [
  { key: 'open', label: 'open', quick: true, icon: <OpenIcon />, onSelect: none },
  { key: 'comment', label: 'comment', quick: true, icon: <CommentIcon />, onSelect: none },
  { key: 'copy', label: 'copy', quick: true, icon: <CopyIcon />, onSelect: none },
  { key: 'duplicate', label: 'duplicate', quick: true, icon: <DuplicateIcon />, onSelect: none },
  { key: 'move', label: 'move to another canvas', icon: <MoveIcon />, hint: '3', onSelect: none },
  { key: 'rename', label: 'rename', icon: <EditIcon />, onSelect: none },
  { key: 'fold', label: 'fold its parts', icon: <FoldIcon />, sub: '2 parts inside', onSelect: none },
  { key: 'delete', label: 'delete', danger: true, icon: <DeleteIcon />, onSelect: none },
]
const ON_CARD_HEAD = <MenuHead mark={<span style={{ padding: '0 var(--space-1)', background: 'var(--type-customer)', color: 'var(--on-accent)', fontSize: 'var(--text-xs)' }}>CUSTOMER</span>} name="Office workers on a short break" meta="testing · +2 −1 · on 01 Lunch" />

const box = (w = 'var(--size-sm)') => ({ width: w, padding: 'var(--space-4)' })

export default example({
  name: 'Prompt panel',
  place: 'overlays/menus',
  also: ['forms/pickers'],
  file: 'src/ui/patterns/PromptPanel.tsx',
  note: 'a menu (D-222; its look D-482): a paper head saying what it’s about, a field to find in when the list is long, what you do most side by side, the rest as rows, deleting apart at the foot; Enter picks the lit row',
  states: {
    'an action menu: head, side by side, rows, deleting': { size: [480, 420], render: () => <div style={box('var(--size-md)')}><PromptPanel head={ON_CARD_HEAD} items={ON_CARD} ariaLabel="on this card" onClose={none} /></div> },
    'a square that opens its own list (`opens`, D-503)': {
      size: [480, 480],
      render: () => (
        <div style={box('var(--size-md)')}>
          <PromptPanel
            head={ON_CARD_HEAD}
            ariaLabel="on this card"
            onClose={none}
            items={[
              ...ON_CARD.slice(0, 2),
              {
                key: 'pick',
                label: 'link to…',
                quick: true,
                icon: <MoveIcon />,
                onSelect: () => 'keep' as const,
                opens: { items: ['01 Lunch', '02 Grocers', '03 Cafés', '04 Rivals', '05 Pricing', '06 Pilots', '07 Shops', '08 Bakers', '09 Markets', '10 Kiosks'].map((n, i) => ({ key: n, label: n, current: i === 0, onSelect: none })) },
              },
            ]}
          />
        </div>
      ),
      setup: (c) => c.click('[data-key="pick"]'),
      note: 'picked, the menu turns into its list where it is, the field ready to type in; Escape goes back to the squares',
    },
    'card types as faces under their bundles (D-530)': { size: [480, 560], render: () => <div style={box('var(--size-md)')}><PromptPanel items={TYPES} ariaLabel="add" onClose={none} /></div> },
    'a short list: no field, letters jump': () => <div style={box()}><PromptPanel items={ADD} ariaLabel="add" onClose={none} /></div>,
    typed: {
      render: () => <div style={box()}><PromptPanel line items={ADD} ariaLabel="add" onClose={none} /></div>,
      setup: async (c) => {
        await c.wait(80)
        c.type('ta', 'input')
      },
      note: '"ta" typed: matches lit, the first picked',
    },
    'a letter': {
      render: () => <div style={box()}><PromptPanel line items={ADD} ariaLabel="add" onClose={none} /></div>,
      setup: async (c) => {
        await c.wait(80)
        c.type('s', 'input')
      },
      note: '`s` puts sticky note first (its letter), then what holds an s',
    },
    'keys moved': {
      render: () => <div style={box()}><PromptPanel line items={ADD} ariaLabel="add" onClose={none} /></div>,
      setup: async (c) => {
        await c.wait(80)
        c.key('ArrowDown', 'input')
        c.key('ArrowDown', 'input')
      },
    },
    ticks: () => <div style={box()}><Ticks /></div>,
    'a Select’s options': () => (
      <div style={box()}>
        <PromptPanel role="listbox" start="editor" ariaLabel="role" prompt="role…" onClose={none} items={['owner', 'editor', 'viewer'].map((r) => ({ key: r, label: r, current: r === 'editor', onSelect: none }))} />
      </div>
    ),
    'tools on the line': () => <div style={box('calc(var(--size-lg) + var(--size-sm))')}><Scoped /></div>,
    'made from what’s typed': {
      render: () => (
        <div style={box()}>
          <PromptPanel items={[{ key: 'main', label: 'Main', current: true, hint: '7 pieces', onSelect: none }]} ariaLabel="canvases" prompt="go to a canvas…" onClose={none} more={(t) => [{ key: '+new', label: `new canvas “${t}”`, glyph: '+', onSelect: none }]} />
        </div>
      ),
      setup: async (c) => {
        await c.wait(80)
        c.type('Launch', 'input')
      },
    },
    empty: () => <div style={box()}><PromptPanel items={[]} ariaLabel="cards" empty="No cards on this plane yet" onClose={none} /></div>,
  },
})
