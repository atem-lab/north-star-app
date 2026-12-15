import { example } from '../../gallery/example'
import { Button } from './Button'
import { Label } from './Label'
import { Paper } from './Paper'

const box = { display: 'grid', gap: 'var(--space-2)', justifyItems: 'start', padding: 'var(--space-4)', width: 'var(--size-md)' } as const

export default example({
  name: 'Paper',
  place: 'overlays/paper',
  file: 'src/ui/primitives/Paper.tsx',
  note: 'a small surface on paper with its ink (D-482’s, outside a window): what’s on it reads the paper’s greys',
  states: {
    'with a label and buttons': () => (
      <Paper style={box}>
        <Label face="control">new here · planes and cards</Label>
        <span>You’re inside a plane</span>
        <span style={{ display: 'flex', gap: 'var(--space-2)' }}>
          <Button tone="primary">watch</Button>
          <Button>later</Button>
        </span>
      </Paper>
    ),
  },
})
