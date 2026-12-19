// A recording written out (D-521, docs/specs/media.md §8e): asked for by a person, done by a task, so it goes on when
// their tab is closed. Its file is cut at the pauses by ffmpeg, each stretch sent to OpenAI on the key they chose, and
// what comes back written into the recording's content as it comes, by the moment. Held for and settled on the ledger by
// the minute. Nothing of it is ever in a log: not the key, not the sound, not the words.
import { spawn } from 'node:child_process'
import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import type { Firestore } from 'firebase-admin/firestore'
import { cutsAt, firstSaid, isWorking, silentIn, WRITE_OUT_MAX_S, WRITE_OUT_MODEL, writeOutMicro, wordsIn, type Pause, type SpokenLine, type WrittenOut } from '../../src/model/writeOut'
import { SPOKEN_TEXT_MAX } from '../../src/model/limits'
import { dropRunKey, keepRunKey, keyFor, mayPay } from './agent/keys'
import type { PaidBy } from './agent/ask'
import { NotAMember, roleNow } from './agent/membership'
import { Refused } from './agent/runs'
import { hold, LimitReached, settle } from './ledger/ledger'

const AT_ONCE = 4
const TRIES = 3
const ANSWER_MS = 90_000
// How often what has come is written, so a long one isn't hundreds of writes.
const WRITE_MS = 1500
const FORMATS = 'mov,mp4,m4a,matroska,webm,mp3,wav,ogg,flac,aac'

export type Job = { wid: string; doc: string; run: string; uid: string; paidBy: PaidBy }
export type Deps = {
  db: Firestore
  secret: string
  openai: string
  ffmpeg: string
  fetchFile: (path: string, to: string) => Promise<void>
  log: (what: string, more?: Record<string, unknown>) => void
  // When this worker must have stopped.
  deadline: number
}
type Summary = { kind?: string; uid?: string; shared?: boolean; path?: string; duration?: number }

const summaryRef = (db: Firestore, j: Pick<Job, 'wid' | 'doc'>) => db.doc(`workspaces/${j.wid}/documents/${j.doc}`)
const bodyRef = (db: Firestore, j: Pick<Job, 'wid' | 'doc'>) => db.doc(`workspaces/${j.wid}/documents/${j.doc}/content/body`)
const ID = /^[A-Za-z0-9_-]{1,128}$/

// Its author, or an owner or editor once it's shared. Its file only where its own files are: the summary is written by
// a browser, and what is read here is read past the rules.
async function recordingFor(db: Firestore, j: Pick<Job, 'wid' | 'doc' | 'uid'>): Promise<Summary & { path: string }> {
  const role = await roleNow(db, j.wid, j.uid)
  const d = (await summaryRef(db, j).get()).data() as Summary | undefined
  const theirs = d?.uid === j.uid
  if (!d || (!theirs && !d.shared)) throw new Refused('This recording is gone.', 'not-found')
  if (!theirs && role === 'viewer') throw new Refused('Viewers write out only their own recordings.', 'permission-denied')
  if (d.kind !== 'audio' || !d.path?.startsWith(`workspaces/${j.wid}/documents/${j.doc}/`) || d.path.includes('..')) throw new Refused("This isn't a recording.")
  return d as Summary & { path: string }
}

// Asked for: checked, marked as at work, and queued.
export async function startWriteOut(who: { uid: string; email?: string; emailVerified?: boolean }, data: unknown, d: Pick<Deps, 'db' | 'secret'> & { enqueue: (j: Job) => Promise<void>; now?: number }): Promise<{ run: string }> {
  const a = (data ?? {}) as Record<string, unknown>
  if (typeof a.wid !== 'string' || !ID.test(a.wid) || typeof a.doc !== 'string' || !ID.test(a.doc) || !['own', 'workspace', 'lab'].includes(String(a.paidBy))) throw new Refused('Bad request.')
  const key = typeof a.key === 'string' && a.key.length <= 400 ? a.key.trim() : undefined
  const j: Job = { wid: a.wid, doc: a.doc, run: d.db.collection('aiCalls').doc().id, uid: who.uid, paidBy: a.paidBy as PaidBy }
  const rec = await recordingFor(d.db, j)
  if ((rec.duration ?? 0) > WRITE_OUT_MAX_S) throw new Refused('A recording longer than four hours can’t be written out.')
  await mayPay(d.db, { uid: who.uid, wid: j.wid, paidBy: j.paidBy, model: WRITE_OUT_MODEL, ...(key ? { key } : {}), ...(who.email ? { email: who.email, emailVerified: !!who.emailVerified } : {}) })
  const now = d.now ?? Date.now()
  if (key && j.paidBy === 'own') await keepRunKey(d.db, j.run, key, d.secret, now)
  try {
    await d.db.runTransaction(async (tx) => {
      const was = (await tx.get(bodyRef(d.db, j))).data() as WrittenOut | undefined
      if (isWorking(was?.writing, now)) throw new Refused('It is being written out already.')
      tx.set(bodyRef(d.db, j), { lines: was?.lines ?? [], writing: { state: 'working', run: j.run, by: j.uid, at: now, updatedAt: now, done: 0, total: 0 } } satisfies WrittenOut)
    })
    await d.enqueue(j)
  } catch (e) {
    await dropRunKey(d.db, j.run).catch(() => undefined)
    if (!(e instanceof Refused)) await write(d.db, j, (w) => ({ ...w, state: 'failed', why: 'It couldn’t be started. Try again.' })).catch(() => undefined)
    throw e
  }
  return { run: j.run }
}

