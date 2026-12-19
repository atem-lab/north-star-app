// What plays a recording (D-519): one audio element for the app. A part, with the first press on `play`. Its file is
// read whole through the rules on that press, never before and never by a lasting link (D-425).
import type { WithId } from '../../../data/hooks'
import { readRecording, type Doc } from '../../../data/documents'
import { inClip, type Clip } from '../../../model/parts'
import { useSound } from './playing'

const audio = new Audio()
audio.preload = 'auto'
let url: string | null = null
// The press the file is being read for: one that comes after it wins.
let asked = 0

const UNPLAYED = 'This browser can’t play this kind of file. Download it to hear it.'
const set = useSound.setState
const keepPlace = () => {
  const { d, at, length, left } = useSound.getState()
  if (d) set({ left: { ...left, [d.id]: at >= length ? 0 : at } })
}
const drop = () => {
  audio.pause()
  audio.removeAttribute('src')
  audio.load()
  if (url) URL.revokeObjectURL(url)
  url = null
}

audio.ontimeupdate = () => {
  if (!url || !audio.readyState || sizing) return
  const { clip } = useSound.getState()
  // A part's end: it stops there, back at its start.
  if (clip && !audio.paused && audio.currentTime >= clip.end) {
    audio.currentTime = clip.start
    set({ at: clip.start })
    return audio.pause()
  }
  set({ at: audio.currentTime })
}
audio.onplay = () => set({ playing: true })
audio.onpause = () => (set({ playing: false }), keepPlace())
audio.onended = () => (set({ playing: false, at: 0 }), (audio.currentTime = 0), keepPlace())
audio.onerror = () => url && set({ state: 'failed', why: UNPLAYED, playing: false })
useSound.subscribe((s, was) => {
  if (s.speed !== was.speed) audio.playbackRate = s.speed
})

// Chrome's own webm says no length until it has been looked through once: sent past its end and back.
let sizing = false
const sized = () =>
  new Promise<void>((ok) => {
    if (Number.isFinite(audio.duration)) return ok()
    sizing = true
    const done = () => {
      if (!Number.isFinite(audio.duration)) return
      audio.removeEventListener('durationchange', done)
      sizing = false
      ok()
    }
    audio.addEventListener('durationchange', done)
    audio.currentTime = Number.MAX_SAFE_INTEGER
  })

// Its file read and ready at where it was left; false when it isn't, or another was asked for meanwhile.
async function ready(d: WithId<Doc>, from?: number): Promise<boolean> {
  const s = useSound.getState()
  if (s.d?.id === d.id && s.state === 'ready') return true
  const mine = ++asked
  keepPlace()
  drop()
  const at = from ?? s.left[d.id] ?? 0
  set({ d, state: 'coming', why: undefined, clip: undefined, playing: false, at, length: d.duration ?? 0 })
  try {
    const blob = await readRecording(d.path!)
    if (mine !== asked) return false
    url = URL.createObjectURL(blob)
    const loaded = new Promise<void>((ok, no) => {
      audio.addEventListener('loadedmetadata', () => ok(), { once: true })
      audio.addEventListener('error', () => no(new Error(UNPLAYED)), { once: true })
    })
    audio.src = url
    await loaded
    await sized()
    if (mine !== asked) return false
    audio.currentTime = at
    audio.playbackRate = useSound.getState().speed
    set({ state: 'ready', length: audio.duration, at })
    return true
  } catch (e) {
    if (mine === asked) set({ state: 'failed', playing: false, why: (e as Error).message === UNPLAYED ? UNPLAYED : 'This recording couldn’t be read. Try again.' })
    return false
  }
}

// A browser that wants the press itself to start a sound (Safari, a file long in coming) leaves it ready: pressed again,
// it plays.
const start = () => audio.play().catch(() => {})

export async function toggle(d: WithId<Doc>, clip?: Clip) {
  const s = useSound.getState()
  const up = s.d?.id === d.id
  if (up && s.state === 'coming') return
  // Where it is isn't in the part asked for: that part from its start.
  if (!inClip(up ? s.at : (s.left[d.id] ?? 0), clip)) return playAt(d, clip!.start, clip)
  if (up && s.playing) return audio.pause()
  if (!(await ready(d))) return
  set({ clip })
  await start()
}

export async function seek(d: WithId<Doc>, seconds: number, clip?: Clip) {
  const was = useSound.getState()
  if (was.d?.id === d.id && was.state === 'ready') {
    audio.currentTime = seconds
    return set({ at: seconds, clip })
  }
  // A press on the wave of one not playing plays it from there.
  if (!(await ready(d, seconds))) return
  set({ clip })
  await start()
}

export async function playAt(d: WithId<Doc>, seconds: number, clip?: Clip) {
  if (!(await ready(d, seconds))) return
  audio.currentTime = seconds
  set({ at: seconds, clip })
  await start()
}

export const pause = () => audio.pause()
export function stop() {
  asked++
  keepPlace()
  drop()
  set({ d: null, playing: false, at: 0, length: 0 })
}
