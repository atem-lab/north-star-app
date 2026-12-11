// The situations' viewer (D-472, docs/specs/situations.md §7): every `*.situation.ts` by system or by page; one opened
// is the app itself in a frame at its device's size, opened on the stage by its address (`npm run situations`, this
// page at http://localhost:5290/gallery.html#view=situations), its path and every axis a switch, the words of what you
// should see, the checks that hold now, its steps played whole or one at a time, and what the frame loaded. The address
// says all of it, so what you look at can be sent as a link.
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type ReactNode } from 'react'
import { PromptPanel } from '../ui/patterns/PromptPanel'
import type { PromptEntry } from '../ui/foundation/promptModel'
import { Choice } from '../ui/primitives/Choice'
import { Button } from '../ui/primitives/Button'
import { Field } from '../ui/primitives/Field'
import { DEVICES, addressOf, type Device, type Given, type PersonKey, type Situation, type Steps } from '../situations/situation'
import styles from './Gallery.module.css'
import own from './Situations.module.css'

type Found = Situation & { file: string; id: string }
const FILES = import.meta.glob<Situation[]>('/src/**/*.situation.ts', { eager: true, import: 'default' })
const ALL: Found[] = Object.entries(FILES).flatMap(([file, list]) =>
  list.map((s) => ({ ...s, file: file.slice(1), id: `${file.replace(/^\/src\/|\.situation\.ts$/g, '')}/${s.name}` })),
)
// The stage serves this page too: only there does a frame open the app on Firebase in memory.
const ON_STAGE = import.meta.env.MODE === 'situations'
const STAGE = 'http://localhost:5290/gallery.html#view=situations'

const PERSONS: PersonKey[] = ['owner', 'editor', 'viewer', 'new', 'invited', 'asking', 'lab-admin', 'signed-out']
const SCALES = ['50', '75', '100'] as const
// How often the frame's checks and loads are read again while it's open.
const READ_MS = 500

type View = { sit: string | null; by: 'system' | 'page'; path: string | null; given: Given; frames: 'one' | 'both'; scale: (typeof SCALES)[number] }

const subscribeHash = (on: () => void) => {
  window.addEventListener('hashchange', on)
  return () => window.removeEventListener('hashchange', on)
}
const readHash = () => location.hash

// The address: `#view=situations&sit=<id>&by=page&path=…&g.person=viewer&g.theme=light&g.fault=…&g.device=phone&frames=both`.
// What the situation is given goes under `g.`: gallery.html reads `theme` and `motion` for the gallery's own look.
const G = 'g.'
function parse(hash: string): View {
  const h = new URLSearchParams(hash.slice(1))
  const get = (k: string) => h.get(G + k)
  const num = Number(get('size'))
  return {
    sit: h.get('sit'),
    by: h.get('by') === 'page' ? 'page' : 'system',
    path: h.get('path'),
    given: {
      person: (get('person') as PersonKey) ?? undefined,
      data: get('data') === 'none' ? 'none' : get('data') === 'pazar' ? 'pazar' : undefined,
      faults: h.getAll(`${G}fault`),
      theme: (get('theme') as Given['theme']) ?? undefined,
      motion: (get('motion') as Given['motion']) ?? undefined,
      size: num || undefined,
      background: (get('background') as Given['background']) ?? undefined,
      device: (get('device') as Device) ?? undefined,
    },
    frames: h.get('frames') === 'both' ? 'both' : 'one',
    scale: (SCALES as readonly string[]).includes(h.get('scale') ?? '') ? (h.get('scale') as View['scale']) : '75',
  }
}

function hashOf(v: View): string {
  const h = new URLSearchParams({ view: 'situations' })
  if (v.sit) h.set('sit', v.sit)
  if (v.by !== 'system') h.set('by', v.by)
  if (v.path) h.set('path', v.path)
  const g = v.given
  for (const k of ['person', 'data', 'theme', 'motion', 'background', 'device'] as const) if (g[k]) h.set(G + k, g[k]!)
  if (g.size) h.set(`${G}size`, String(g.size))
  for (const f of g.faults ?? []) h.append(`${G}fault`, f)
  if (v.frames !== 'one') h.set('frames', v.frames)
  if (v.scale !== '75') h.set('scale', v.scale)
  return `#${h}`
}

