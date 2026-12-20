import type { ComponentType } from 'react'
import { example } from '../../gallery/example'
import { Button } from '../primitives/Button'
import { none } from '../../gallery/samples'
import * as ICONS from './icons'

// Every icon in the catalog, by its name (D-528): look here before drawing a new one.
const ALL = Object.entries(ICONS).filter(([k]) => k.endsWith('Icon') && k !== 'Icon') as [string, ComponentType][]
const word = (k: string) => k.replace(/Icon$/, '').replace(/([a-z])([A-Z])/g, '$1 $2').toLowerCase()
const grid = { display: 'grid', gridTemplateColumns: 'repeat(6, var(--size-xs))', gap: 'var(--space-4)' } as const

export default example({
  name: 'Icons',
  place: 'foundations/icons',
  also: ['hud/navigation', 'hud/corner'],
  file: 'src/ui/icons/icons.tsx',
  note: 'the icon catalog (D-528): every icon by what it means, drawn once in "Çizgi" (20 grid, square ends), the line one width at every size',
  states: {
    'the catalog': {
      render: () => (
        <div style={grid}>
          {ALL.map(([k, I]) => (
            <span key={k} style={{ display: 'grid', justifyItems: 'center', gap: 'var(--space-2)' }}>
              <span style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', color: 'var(--fg)' }}>
                <span style={{ fontSize: 'var(--text-xs)' }}><I /></span>
                <span style={{ fontSize: 'var(--tool-icon)' }}><I /></span>
                <span style={{ fontSize: 'var(--space-8)' }}><I /></span>
              </span>
              <span style={{ fontSize: 'var(--text-xs)', color: 'var(--fg-dim)' }}>{word(k)}</span>
            </span>
          ))}
        </div>
      ),
      note: 'each at a small button’s size, the spine’s and a big one',
    },
    'on buttons': {
      render: () => (
        <div style={{ display: 'grid', gap: 'var(--space-3)' }}>
          {(['sm', 'md'] as const).map((size) => (
            <div key={size} style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--space-2)', alignItems: 'center' }}>
              {ALL.map(([k, I]) => (
                <Button key={k} icon size={size} label={word(k)} onClick={none}>
                  <I />
                </Button>
              ))}
            </div>
          ))}
          <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center' }}>
            <Button onClick={none}>open <ICONS.OpenIcon /></Button>
            <Button icon pressed onClick={none}><ICONS.CheckIcon /></Button>
            <Button icon tone="danger" label="delete" onClick={none}><ICONS.DeleteIcon /></Button>
            <Button icon onClick={none}>100%</Button>
          </div>
        </div>
      ),
      note: 'a small button’s and a tool’s; beside words, pressed, red',
    },
  },
})
