import { useState } from 'react'
import { example } from '../../../gallery/example'
import { DEFAULT_STEPS } from '../../../model/table'
import { TONE_VAR } from '../../../data/matrix'
import { CellBar, CellSteps, CellTyped } from './CellBar'

const said = (w: string) => () => console.info(`[cell bar] ${w}`)

// The bar as the table and the matrix give it: placed at a point in the box (room 0: not kept in, as on the canvas).
const Box = ({ children }: { children: React.ReactNode }) => <div style={{ position: 'relative', width: 'var(--size-lg)', height: 'calc(var(--space-12) * 3)' }}>{children}</div>

function Steps({ editor = true }: { editor?: boolean }) {
  const [on, setOn] = useState<string | undefined>(DEFAULT_STEPS[1].id)
  return (
    <Box>
      <CellBar row="Office workers" col="How much it hurts" at={[0, 0]} room={0}>
        <CellSteps steps={DEFAULT_STEPS} current={on} editor={editor} face={(s) => <span style={{ color: TONE_VAR[s.tone] }}>{s.glyph}</span>} onPick={setOn} />
      </CellBar>
    </Box>
  )
}

export default example({
  name: 'CellBar',
  place: 'canvas/pieces',
  file: 'src/views/workspace/canvas/CellBar.tsx',
  note: 'the selected cell’s bar under a matrix’s or a table’s cell (D-212, D-508): where it is, then its value’s tools, the same parts in both; a matrix adds doesn’t apply, how sure and a note',
  states: {
    'a scale: its steps, the one it is on pressed': () => <Steps />,
    'a scale, for a viewer: read only': () => <Steps editor={false} />,
    'a number or words: type and clear': () => (
      <Box>
        <CellBar row="Office workers" col="Price" at={[0, 0]} room={0}>
          <CellTyped has onType={said('type')} onClear={said('clear')} />
        </CellBar>
      </Box>
    ),
    'nothing in it yet: type': () => (
      <Box>
        <CellBar row="" col="Notes" at={[0, 0]} room={0}>
          <CellTyped has={false} onType={said('type')} onClear={said('clear')} />
        </CellBar>
      </Box>
    ),
  },
})