// What the situation gives, with what the address changed over it.
const givenOf = (s: Found, v: View): Given => {
  const g: Given = { ...s.given }
  for (const [k, val] of Object.entries(v.given)) if (val !== undefined && !(Array.isArray(val) && !val.length)) (g as Record<string, unknown>)[k] = val
  return g
}

export function Situations({ switcher }: { switcher: ReactNode }) {
  const hash = useSyncExternalStore(subscribeHash, readHash)
  const v = useMemo(() => parse(hash), [hash])
  const go = useCallback((next: Partial<View>) => void (location.hash = hashOf({ ...parse(location.hash), ...next })), [])
  const setGiven = useCallback((next: Partial<Given>) => go({ given: { ...parse(location.hash).given, ...next } }), [go])
  const s = ALL.find((x) => x.id === v.sit)

  const items = useMemo<PromptEntry[]>(() => {
    const groups = new Map<string, Found[]>()
    for (const x of ALL) {
      const key = v.by === 'system' ? x.system : x.page
      groups.set(key, [...(groups.get(key) ?? []), x])
    }
    return [...groups].flatMap(([group, list]) => [
      { key: `# ${group}`, heading: group.toUpperCase() },
      ...list.map((x) => ({
        key: x.id,
        label: x.name,
        words: `${x.path} ${x.file} ${x.system} ${x.page}`,
        indent: true,
        current: x.id === v.sit,
        hint: x.given?.faults?.length ? 'fault' : undefined,
        // A new situation opens as written: the switches go back to it.
        onSelect: () => go({ sit: x.id, path: null, given: {} }),
      })),
    ])
  }, [v.by, v.sit, go])

  return (
    <div className={styles.page}>
      <aside className={styles.side} aria-label="Situations">
        {switcher}
        <div className={styles.sideTabs}>
          <Choice label="by" bare options={['system', 'page'] as const} value={v.by} onChange={(by) => go({ by })} />
          <span className={styles.faint}>{ALL.length} situations</span>
        </div>
        <PromptPanel items={items} ariaLabel="Situations" prompt="find a situation…" onClose={() => {}} start={v.sit ?? undefined} /> {/* kit-ok: the page's own list, always open, as the gallery's */}
      </aside>
      <main className={styles.doc}>
        {!ON_STAGE ? (
          <p className={styles.note}>
            A situation opens the app on Firebase in memory: run <code>npm run situations</code> and open {STAGE}
          </p>
        ) : !s ? (
          <p className={styles.faint}>Pick a situation on the left: the app opens in it, by its address.</p>
        ) : (
          <Opened key={`${s.id}${hash}`} s={s} v={v} go={go} setGiven={setGiven} />
        )}
      </main>
    </div>
  )
}

