// What shows when a page throws while drawing, or its code can't be loaded (a tab left open across a deploy, chunks.ts):
// one line saying so and a way out, instead of a blank screen. It lets go when the address changes, so its way back is a
// move in the app (the router's), tried afresh there. Two of them: round the routes, and round the whole shell inside the
// router. The backdrop and the curtain each have a quiet one of their own (`Quiet`).
import { Component, type ReactNode } from 'react'
import { useNavigate } from 'react-router-dom'
import { Button } from '../ui/primitives/Button'
import { WORKSPACES } from './paths'
import { isChunkError, isOffline, OFFLINE } from '../state/reload'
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
    // Offline: tried again in place once back (no new version to load); else a reload.
    if (isOffline(error)) return <CrashPage text={OFFLINE} again={() => this.setState({ error: null })} />
    return <CrashPage text={isChunkError(error) ? 'A new version is out. Reload to get it.' : 'Something went wrong drawing this page.'} />
  }
}

// Said as every failure is (D-466): the red lamp, why, the button that puts it right and the way back.
function CrashPage({ text, again }: { text: string; again?: () => void }) {
  const navigate = useNavigate()
  return (
    <main className={styles.crash}>
      <Failed says={text} page>
        <Button size="lg" tone="main" onClick={again ?? (() => location.reload())}>
          {again ? 'try again' : 'reload'}
        </Button>
        <Button size="lg" onClick={() => navigate(WORKSPACES)}>
          ← back to workspaces
        </Button>
      </Failed>
    </main>
  )
}

// Round what the page can do without (the backdrop, the curtain): if it throws it goes away quietly, said in the
// console, and `onError` puts right what it leaves (the curtain's: the page shown).
export class Quiet extends Component<{ children: ReactNode; onError?: () => void }, { failed: boolean }> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  componentDidCatch(error: unknown) {
    console.error(error)
    this.props.onError?.()
  }

  render() {
    return this.state.failed ? null : this.props.children
  }
}
