// The agent's page from the spine (D-535), beside Talk, Tasks and Docs. Its mark is open while the page is.
import { Button } from '../../ui/primitives/Button'
import { AgentIcon } from '../../ui/icons/icons'
import { agentPanel } from '../agent.parts'
import { agentActions, useAgent } from './agentStore'

export function AgentTool() {
  const open = useAgent((s) => s.mode === 'full')
  return (
    <Button icon size="md" pressed={open} label="Agent" title="the agent's page: what needs you, what it can do, what it knows" data-viewer-ok onPointerEnter={agentPanel.ahead} onClick={() => (open ? agentActions.close() : agentActions.full(true))}>
      <AgentIcon />
    </Button>
  )
}