function Opened({ s, v, go, setGiven }: { s: Found; v: View; go: (n: Partial<View>) => void; setGiven: (n: Partial<Given>) => void }) {
  const given = givenOf(s, v)
  const path = v.path ?? s.path
  const address = addressOf({ path, given })
  const device = DEVICES[given.device ?? 'laptop']
  const k = Number(v.scale) / 100
  const frame = useRef<HTMLIFrameElement>(null)
  const [pathTyped, setPathTyped] = useState(path)
  const faults = (given.faults ?? []).join(' ')
  const [faultsTyped, setFaultsTyped] = useState(faults)
  const loads = useRef(0)
  const [again, setAgain] = useState(0)
  const steps = useStepper(frame, s, () => loads.current, () => setAgain((n) => n + 1))
  const seen = useFrameReading(frame, given)

  const other = given.theme === 'light' ? 'dark' : 'light'
  const frameAt = (theme?: Given['theme']) => (
    <div className={own.device} style={{ width: device.width * k, height: device.height * k }}>
      <iframe
        ref={theme ? undefined : frame}
        key={`${address}/${again}`}
        className={own.frame}
        style={{ width: device.width, height: device.height, transform: `scale(${k})` }}
        src={theme ? addressOf({ path, given: { ...given, theme } }) : address}
        title={s.name}
        onLoad={theme ? undefined : () => void loads.current++}
      />
    </div>
  )

  return (
    <article className={styles.article}>
      <header className={styles.docHead}>
        <h1 className={styles.docName}>{s.name}</h1>
        <div className={styles.docMeta}>
          <span className={styles.faint}>
            {s.system} · {s.page} · {s.file}
            {s.from ? ` · ${s.from}` : ''}
          </span>
        </div>
        <p className={styles.docNote}>{s.sees}</p>
      </header>

      <section className={styles.sec}>
        <div className={own.axes}>
          <Field label="path" size="sm" value={pathTyped} onChange={setPathTyped} onEnter={(p) => go({ path: p === s.path ? null : p })} />
          <Choice label="person" options={PERSONS} value={given.person ?? 'owner'} onChange={(person) => setGiven({ person })} />
          <Choice label="data" options={['pazar', 'none'] as const} value={given.data ?? 'pazar'} onChange={(data) => setGiven({ data })} />
          <Choice label="theme" options={['dark', 'light', 'system'] as const} value={given.theme ?? 'dark'} onChange={(theme) => setGiven({ theme })} />
          <Choice label="motion" options={['full', 'reduced', 'system'] as const} value={given.motion ?? 'full'} onChange={(motion) => setGiven({ motion })} />
          <Choice label="size" options={['75', '100', '125', '150'] as const} value={String(given.size ?? 100) as '100'} onChange={(size) => setGiven({ size: Number(size) })} />
          <Choice label="background" options={['on', 'off'] as const} value={given.background ?? 'on'} onChange={(background) => setGiven({ background })} />
          <Choice label="device" options={Object.keys(DEVICES) as Device[]} value={given.device ?? 'laptop'} onChange={(device) => setGiven({ device })} />
          <Field label="faults: door:name:how, spaces between" size="sm" placeholder="faults: door:name:how" value={faultsTyped} onChange={setFaultsTyped} onEnter={(f) => setGiven({ faults: f.split(/\s+/).filter(Boolean) })} />
          <Choice label="frames" options={['one', 'both'] as const} value={v.frames} onChange={(frames) => go({ frames })} />
          <Choice label="scale" options={SCALES} value={v.scale} onChange={(scale) => go({ scale })} />
        </div>
        <p className={styles.faint}>
          {address}
          {given.os ? ' · the computer’s own preferences are the runner’s only' : ''}
        </p>
      </section>

      <div className={own.frames}>
        {frameAt()}
        {v.frames === 'both' && frameAt(other)}
      </div>

      <section className={styles.sec}>
        <div className={styles.secHead}>
          <span className={styles.secName}>CHECKS</span>
        </div>
        <ul className={own.list}>
          {seen.checks.map((c) => (
            <li key={c.what} data-ok={c.ok}>
              {c.ok ? 'holds' : 'fails'} · {c.what}
            </li>
          ))}
          <li className={styles.faint}>still under reduced motion, Tab: in `npm run check:situations` only (pictures and real keys)</li>
        </ul>
      </section>

      <section className={styles.sec}>
        <div className={styles.secHead}>
          <span className={styles.secName}>STEPS</span>
          <span className={styles.secTools}>
            <Button onClick={steps.play} disabled={!s.steps}>
              play
            </Button>
            <Button onClick={steps.next} disabled={!s.steps}>
              one step
            </Button>
            <Button onClick={steps.back} disabled={!steps.log.length}>
              back
            </Button>
          </span>
        </div>
        {!s.steps ? (
          <p className={styles.faint}>none: arriving is the situation</p>
        ) : (
          <ul className={own.list}>
            {steps.log.map((l, i) => (
              <li key={i} data-ok={l.ok}>
                {String(i + 1).padStart(2, '0')} {l.what}
              </li>
            ))}
            {steps.result && <li data-ok={steps.result.ok}>{steps.result.ok ? 'done: every check held' : steps.result.why}</li>}
          </ul>
        )}
        <p className={styles.faint}>the clock: the browser’s own (the time axis comes later)</p>
      </section>

      <section className={styles.sec}>
        <div className={styles.secHead}>
          <span className={styles.secName}>LOADED · {seen.loads.length}</span>
        </div>
        <ul className={own.list}>
          {seen.loads.map((l, i) => (
            <li key={i} data-ok={!l.failed}>
              {l.kind} · {l.name}
              {l.ms !== undefined ? ` · ${l.ms} ms` : ''}
              {l.docs !== undefined ? ` · ${l.docs} docs` : ''}
              {l.n !== undefined ? ` · ×${l.n}` : ''}
              {l.failed ? ' · failed' : ''}
            </li>
          ))}
        </ul>
      </section>
    </article>
  )
}

