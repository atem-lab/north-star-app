// A card named beside the agent's words (D-535): its colour and its name, round as everything of the agent's is. Pressed,
// it goes there or comes off.
import { cardName } from '../../model/cardName'
import { CARD_TONE } from '../../ui/foundation/cardTone'
import { Button } from '../../ui/primitives/Button'
import { CloseIcon } from '../../ui/icons/icons'
import { useWs } from '../../views/workspace/canvas/context'
import styles from './AgentPanel.module.css'

export function CardChip({ id, name, onPress, onDrop }: { id: string; name?: string; onPress?: () => void; onDrop?: () => void }) {
  const card = useWs().cards.find((c) => c.id === id)
  const says = card ? cardName(card) : (name ?? '')
  return (
    <span className={styles.chip} data-gone={!card || undefined} style={{ ['--tone' as string]: card ? CARD_TONE[card.type] : 'var(--ag-dim)' }}>
      {onPress && card ? (
        <Button link className={styles.chipName} title={says} onClick={onPress}>
          {says}
        </Button>
      ) : (
        <span className={styles.chipName} title={says}>
          {says}
        </span>
      )}
      {onDrop && (
        <Button icon className={styles.chipDrop} label={`not about ${says}`} onClick={onDrop}>
          <CloseIcon />
        </Button>
      )}
    </span>
  )
}