// What is kept changed by this run only: one asked for after it, or a recording deleted, ends it.
class Replaced extends Error {}
async function write(db: Firestore, j: Job, to: (w: NonNullable<WrittenOut['writing']>) => WrittenOut['writing'], lines?: SpokenLine[], words?: number): Promise<void> {
  await db.runTransaction(async (tx) => {
    const now = (await tx.get(bodyRef(db, j))).data() as WrittenOut | undefined
    if (now?.writing?.run !== j.run) throw new Replaced()
    tx.update(bodyRef(db, j), { writing: { ...to(now.writing), updatedAt: Date.now() }, ...(lines ? { lines } : {}) })
    if (words !== undefined) tx.update(summaryRef(db, j), { words })
  })
}

// ffmpeg on one file: only the disk and the formats a recording can be (a playlist would have it read other files or
// addresses), and nothing of ours in its environment. What it says comes back, for the pauses and the length.
function run(ffmpeg: string, args: string[], cwd: string, ms: number): Promise<string> {
  return new Promise((ok, no) => {
    const p = spawn(ffmpeg, ['-hide_banner', '-nostdin', '-protocol_whitelist', 'file', '-format_whitelist', FORMATS, ...args], { cwd, env: {}, stdio: ['ignore', 'ignore', 'pipe'] })
    let said = ''
    p.stderr.on('data', (b: Buffer) => (said = (said + b.toString()).slice(-2_000_000)))
    const late = setTimeout(() => p.kill('SIGKILL'), ms)
    p.on('error', (e) => (clearTimeout(late), no(e)))
    p.on('close', (code) => (clearTimeout(late), code === 0 ? ok(said) : no(new Error(`ffmpeg ended with ${code}`))))
  })
}
export function readPauses(said: string): { pauses: Pause[]; length: number } {
  const pauses: Pause[] = []
  let from: number | null = null
  for (const m of said.matchAll(/silence_(start|end): (-?[\d.]+)/g)) {
    if (m[1] === 'start') from = Math.max(0, Number(m[2]))
    else if (from !== null) (pauses.push({ start: from, end: Number(m[2]) }), (from = null))
  }
  const [, h, min, s] = [...said.matchAll(/time=(\d+):(\d\d):(\d\d(?:\.\d+)?)/g)].at(-1) ?? []
  const length = s === undefined ? 0 : Number(h) * 3600 + Number(min) * 60 + Number(s)
  if (from !== null) pauses.push({ start: from, end: length })
  return { pauses, length }
}
// Its stretches as small files of their own, in order, each with where it starts; the ones nobody speaks in left out.
export async function cutUp(ffmpeg: string, dir: string, ms: number): Promise<{ length: number; stretches: { t: number; seconds: number; file: string }[] }> {
  const said = await run(ffmpeg, ['-i', 'in', '-map', '0:a:0', '-af', 'silencedetect=noise=-35dB:d=0.35', '-f', 'null', '-'], dir, ms)
  const { pauses, length } = readPauses(said)
  if (!(length > 0)) throw new Error('no sound in it')
  const cuts = cutsAt(pauses, Math.min(length, WRITE_OUT_MAX_S))
  const times = cuts.length ? ['-f', 'segment', '-segment_times', cuts.join(','), '-reset_timestamps', '1'] : ['-f', 'segment', '-segment_time', '86400']
  await run(ffmpeg, ['-i', 'in', '-map', '0:a:0', '-ac', '1', '-ar', '16000', '-c:a', 'libmp3lame', '-b:a', '48k', ...times, 's%04d.mp3'], dir, ms)
  const files = (await readdir(dir)).filter((f) => /^s\d+\.mp3$/.test(f)).sort()
  const starts = [0, ...cuts]
  return {
    length,
    stretches: files.flatMap((file, i) => {
      const [t, end] = [starts[i], starts[i + 1] ?? length]
      return t === undefined || silentIn(pauses, t, end) ? [] : [{ t: firstSaid(pauses, t, end), seconds: end - t, file: join(dir, file) }]
    }),
  }
}

