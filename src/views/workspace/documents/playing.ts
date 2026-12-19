// The one recording playing in this tab (D-519, docs/specs/media.md §8d): its document, where it is, how fast. One
// sound at a time, going on while you pan, open a focus or go to Docs, and gone with the workspace (SoundBar.tsx).
// Yours alone: never written, never shown to others. What plays it is fetched on the first press (soundPlayer.ts).
import type { Clip } from '../../../model/parts'
import { create } from 'zustand'
import type { WithId } from '../../../data/hooks'
import type { Doc } from '../../../data/documents'
import type * as Player from './SoundBar'
import { useHistory } from '../../../data/history'
import { useRecording } from './recording'
import { soundPlayer } from './documents.parts'

const SPEEDS = [1, 1.5, 2] as const

type Sound = {
  d: WithId<Doc> | null
  // Its file on the way, ready to play, or why it can't be.
  state: 'coming' | 'ready' | 'failed'
  why?: string
  playing: boolean
  at: number
  length: number
  // The part being played (a piece's, D-521): it stops at its end; none, all of it.
  clip?: Clip
  speed: (typeof SPEEDS)[number]
  // Where each was left in this tab, by document, so a press on it goes on from there.
  left: Record<string, number>
}
export const useSound = create<Sound>(() => ({ d: null, state: 'coming', playing: false, at: 0, length: 0, speed: 1, left: {} }))

const withPlayer = (d: WithId<Doc>, go: (m: typeof Player) => void) =>
  void soundPlayer.load().then(go, () => useSound.setState({ d, state: 'failed', why: 'The player couldn’t be fetched. Try again.', playing: false }))

// Not while one is being made: the microphone would hear it.
const quiet = () => {
  const { phase } = useRecording.getState()
  if (phase !== 'on' && phase !== 'paused' && phase !== 'asking') return false
  useHistory.getState().say('You’re recording: stop that first, then play this.')
  return true
}

export const playOrPause = (d: WithId<Doc>, clip?: Clip) => quiet() || withPlayer(d, (m) => m.toggle(d, clip))
export const jumpTo = (d: WithId<Doc>, seconds: number, clip?: Clip) => quiet() || withPlayer(d, (m) => m.seek(d, seconds, clip))
export const playFrom = (d: WithId<Doc>, seconds: number) => quiet() || withPlayer(d, (m) => m.playAt(d, seconds))
// Put at a moment without playing it (a pin opened, D-521): the one that's up moves there, another waits there unread.
export const goToMoment = (d: WithId<Doc>, seconds: number) =>
  useSound.getState().d?.id === d.id ? jumpTo(d, seconds) : useSound.setState((s) => ({ left: { ...s.left, [d.id]: seconds } }))
export const nextSpeed = () => useSound.setState((s) => ({ speed: SPEEDS[(SPEEDS.indexOf(s.speed) + 1) % SPEEDS.length] }))
export const pauseSound = () => soundPlayer.now()?.pause()
export const stopSound = () => soundPlayer.now()?.stop()
// What plays, said on a button.
export const speedWord = (n: number) => `${n}×`