type Load = { kind: string; name: string; ms?: number; docs?: number; n?: number; failed?: boolean }
type FrameWindow = Window & { __loads?: Load[]; __curtain?: { getState: () => { revealed: boolean } } }

// The checks every situation holds that the frame can tell by itself (§5), and what it loaded, read again while open.
function useFrameReading(frame: React.RefObject<HTMLIFrameElement | null>, given: Given) {
  const [seen, setSeen] = useState<{ checks: { what: string; ok: boolean }[]; loads: Load[] }>({ checks: [], loads: [] })
  const errors = useRef<string[]>([])
  useEffect(() => {
    let hooked: Window | null = null
    const read = () => {
      const w = frame.current?.contentWindow as FrameWindow | null
      if (!w?.document?.body) return
      if (hooked !== w) {
        hooked = w
        errors.current = []
        w.addEventListener('error', (e) => errors.current.push(e.message))
        w.addEventListener('unhandledrejection', (e) => errors.current.push(String((e.reason as Error)?.message ?? e.reason)))
      }
      const html = w.document.documentElement
      const text = w.document.body.innerText.trim()
      const theme = given.theme === 'light' ? 'light' : given.theme === 'dark' ? 'dark' : null
      const motion = given.motion === 'reduced' ? 'reduced' : given.motion === 'full' ? 'full' : null
      const checks = [
        { what: 'the page shows', ok: !!w.__curtain?.getState().revealed || !w.document.querySelector('[data-curtain]') },
        { what: 'never a blank page', ok: text.length > 0 },
        { what: 'no error on the page', ok: !errors.current.length || !!given.faults?.length },
        { what: 'no waiting word written by hand', ok: !/\b(?:loading|saving|sending)\s*(?:…|\.\.\.)/i.test(text) }, // kit-ok: the check for a waiting word, not one
        ...(theme ? [{ what: `the theme is ${theme}`, ok: html.dataset.theme === theme }] : []),
        ...(motion ? [{ what: `motion is ${motion}`, ok: html.dataset.motion === motion }] : []),
      ]
      if (errors.current.length) checks.push({ what: `errors: ${errors.current.slice(-2).join(' · ')}`, ok: !!given.faults?.length })
      setSeen({ checks, loads: [...(w.__loads ?? [])] })
    }
    const t = setInterval(read, READ_MS)
    return () => clearInterval(t)
  }, [frame, given.theme, given.motion, given.faults])
  return seen
}