// OpenAI saying no for good: the rest wouldn't go either.
class Ended extends Error {}
async function ask(d: Pick<Deps, 'openai'>, key: string, file: string): Promise<string> {
  const sound = await readFile(file)
  for (let n = 1; ; n++) {
    const form = new FormData()
    form.set('model', WRITE_OUT_MODEL)
    form.set('response_format', 'json')
    form.set('file', new Blob([sound], { type: 'audio/mpeg' }), 'stretch.mp3')
    const r = await fetch(`${d.openai}/audio/transcriptions`, { method: 'POST', headers: { Authorization: `Bearer ${key}` }, body: form, signal: AbortSignal.timeout(ANSWER_MS) }).catch(() => null)
    if (r?.ok) return String(((await r.json()) as { text?: unknown }).text ?? '').trim().slice(0, SPOKEN_TEXT_MAX)
    const code = r ? (((await r.json().catch(() => null)) as { error?: { code?: string } } | null)?.error?.code ?? '') : ''
    if (r?.status === 401) throw new Ended('OpenAI didn’t take the key.')
    if (r?.status === 403 || r?.status === 404) throw new Ended(`This key can’t use ${WRITE_OUT_MODEL}.`)
    if (code === 'insufficient_quota') throw new Ended('The key’s OpenAI account has no credit left.')
    if (n === TRIES || (r && r.status < 500 && r.status !== 429)) throw new Error(`OpenAI answered ${r?.status ?? 'nothing'}`)
    await new Promise((ok) => setTimeout(ok, 1000 * 2 ** n))
  }
}

export type Wrote = 'done' | 'failed' | 'replaced'
export async function workWriteOut(j: Job, d: Deps): Promise<Wrote> {
  const dir = await mkdtemp(join(tmpdir(), 'write-out-'))
  const t0 = Date.now()
  let call: string | null = null
  let heard = 0
  let why = ''
  let failed = 0
  const lines: SpokenLine[] = []
  const inOrder = () => [...lines].sort((a, b) => a.t - b.t)
  try {
    const rec = await recordingFor(d.db, j)
    const { key, limits } = await keyFor(d.db, { id: j.run, uid: j.uid, wid: j.wid, paidBy: j.paidBy, provider: 'openai', model: WRITE_OUT_MODEL }, d.secret)
    await d.fetchFile(rec.path, join(dir, 'in'))
    const { length, stretches } = await cutUp(d.ffmpeg, dir, d.deadline - Date.now()).catch(() => {
      throw new Ended('This file’s sound couldn’t be read.')
    })
    const sent = stretches.reduce((n, s) => n + s.seconds, 0)
    call = (await hold(d.db, { source: j.paidBy, uid: j.uid, wid: j.wid, run: j.run, step: 0, provider: 'openai', model: WRITE_OUT_MODEL }, { input: 0, searches: 0, flat: writeOutMicro(sent), ...(limits ? { limits } : {}) })).call
    // What was written before stays until the first of the new comes.
    await write(d.db, j, (w) => ({ ...w, total: stretches.length }))
    let wrote = Date.now()
    let done = 0
    let writing: Promise<void> = Promise.resolve()
    const queue = [...stretches]
    const one = async () => {
      for (let s = queue.shift(); s; s = queue.shift()) {
        if (Date.now() > d.deadline - ANSWER_MS) throw new Ended('It took too long; what is here was written.')
        try {
          const text = await ask(d, key, s.file)
          heard += s.seconds
          if (text) lines.push({ t: s.t, text })
        } catch (e) {
          if (e instanceof Ended) throw e
          failed++
          lines.push({ t: s.t, text: '', failed: true })
        }
        done++
        if (Date.now() - wrote < WRITE_MS) continue
        wrote = Date.now()
        const now = done
        writing = writing.then(() => write(d.db, j, (w) => ({ ...w, done: now }), inOrder()))
        await writing
      }
    }
    // One that can't go on ends them all, once each has put down what it holds.
    const ends = await Promise.allSettled(Array.from({ length: AT_ONCE }, () => one().catch((e) => ((queue.length = 0), Promise.reject(e)))))
    const no = ends.find((e) => e.status === 'rejected')
    if (no) throw no.reason
    if (stretches.length && failed === stretches.length) throw new Ended('OpenAI didn’t answer. Try again.')
    const all = inOrder()
    await write(d.db, j, (w) => ({ ...w, state: 'done', done, total: stretches.length, ...(all.length ? {} : { why: 'Nothing is said in it.' }) }), all, wordsIn(all))
    d.log('recording written out', { run: j.run, seconds: Math.round(length), stretches: stretches.length, failed, ms: Date.now() - t0 })
    return 'done'
  } catch (e) {
    if (e instanceof Replaced) return ((why = 'replaced'), 'replaced')
    why = e instanceof Ended || e instanceof Refused || e instanceof LimitReached ? e.message : e instanceof NotAMember ? 'You are not in this workspace any more.' : 'It couldn’t be written out. Try again.'
    // Not its words: only what kind of thing went wrong.
    d.log('recording not written out', { run: j.run, kind: (e as Error).name, failed })
    const all = inOrder()
    await write(d.db, j, (w) => ({ ...w, state: 'failed', why }), all.length ? all : undefined, all.length ? wordsIn(all) : undefined).catch(() => undefined)
    return 'failed'
  } finally {
    if (call) await settle(d.db, call, { usage: { input: 0, output: 0 }, cost: writeOutMicro(heard), status: why ? 'failed' : 'done', ms: Date.now() - t0, ...(why ? { why } : {}) }).catch(() => undefined)
    await dropRunKey(d.db, j.run).catch(() => undefined)
    await rm(dir, { recursive: true, force: true })
  }
}
