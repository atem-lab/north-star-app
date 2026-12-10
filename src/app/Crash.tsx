// What shows when a page throws while drawing, or its code can't be loaded (a tab left open across a deploy, chunks.ts):
// one line saying so and a way out, instead of a blank screen. It lets go when the address changes.
import { Component, type ReactNode } from 'react'
import { Button } from '../ui/primitives/Button'
import { WORKSPACES } from './paths'
import { isChunkError } from '../state/reload'
import { Failed } from '../ui/patterns/Failed'
import styles from './Crash.module.css'

type Props = { children: ReactNode; at: string }
type State = { error: unknown; at: string | null }

export class Crash extends Component<Props, State> {
  state: State = { error: null, at: null }

  static getDerivedStateFromError(error: unknown): Partial<State> {
    return { error }
  }

  static getDerivedStateFromProps(props: Props, state: State): Partial<State> | null {
    // Going somewhere else tries again.
    if (state.error && state.at !== null && state.at !== props.at) return { error: null, at: props.at }
    return state.at === props.at ? null : { at: props.at }
  }

  componentDidCatch(error: unknown) {
    console.error(error)
  }

  render() {
    const { error } = this.state
    if (!error) return this.props.children
    const text = isChunkError(error) ? 'A new version is out. Reload to get it.' : 'Something went wrong drawing this page.'
    // Said as every failure is (D-466): the red lamp, why, the button that puts it right and the way back.
    return (
      <main className={styles.crash}>
        <Failed says={text} page>
          <Button size="lg" tone="main" onClick={() => location.reload()}>
            reload
          </Button>
          <Button size="lg" onClick={() => location.assign(import.meta.env.BASE_URL.replace(/\/$/, '') + WORKSPACES)}>
            ← back to workspaces
          </Button>
        </Failed>
      </main>
    )
  }
}
