// What records (D-519): the microphone, its sound in pieces of a few seconds kept in this browser as they come
// (state/kept.ts), how loud it is, and where it ends. A part, with the first press on `record`. It sends nothing: the bar
// does (RecordBar.tsx), and only then is it forgotten here.
import { KEY, keepLocal, readLocal } from '../../../state/local'
import { forgetParts, keepPart, keptParts } from '../../../state/kept'
import { AUDIO_BYTES_MAX } from '../../../model/limits'
import { waveOf } from '../../../model/wave'
import { uploadFile, type FileFacts } from '../../../data/documents'
import { useWork } from '../../../state/work'
import { pauseSound } from './playing'
import { keptHere, NOTHING, useRecording, type Goes, type Kept, type Who } from './recording'

const PART_MS = 3000 // tokens-ok: how much sound a crash can lose at most
const LEVEL_MS = 100 // tokens-ok: how often its loudness is read
const SHOWN = 72 // tokens-ok: the levels the bar draws (Wave's bars)
const LONGEST = 2 * 60 * 60 // tokens-ok: seconds; at its bit rate two hours stay under 50 MB
const SOON = 10 * 60 // tokens-ok: said this long before the end
const BITS = 48_000 // tokens-ok: plenty for talk
const FORGET_MS = 30 * 24 * 3600 * 1000 // tokens-ok: one nobody kept or threw away, a month
// mp4 first: it says its own length and every browser plays it.
const MIMES = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/ogg;codecs=opus']
const ENDS: Record<string, string> = { 'audio/mp4': 'm4a', 'audio/webm': 'webm', 'audio/ogg': 'ogg' }

const set = useRecording.setState
const write = (list: Kept[]) => keepLocal(KEY.recordingsKept, list.length ? JSON.stringify(list) : null)
const lockOf = (id: string) => `${KEY.recordingsKept}.${id}`

type Live = { who: Who; kept: Kept; rec: MediaRecorder; parts: Blob[]; levels: number[]; seconds: () => number; go: (on: boolean) => void; end: () => void }
let live: Live | null = null

const titled = (at: number) => `Recording, ${new Date(at).toLocaleString('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }).replace(',', '')}`

const WHY: Record<string, string> = {
  NotAllowedError: 'This page may not use the microphone. Allow it in the browser (beside the address), then try again.',
  NotFoundError: 'No microphone was found. Plug one in, or turn it on, then try again.',
  NotReadableError: 'The microphone is in use by something else. Close that, then try again.',
}

export async function start(wid: string, who: Who, goes: Goes) {
  pauseSound()
  set({ ...NOTHING, phase: 'asking', goes, first: readLocal(KEY.recordAsked) !== '1' })
  const mime = typeof MediaRecorder === 'undefined' ? undefined : MIMES.find((m) => MediaRecorder.isTypeSupported(m))
  if (!mime || !navigator.mediaDevices) return set({ phase: 'refused', why: 'This browser can’t record. Record elsewhere and upload the file.' })
  let stream: MediaStream
  try {
    stream = await navigator.mediaDevices.getUserMedia({ audio: true })
  } catch (e) {
    if (useRecording.getState().phase === 'asking') set({ phase: 'refused', why: WHY[(e as Error).name] ?? 'The microphone couldn’t be started. Try again.' })
    return
  }
  // Closed while the browser was asking.
  if (useRecording.getState().phase !== 'asking') return stream.getTracks().forEach((t) => t.stop())

  const kept: Kept = { id: crypto.randomUUID(), wid, uid: who.uid, goes, mime: mime.split(';')[0], startedAt: Date.now() }
  for (const old of keptHere().filter((k) => k.startedAt < Date.now() - FORGET_MS)) void forget(old.id)
  write([...keptHere(), kept])
  // Held while it is being made, so another tab doesn't offer it as one left behind.
  let letGo = () => {}
  void navigator.locks?.request(lockOf(kept.id), () => new Promise<void>((ok) => (letGo = ok)))

  const rec = new MediaRecorder(stream, { mimeType: mime, audioBitsPerSecond: BITS })
  const ear = new AudioContext()
  const listens = ear.createAnalyser()
  ear.createMediaStreamSource(stream).connect(listens)
  const heard = new Uint8Array(listens.fftSize)

  // How long it has been on, by the clock: a tab in the background is asked less often than it records.
  let before = 0
  let since: number | null = null
  const seconds = () => before + (since === null ? 0 : (performance.now() - since) / 1000)
  const levels: number[] = []
  const parts: Blob[] = []
  let sent = 0
  let bytes = 0
  const tick = window.setInterval(() => {
    if (since === null) return
    listens.getByteTimeDomainData(heard)
    let most = 0
    for (const v of heard) most = Math.max(most, Math.abs(v - 128))
    const level = Math.min(100, Math.round((most / 128) * 160)) // tokens-ok: talk is far from a microphone's loudest
    const now = seconds()
    while (levels.length < (now * 1000) / LEVEL_MS) levels.push(level)
    set({ seconds: now, levels: levels.slice(-SHOWN), soon: LONGEST - now < SOON })
    if (now >= LONGEST) endRecording('Two hours is the longest, so it stopped here.')
  }, LEVEL_MS)

  rec.ondataavailable = (e) => {
    if (!e.data.size) return
    const n = parts.push(e.data) - 1
    bytes += e.data.size
    const mine = levels.slice(sent)
    sent = levels.length
    void e.data.arrayBuffer().then((sound) => keepPart(kept.id, n, { sound, seconds: seconds(), levels: mine }))
    // A browser that won't keep to the bit rate asked for.
    if (bytes > AUDIO_BYTES_MAX * 0.97) endRecording('It is as big as a recording may be, so it stopped here.')
  }
  stream.getAudioTracks()[0].onended = () => endRecording('The microphone went away, so it stopped here.')

  // The screen kept awake where the browser allows; asked again when the tab is looked at again.
  let awake: WakeLockSentinel | null = null
  const wake = () => void (document.visibilityState === 'visible' && navigator.wakeLock?.request('screen').then((w) => (live ? (awake = w) : void w.release()), () => {}))
  document.addEventListener('visibilitychange', wake)
  window.addEventListener('beforeunload', askFirst)

  live = {
    who,
    kept,
    rec,
    parts,
    levels,
    seconds,
    go: (on) => {
      before = seconds()
      since = on ? performance.now() : null
    },
    end: () => {
      window.clearInterval(tick)
      document.removeEventListener('visibilitychange', wake)
      void awake?.release()
      stream.getTracks().forEach((t) => ((t.onended = null), t.stop()))
      void ear.close()
      letGo()
    },
  }
  wake()
  rec.start(PART_MS)
  live.go(true)
  set({ phase: 'on', kept, title: titled(kept.startedAt) })
}

