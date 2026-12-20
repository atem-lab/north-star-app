import { Fragment, type CSSProperties, type ReactNode } from 'react'
import { example } from '../../gallery/example'
import { Button } from './Button'
import { CloseIcon, CompassIcon } from '../icons/icons'
import { none } from '../../gallery/samples'

const row = (items: [string, ReactNode][]) => (
  <div style={{ display: 'grid', gridTemplateColumns: 'auto auto', gap: 'var(--space-3) var(--space-8)', alignItems: 'baseline' }}>
    {items.map(([k, n]) => [
      <span key={`${k}-l`} style={{ color: 'var(--fg-faint)', fontSize: 'var(--text-xs)' }}>
        {k}
      </span>,
      <span key={k}>{n}</span>,
    ])}
  </div>
)

export default example({
  name: 'Button',
  place: 'actions/buttons',
  file: 'src/ui/primitives/Button.tsx',
  also: ['hud/navigation'],
  note: 'the one button (D-326; its look D-477 “Çizgi”, atem-lab.com’s): square, Mona Sans in heavy wide capitals, nothing behind it at rest, a rule drawn in under its words when pointed at; main a lined box, primary a paper block; a switch’s rule dotted off and cyan on, a tick a square box; three sizes (sm rows and bars, md the HUD’s tools, lg the page’s) and every feature at each: tones, a switch, a glyph, a mark on the corner, the running rule of work and how it ended',
  states: {
    'look (inside a target)': () => (
      <Button look>choose file</Button>
    ),
    'sm tones': () =>
      row([
        ['default', <Button onClick={none}>edit</Button>],
        ['primary (the one that goes)', <Button tone="primary" onClick={none}>save</Button>],
        ['danger', <Button tone="danger" onClick={none}>delete</Button>],
        ['hazard (the confirm’s delete)', <Button tone="hazard" onClick={none}>delete plane</Button>],
        ['main', <Button tone="main" onClick={none}>unfocus</Button>],
        ['pressed', <Button pressed onClick={none}>⇆ table</Button>],
        ['not pressed (a switch that’s off)', <Button pressed={false} onClick={none}>⇆ table</Button>],
        ['pressed, its own colour', <Button pressed style={{ '--button-on': 'var(--accent-green)' } as CSSProperties} onClick={none}>done</Button>],
        ['disabled', <Button disabled onClick={none}>edit</Button>],
        ['primary disabled', <Button tone="primary" disabled onClick={none}>make matrix</Button>],
        ['primary, at work (its word stays)', <Button tone="primary" working onClick={none}>save</Button>],
        ['at work, any tone', <Button working onClick={none}>check</Button>],
        ['it went well', <Button tone="primary" ended="well" onClick={none}>saved</Button>],
        ['it did not', <Button tone="primary" ended="ill" onClick={none}>not saved</Button>],
      ]),
    icons: () =>
      row([
        ['a drawn glyph (every close)', <Button icon title="close" onClick={none}><CloseIcon /></Button>],
        ['take away', <Button icon tone="danger" title="remove" onClick={none}><CloseIcon /></Button>],
        ['a glyph and a word', <Button icon onClick={none}>‹ back</Button>],
        ['off and on: the glyph lights', <><Button icon pressed={false} title="bold" onClick={none}>B</Button><Button icon pressed title="bold" onClick={none}>B</Button></>],
        ['on, its own colour', <Button icon pressed style={{ '--button-on': 'var(--accent-green)' } as CSSProperties} onClick={none}>✓</Button>],
        ['disabled', <Button icon disabled onClick={none}>‹</Button>],
      ]),
    link: () =>
      row([
        ['in a row', <span style={{ color: 'var(--fg)', fontSize: 'var(--text-xs)' }}>relates → <Button link onClick={none}>Busy parents who travel for work</Button></span>],
      ]),
    'to a page (href, a tab of its own)': () => (
      <span style={{ display: 'flex', gap: 'var(--space-1)' }}>
        <Button size="md" tone="main" href="https://atem-lab.com/north-star/" away>
          what it is →
        </Button>
        <Button href="https://atem-lab.com/privacy.html" away>
          Privacy
        </Button>
      </span>
    ),
    'link hover': { render: () => <span style={{ color: 'var(--fg)', fontSize: 'var(--text-xs)' }}><Button link data-g="l" onClick={none}>Pet-sitting marketplace</Button></span>, hover: '[data-g="l"]' },
    'icon hover': { render: () => <Button icon data-g="i" title="close" onClick={none}><CloseIcon /></Button>, hover: '[data-g="i"]' },
    'main hover': { render: () => <Button tone="main" data-g="mn" onClick={none}>unfocus</Button>, hover: '[data-g="mn"]' },
    hover: { render: () => <Button data-g="b" onClick={none}>edit</Button>, hover: '[data-g="b"]' },
    'primary hover': { render: () => <Button tone="primary" data-g="p" onClick={none}>save</Button>, hover: '[data-g="p"]' },
    'danger hover': { render: () => <Button tone="danger" data-g="d" onClick={none}>delete</Button>, hover: '[data-g="d"]' },
    // D-453, D-477: a button that asked a server. Its rule runs in colour while it works, then turns green or red for how it
    // went; the main one is a paper block at rest and turns cyan when pointed at.
    'at work, and how it ended (D-453)': () =>
      row([
        ['the main one, at rest (point at it)', <Button tone="primary" onClick={none}>save</Button>],
        ['working', <Button tone="primary" working onClick={none}>save</Button>],
        ['it went well', <Button tone="primary" ended="well" onClick={none}>save</Button>],
        ['it did not', <Button tone="primary" ended="ill" onClick={none}>save</Button>],
        ['a plain one working', <Button working onClick={none}>check</Button>],
        ['a danger one working', <Button tone="danger" working onClick={none}>delete…</Button>],
      ]),
    // One button: every row is asked of all three sizes, and none has a look of its own.
    'every size, every feature': () => {
      const sizes = ['sm', 'md', 'lg'] as const
      const rows: [string, (size: (typeof sizes)[number]) => ReactNode][] = [
        ['plain', (size) => <Button size={size} onClick={none}>edit</Button>],
        ['main', (size) => <Button size={size} tone="main" onClick={none}>unfocus</Button>],
        ['primary (point at it)', (size) => <Button size={size} tone="primary" onClick={none}>save</Button>],
        ['danger', (size) => <Button size={size} tone="danger" onClick={none}>delete</Button>],
        ['hazard', (size) => <Button size={size} tone="hazard" onClick={none}>delete plane</Button>],
        ['a switch, off and on', (size) => <><Button size={size} pressed={false} onClick={none}>guides</Button><Button size={size} pressed onClick={none}>guides</Button></>],
        ['a glyph, off and on', (size) => <><Button size={size} icon label="find" onClick={none}><CompassIcon /></Button><Button size={size} icon pressed label="find, open" onClick={none}><CompassIcon /></Button></>],
        ['a glyph: something new, a count', (size) => <><Button size={size} icon dot label="guide, something new" onClick={none}><CompassIcon /></Button><Button size={size} icon badge={3} label="tasks, 3 new" onClick={none}><CompassIcon /></Button></>],
        ['a word with a count', (size) => <Button size={size} badge={2} onClick={none}>requests</Button>],
        ['at work', (size) => <><Button size={size} tone="primary" working onClick={none}>save</Button><Button size={size} working onClick={none}>check</Button><Button size={size} icon working label="export" onClick={none}><CompassIcon /></Button></>],
        ['it went well', (size) => <><Button size={size} tone="primary" ended="well" onClick={none}>saved</Button><Button size={size} icon ended="well" label="exported" onClick={none}><CompassIcon /></Button></>],
        ['it did not', (size) => <><Button size={size} tone="primary" ended="ill" onClick={none}>not saved</Button><Button size={size} icon ended="ill" label="not exported" onClick={none}><CompassIcon /></Button></>],
        ['disabled', (size) => <><Button size={size} disabled onClick={none}>edit</Button><Button size={size} tone="primary" disabled onClick={none}>make matrix</Button></>],
      ]
      const head: CSSProperties = { color: 'var(--fg-faint)', fontSize: 'var(--text-xs)' }
      return (
        <div style={{ display: 'grid', gridTemplateColumns: 'auto auto auto auto', gap: 'var(--space-4) var(--space-8)', alignItems: 'center' }}>
          <span />
          <span style={head}>sm · 24 (rows, bars, panels)</span>
          <span style={head}>md · 30 (the HUD, a place’s head)</span>
          <span style={head}>lg · 48 (the page’s)</span>
          {rows.map(([k, draw]) => (
            <Fragment key={k}>
              <span style={head}>{k}</span>
              {sizes.map((size) => (
                <span key={size} style={{ display: 'inline-flex', gap: 'var(--space-3)', alignItems: 'center' }}>{draw(size)}</span>
              ))}
            </Fragment>
          ))}
        </div>
      )
    },
    'interface sizes (a HUD tool)': {
      render: () => (
        <div style={{ display: 'flex', gap: 'var(--space-8)', alignItems: 'center' }}>
          {([0.75, 1, 1.5] as const).map((s) => (
            <div key={s} data-ui style={{ '--ui': s } as CSSProperties}>
              <Button icon size="md" label={`find, ${s * 100} %`} onClick={none}><CompassIcon /></Button>
            </div>
          ))}
        </div>
      ),
      note: 'Settings → display → interface size (D-417): 75, 100, 150 %; 30 px and an 18 px icon at 100',
    },
    'md glyph hover': { render: () => <Button icon size="md" label="find" data-g="t" onClick={none}><CompassIcon /></Button>, hover: '[data-g="t"]' },
    'lg primary hover (the sign-in)': { render: () => <Button size="lg" tone="primary" data-g="m" onClick={none}>sign in with Google</Button>, hover: '[data-g="m"]' },
  },
})