// The situation's steps run on the frame, as the runner runs them in headless Chrome: played whole, or one helper at a
// time (`one step`); `back` opens the situation again and plays up to the step before. A function given to `read` runs
// in the frame, as it does there.
function useStepper(frame: React.RefObject<HTMLIFrameElement | null>, s: Found, loads: () => number, reopen: () => void) {
  const [log, setLog] = useState<{ what: string; ok: boolean }[]>([])
  const [result, setResult] = useState<{ ok: boolean; why?: string } | null>(null)
  const run = useRef<{ allowed: number; wake: (() => void) | null; going: boolean }>({ allowed: 0, wake: null, going: false })

  const start = useCallback(
    (allowed: number) => {
      const r = run.current
      r.allowed = allowed
      if (r.going) return r.wake?.()
      r.going = true
      setLog([])
      setResult(null)
      const win = () => frame.current?.contentWindow as FrameWindow
      const text = () => win().document.body.innerText.replace(/\s+/g, ' ').trim()
      let done = 0
      const step = async <T,>(what: string, go: () => Promise<T> | T): Promise<T> => {
        while (done >= run.current.allowed) await new Promise<void>((wake) => (run.current.wake = wake))
        done++
        try {
          const out = await go()
          setLog((l) => [...l, { what, ok: true }])
          return out
        } catch (e) {
          setLog((l) => [...l, { what, ok: false }])
          throw e
        }
      }
      const until = async (what: string, ok: () => Promise<boolean> | boolean, ms = 10000) => {
        for (const end = Date.now() + ms; !(await ok()); ) {
          if (Date.now() > end) throw new Error(`${what} (waited ${ms} ms)`)
          await new Promise((r) => setTimeout(r, 100))
        }
      }
      const api: Steps = {
        page: frame.current,
        text: async () => text(),
        until: (what, ok, ms) => step(`until ${what}`, () => until(what, ok, ms)),
        sees: (words, ms) => step(`sees “${words}”`, () => until(`it should say “${words}”`, () => text().includes(words), ms)),
        press: (words) =>
          step(`press “${words}”`, () => {
            const el = [...win().document.querySelectorAll<HTMLElement>('button, a, [role=button]')].reverse().find((e) => e.textContent?.trim() === words || e.getAttribute('aria-label') === words)
            if (!el) throw new Error(`nothing to press says “${words}”`)
            el.click()
          }),
        key: (key) =>
          step(`key ${key}`, () => {
            const t = win().document.activeElement ?? win().document.body
            for (const type of ['keydown', 'keyup']) t.dispatchEvent(new (win() as unknown as typeof globalThis).KeyboardEvent(type, { key, bubbles: true }))
          }),
        type: (text) =>
          step(`type “${text}”`, () => {
            // As React sees typing: the value set through the element's own setter, then an input event.
            const el = win().document.activeElement as HTMLInputElement | null
            if (!el || !('value' in el)) throw new Error('nothing to type into')
            const set = Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el), 'value')?.set
            set?.call(el, el.value + text)
            el.dispatchEvent(new (win() as unknown as typeof globalThis).Event('input', { bubbles: true }))
          }),
        reload: () =>
          step('reload', async () => {
            win().location.reload()
            await new Promise((r) => setTimeout(r, READ_MS))
            await until('the page should show again', () => !!win()?.document?.body && (!!win().__curtain?.getState().revealed || !win().document.querySelector('[data-curtain]')))
          }),
        read: (fn, arg) => Promise.resolve((win() as unknown as { eval: (code: string) => (a: unknown) => never }).eval(`(${fn.toString()})`)(arg)),
        loads: async () => loads(),
        check: (what, ok) => {
          if (!ok) throw new Error(what)
        },
        offline: () => step('offline', () => Promise.reject(new Error('going offline: in npm run check:situations only'))),
      }
      void s.steps!(api).then(
        () => setResult({ ok: true }),
        (e: Error) => setResult({ ok: false, why: e.message }),
      ).finally(() => (run.current.going = false))
    },
    [frame, s, loads],
  )

  return {
    log,
    result,
    play: () => start(Infinity),
    next: () => start(run.current.going ? run.current.allowed + 1 : 1),
    // Opened again, then played to the step before.
    back: () => {
      const to = Math.max(0, log.length - 1)
      run.current = { allowed: 0, wake: null, going: false }
      reopen()
      setLog([])
      setResult(null)
      if (to) setTimeout(() => start(to), READ_MS * 4)
    },
  }
}