// Leaving the page while there is something only here: the browser asks first.
const askFirst = (e: BeforeUnloadEvent) => {
  const { phase } = useRecording.getState()
  if (phase === 'on' || phase === 'paused' || phase === 'sending') e.preventDefault()
}

export function pauseOrGoOn() {
  if (!live) return
  const on = live.rec.state === 'paused'
  if (on) live.rec.resume()
  else live.rec.pause()
  live.go(on)
  set({ phase: on ? 'on' : 'paused', seconds: live.seconds() })
}

// The file made, held until it is up; `send` is the bar's, told when one is made.
export type Made = { file: File; facts: FileFacts }
let made: Made | null = null
export const madeNow = () => made
let send = (_m: Made) => {}
export const sendWith = (fn: typeof send) => void (send = fn)

const fileOf = (kept: Kept, parts: BlobPart[], seconds: number, levels: number[]): Made => ({
  file: new File(parts, `recording-${new Date(kept.startedAt).toISOString().slice(0, 16).replace(/\D/g, '-')}.${ENDS[kept.mime] ?? 'webm'}`, { type: kept.mime }),
  facts: { duration: seconds, peaks: waveOf(levels) },
})

function close(): Promise<Live | null> {
  const was = live
  if (!was) return Promise.resolve(null)
  live = null
  const seconds = was.seconds()
  was.go(false)
  was.seconds = () => seconds
  return new Promise((ok) => {
    was.rec.onstop = () => (was.end(), ok(was))
    if (was.rec.state === 'inactive') (was.end(), ok(was))
    else was.rec.stop()
  })
}

// Stopped, by its maker or by itself (`ended`, said): made into a file, which the bar sends.
export async function endRecording(ended?: string) {
  if (!live) return
  set({ phase: 'sending', ended, seconds: live.seconds() })
  const was = await close()
  if (was) send((made = fileOf(was.kept, was.parts, was.seconds(), was.levels)))
}

// The workspace left while it records: stopped there, and what was said so far goes into Docs, its maker's alone (never
// onto the canvas, where everyone would hear what they hadn't finished). It stays in this browser until it is up.
export async function leave() {
  const { phase, title } = useRecording.getState()
  if (phase === 'sending') return
  const was = await close()
  off()
  if (!was) return
  const { start: say, end } = useWork.getState()
  const job = say('Sending your recording')
  try {
    const { file, facts } = fileOf(was.kept, was.parts, was.seconds(), was.levels)
    await uploadFile(was.kept.wid, was.who, file, facts, { title })
    await forget(was.kept.id)
    end(job, 'well', 'Your recording stopped and is in Docs')
  } catch {
    end(job, 'ill', 'Your recording isn’t in yet', 'this browser keeps it: open that workspace again to send it')
  }
}

// Thrown away while it is being made, or one held here.
export async function throwAway() {
  const { kept } = useRecording.getState()
  await close()
  if (kept) await forget(kept.id)
  off()
}

// One held here offered: read back, unless another tab is making it now.
export async function offer(kept: Kept) {
  const held = await navigator.locks?.query()
  if (held?.held?.some((l) => l.name === lockOf(kept.id))) return
  const parts = await keptParts(kept.id)
  if (useRecording.getState().phase !== 'off') return
  if (!parts.length) return void forget(kept.id)
  made = fileOf(kept, parts.map((p) => p.sound), parts[parts.length - 1].seconds, parts.flatMap((p) => p.levels))
  set({ ...NOTHING, phase: 'kept', kept, goes: kept.goes, seconds: made.facts.duration ?? 0, title: titled(kept.startedAt) })
}

// Safely up, or not wanted: nothing of it left in this browser.
export async function forget(id: string) {
  write(keptHere().filter((k) => k.id !== id))
  await forgetParts(id)
}

export function off() {
  made = null
  window.removeEventListener('beforeunload', askFirst)
  set(NOTHING)
}
