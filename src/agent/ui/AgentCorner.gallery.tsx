import { example } from '../../gallery/example'
import { CornerOrb } from './AgentCorner'

// Fixed to the window's corner in the app; here in a box of its own (a transform makes it the corner's window).
const At = ({ children }: { children: React.ReactNode }) => <div style={{ position: 'relative', width: 'var(--size-md)', height: 'var(--size-xs)', transform: 'translate(0)' }}>{children}</div>

export default example({
  name: 'AgentCorner',
  place: 'feedback/agent',
  file: 'src/agent/ui/AgentCorner.tsx',
  note: 'the agent’s orb on its own in the corner (D-516), the box closed or open: a press opens and closes the box; while it works it says what it is doing, and with the box closed that there is something to read',
  states: {
    closed: () => <At><CornerOrb open={false} mood="idle" label="Ask the agent" /></At>,
    'saying what it does': () => <At><CornerOrb open={false} mood="thinking" says="reading 05 Launch" label="The agent, working" /></At>,
    'the box open beside it': { render: () => <At><CornerOrb open mood="thinking" says="reading 05 Launch" label="Close the agent" /></At>, note: 'no wider than the orb, so it never lies over the box' },
    'something to read': () => <At><CornerOrb open={false} mood="idle" says="your answer is here" label="Ask the agent" /></At>,
    'on the ground, over a place on a phone': { render: () => <div data-ground style={{ background: 'var(--ground)' }}><At><CornerOrb open={false} mood="idle" label="Ask the agent" ground /></At></div>, note: "in light too it's dark's orb, the ground being dark" },
  },
})
