import { example } from '../../gallery/example'
import { CornerOrb } from './AgentCorner'

// Fixed to the window's corner in the app; here in a box of its own (a transform makes it the corner's window).
const At = ({ children }: { children: React.ReactNode }) => <div style={{ position: 'relative', width: 'var(--size-md)', height: 'var(--size-xs)', transform: 'translate(0)', padding: 'var(--space-8)' }}>{children}</div>

export default example({
  name: 'AgentCorner',
  place: 'feedback/agent',
  file: 'src/agent/ui/AgentCorner.tsx',
  note: 'the agent’s orb on the page (D-535): pressed it opens and closes its panel, picked up it goes where it is put or is asked about the card it is let go on; a long job is a ring round it; it says a word only when something waits for you',
  states: {
    closed: () => <At><CornerOrb open={false} mood="idle" label="Ask the agent" /></At>,
    working: () => <At><CornerOrb open mood="thinking" label="Close the agent" /></At>,
    'something to read': () => <At><CornerOrb open={false} mood="idle" says="Your answer is here" label="Ask the agent" /></At>,
    'a long job, another waiting': () => <At><CornerOrb open={false} mood="thinking" ring={0.45} pill="18 of 40 · 1 next" label="The agent, working" /></At>,
    'a job that stopped halfway': () => <At><CornerOrb open={false} mood="idle" ring={0.3} low pill="Waiting at 3 of 10" label="Ask the agent" /></At>,
    'picked up over a card': () => <At><CornerOrb open={false} held mood="open" says="Ask about this" label="Ask the agent" /></At>,
    'working for someone': () => <At><CornerOrb open={false} mood="thinking" tag="for Selin" label="The agent, working" /></At>,
  },
})
