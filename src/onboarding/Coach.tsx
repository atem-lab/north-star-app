// The coach (D-315, docs/specs/onboarding.md §5.1, §5.6): mounted once inside a workspace (and once on the workspaces
// page, where there's no workspace), it starts the seen-state, the events and the busy watch, runs the queue, and draws
// whatever is due. A lesson never opens by itself: the welcome, a lesson or what's new, once due (its trigger, its calm,
// nothing busy), waits as the lesson chip at the top right (Waiting; the queue's slot freed, nothing counted seen);
// resting on a thing that has a lesson shows the same chip beside it (Resting); `watch` from either, a note from the
// guide or the finder (`playNote`), plays it in the player docked at the top right (Pages), the page usable beside it.
// Also the workspaces page's empty state (its framed choices), the kind guide beside the `+` menu (KindGuide) and the
// `?` guide, a book (Guide). Everything portals to <body>; every surface stops presses from reaching the canvas.
//
// What the queue doesn't draw: the kind guide and the empty state. They never block anything else (the choices stay
// while the page has no workspace; the kind guide lives as long as the `+` menu), so the coach keeps them itself, off
// the queue's one slot: the empty state from its trigger (and `doneWhen`, which marks it seen), the kind guide while its
// menu is on screen and it isn't hidden for good.
import { useContext, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import { AnimatePresence } from 'motion/react'
import { useAuth } from '../data/auth'
import { usePresence } from '../data/presence'
import { useDoc } from '../data/hooks'
import type { Member } from '../data/model'
import { WorkspaceContext } from '../views/workspace/canvas/context'
import { useFind } from '../views/workspace/find/find'
import { openPlace, usePlace } from '../views/workspace/places/placeStore'
import { useProgress } from './progress'
import { startEvents, stopEvents, onLearn, learn } from './events'
import { readBusy, startBusy } from './busy'
import { createQueue, hintWaits, matches, pagesFor, type LearnEvent, type Shown } from './queue'
import { LESSONS, lessonById, type GuideLesson, type Lesson as LessonData, type LineLesson, type PagedLesson } from './lessons'
import { newest, releases, setReleases, type Release } from './releases'
import { fitsRole, planNews, roleHere, whoIs } from './audience'
import type { Audience } from './seenMerge'
import { newsPages, welcomePages, type Fill } from './words'
import type { PagesEnd } from './Pages'
import { PartView } from '../ui/patterns/PartView'
import { NOT_FETCHED } from '../state/reload'
import { useWork } from '../state/work'
import { disposeDemoPool, preloadDemo } from './Demo'
import { Choices } from './Choices'
import { KindGuide } from './KindGuide'
import { useGuideRole, useGuideShown } from './guideState'
import { AREA_NAME } from './guideModel'
import { isTyping } from '../ui/foundation/focus'
import { firstName } from '../model/words'
import { installedOf } from '../model/installed'
import { usesOf } from '../model/uses'
import { SESSION_KEY, keepSession, readSession } from '../state/local'
import { guideBook, lessonPlayer, sampleReleases } from './onboarding.parts'
import { useNotes } from './teach'
import { Resting } from './Resting'
import { Waiting, type WaitingItem } from './Waiting'

// Off the queue (see above).
const OFF_QUEUE = (l: LessonData) => l.format === 'guide' || l.format === 'empty'
const QUEUED = LESSONS.filter((l) => !OFF_QUEUE(l))
const HINTS = LESSONS.filter((l): l is LineLesson => l.format === 'empty')
const KIND_GUIDE = lessonById('kind-guide')!
const WHATS_NEW = 'whats-new'

// Done → next (onboarding.md §4.3): after a lesson goes, its break (320 ms) and 300 ms of nothing before the next.
const AFTER_MS = 320 + 300
const TICK_MS = 150
// Open menus and lists, over which no empty state draws.
const MENUS = '[data-learn="plus-menu"], [role="menu"], [role="listbox"]'
// The pointer resting on the side nav this long is `sidenav-rest`.
const REST_MS = 600

const editable = (el: Element | null) => isTyping(el)
const inFocus = () => new URLSearchParams(location.search).has('focus')

// What a piece kind is called on screen (never "kanban", D-301).
const KIND_WORDS: Record<string, string> = { kanban: 'deck' }

// Dev only: `?release=sample` (kept for the tab in sessionStorage, as the app drops the query on its way in) puts
// releases.sample.ts in place of the shipped list, for the what's-new flows and shots; `?release=off` takes it out.
// Production builds have no branch here: the sample is never in the app's chunks.
const DEV_RELEASE_KEY = SESSION_KEY.devRelease
const devRelease: Promise<void> | null = import.meta.env.DEV ? sampleIfAsked() : null
function sampleIfAsked(): Promise<void> | null {
  if (typeof location === 'undefined') return null
  const q = new URLSearchParams(location.search).get('release')
  if (q === 'sample' || q === 'off') keepSession(DEV_RELEASE_KEY, q === 'sample' ? 'sample' : null)
  // Storage blocked: only while the address asks for it.
  if (readSession(DEV_RELEASE_KEY) !== 'sample' && q !== 'sample') return null
  return sampleReleases?.load().then((m) => setReleases(m.SAMPLE_RELEASES)) ?? null
}

// The dev-only handle devMount.tsx drives (O5's shots; O6 has the real mount).
export type CoachDev = {
  // Played at the top right (a lesson, the welcome), or what's new; null: nothing.
  force(s: Shown | null): void
  news(pages: Release[] | null): void
  // Waiting as the chip at the top right.
  wait(s: Shown | null): void
  guide(open: boolean): void
  kind(open: boolean): void
  // The real queue's surfaces hidden (only what's forced shows).
  quiet(on: boolean): void
}
export const coachDev: { current: CoachDev | null } = { current: null }

// The side nav's `?` (onboarding.md §4.6): opens (or closes) the guide as the key does, through the mounted coach.
const guideToggle: { current: (() => void) | null } = { current: null }
export const openGuide = () => guideToggle.current?.()
// Plays a note by its id in the player at the top right, for the finder's notes.
const noteToggle: { current: ((id: string) => void) | null } = { current: null }
export const playNote = (id: string) => noteToggle.current?.(id)

// What's due, waiting as a chip; and what plays at the top right.
type Due = { key: string; shown?: Shown; news?: Release[] }

export function Coach() {
  const store = useContext(WorkspaceContext)
  const { user } = useAuth()
  const uid = user?.id ?? null
  const noop = () => () => {}
  const workspace = useSyncExternalStore(store?.subscribe ?? noop, () => store?.get().workspace ?? null)
  // The bundles installed here, their ids in one string (the same while they are): a lesson colours their words too.
  const installedKey = useSyncExternalStore(store?.subscribe ?? noop, () => (store ? [...installedOf(store.get(), usesOf(store.get().workspace))].join(' ') : ''))
  const installed = useMemo(() => (installedKey ? installedKey.split(' ') : []), [installedKey])
  const peers = usePresence((s) => s.peers)

  // Who this person is to the onboarding, as decided at the first canvas-open (else what the seen-state says).
  const audience = useRef<Audience>('new')
  const role = workspace && uid ? roleHere(workspace, uid) : store ? null : 'owner'
  const roleRef = useRef(role)
  roleRef.current = role
  // The side nav's `?` dot counts only what `?` lists for this person here.
  useEffect(() => useGuideRole.setState({ role }), [role])

  const [guideOpen, setGuideOpen] = useState(false)
  const guideOpenRef = useRef(false)
  guideOpenRef.current = guideOpen
  useEffect(() => useGuideShown.setState({ open: guideOpen }), [guideOpen])
  // The book is a part (onboarding.parts): open once it's here; a failure opens nothing and the foot says why (D-453),
  // `?` again asks again.
  const showGuide = () => {
    if (guideBook.now()) return setGuideOpen(true)
    guideBook
      .load()
      .then(() => setGuideOpen(true))
      .catch(() => didntOpen('Opening the guide', 'The guide didn’t open'))
  }
  // Where focus was before `?` (or a note played from it): it goes back there when that's done.
  const returnTo = useRef<HTMLElement | null>(null)
  const restoreFocus = () => {
    const el = returnTo.current
    returnTo.current = null
    requestAnimationFrame(() => {
      if (el?.isConnected) el.focus({ preventScroll: true })
    })
  }
  const holdUntil = useRef(0)
  const modalRef = useRef(false)

  // The seen-state for the signed-in person (before the events, so the queue can become ready).
  useEffect(() => {
    if (uid) useProgress.getState().startFor(uid)
    else void useProgress.getState().stop()
  }, [uid])

  // The demos' one frame, made once the page is idle, in a workspace with tips on (demoPool.ts).
  const tipsOff = useProgress((s) => s.tipsOff)
  const loaded = useProgress((s) => s.loaded)
  // Tips going off or the coach going: the frame goes too (now, or when the demo holding it gives it back).
  useEffect(() => {
    if (!store || !loaded || tipsOff) return
    const cancel = preloadDemo()
    return () => {
      cancel()
      disposeDemoPool()
    }
  }, [store, loaded, tipsOff])

  // The events and the busy watch, while mounted (both count their starts).
  useEffect(() => {
    void startEvents()
    const offBusy = startBusy()
    return () => {
      stopEvents()
      offBusy()
    }
  }, [])

  const queue = useMemo(
    () =>
      createQueue({
        lessons: QUEUED,
        now: () => Date.now(),
        getBusy: () => readBusy({ modal: modalRef.current || Date.now() < holdUntil.current }),
        getProgress: () => useProgress.getState(),
        getRole: () => roleRef.current,
        getAudience: () => useProgress.getState().state?.audience ?? audience.current,
        isLoaded: () => useProgress.getState().loaded,
        pageIf: (c) => (c === 'has-tasks-button' ? !!document.querySelector('[data-learn="tasks"]') || hasDecks(store) : true),
        markSeen: (id, v) => useProgress.getState().markSeen(id, v),
      }),
    // One queue per mount.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [],
  )
  const queued = useSyncExternalStore(queue.subscribe, queue.current)
  const [quiet, setQuiet] = useState(false)

  // Ticks only while something waits or a `✓ done` is counting down (readBusy costs on a big canvas).
  useEffect(() => {
    const t = setInterval(() => {
      const c = queue.current()
      if (queue.queued().length > 0 || c?.doneAt !== undefined) queue.tick()
    }, TICK_MS)
    return () => clearInterval(t)
  }, [queue])

  // A lesson the queue would show waits as a chip instead, not counted seen; the queue's slot freed for the next.
  const [due, setDue] = useState<Due[]>([])
  const [docked, setDocked] = useState<Due | null>(null)
  // The player is a part (onboarding.parts): asked for as a chip shows; if it can't come when `watch` is pressed, the
  // lesson goes back to waiting and the foot says why.
  useEffect(() => {
    if (!docked || lessonPlayer.now()) return
    lessonPlayer.load().catch(() => {
      setDocked(null)
      didntOpen('Opening a lesson', 'The lesson didn’t open')
    })
  }, [docked])
  modalRef.current = guideOpen || !!docked
  useEffect(() => {
    if (quiet || !queued || queued.via === 'play' || queued.doneAt !== undefined) return
    if (queued.lesson.format !== 'welcome' && queued.lesson.format !== 'lesson') return
    const shown = queued
    setDue((d) => (d.some((x) => x.key === shown.lesson.id) ? d : [...d, { key: shown.lesson.id, shown }]))
    queue.release(shown.lesson.id)
  }, [queued, quiet, queue])

  // A lesson played gone: its break and a gap before the queue offers the next.
  const wasDocked = useRef(false)
  useEffect(() => {
    if (wasDocked.current && !docked) holdUntil.current = Date.now() + AFTER_MS
    wasDocked.current = !!docked
  }, [docked])

  // ── What's new, the welcome's start, the empty states ──────────────────────────────────────────────────────────────
  const [news, setNews] = useState<Release[] | null>(null)
  const newsRef = useRef(news)
  newsRef.current = news
  const [hints, setHints] = useState<Record<string, true>>({})
  const [kindOpen, setKindOpen] = useState(false)

  const decide = () => {
    // Dev only: the sample release loads first (its import), then this runs.
    if (devRelease) return void devRelease.then(decideNow)
    decideNow()
  }
  const decideNow = () => {
    const p = useProgress.getState()
    const w = store?.get()
    if (!uid || !w || newsRef.current) return
    const plan = planNews({ hasDoc: p.hadDoc || !!p.state, lastRelease: p.lastRelease, tipsOff: p.tipsOff }, releases(), (id) => lessonById(id)?.v)
    if (plan.kind === 'begin') {
      // New (or invited, or an old account with no doc): the welcome comes from the queue's own trigger; what's new
      // is all of today for them.
      const who = whoIs({ uid, hasDoc: false, firstWorkspace: { ownerId: w.workspace.ownerId, pieceCount: piecesNow(store) } })
      audience.current = who === 'invited' ? 'invited' : 'new'
      p.begin(audience.current, plan.lastRelease)
      return
    }
    if (p.state?.audience) audience.current = p.state.audience
    if (plan.kind === 'set') return p.setLastRelease(plan.lastRelease)
    if (plan.kind === 'none') return
    // Armed now: their lessons show on first use as NEW (and in `?`, its dot on), whatever happens to the modal.
    if (plan.arm.length) p.arm(plan.arm)
    // Tips off: no modal; given all the same (the dot says there's something new).
    if (!plan.modal) return p.setLastRelease(plan.lastRelease)
    setNews(plan.releases)
  }

  useEffect(() => {
    const onEvent = (e: LearnEvent) => {
      if (e.event === 'canvas-open') {
        if (useProgress.getState().loaded) decide()
        else {
          const off = useProgress.subscribe((s) => {
            if (!s.loaded) return
            off()
            decide()
          })
        }
      }
      // The empty states: shown by their trigger (for this person, unseen, tips on), gone (and seen) when done.
      const p = useProgress.getState()
      // Marked seen here, not in the state's updater: React runs updaters while rendering, and a store write there
      // redraws other components mid-render (GuideTool's dot).
      for (const l of HINTS) if (l.doneWhen?.some((t) => matches(t, e)) && (p.seen[l.id] ?? 0) < l.v) p.markSeen(l.id, l.v)
      setHints((h) => {
        let next = h
        for (const l of HINTS) {
          if (l.doneWhen?.some((t) => matches(t, e))) {
            if (next[l.id]) {
              next = { ...next }
              delete next[l.id]
            }
            continue
          }
          if (l.trigger.some((t) => matches(t, e)) && !next[l.id] && (p.seen[l.id] ?? 0) < l.v && !p.tipsOff && fitsRole(l.roles, roleRef.current))
            next = { ...next, [l.id]: true }
        }
        return next
      })
      // The kind guide: watched while the `+` menu is up.
      if (e.event === 'plus-open') setKindOpen(true)
      queue.onEvent(e)
    }
    return onLearn(onEvent)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [queue, uid, store])

  // What's new waits for a free moment on the canvas: no focus, nothing busy, nothing else of the coach's. A welcome
  // still due (a doc whose `welcome` was never ended, after a release) goes first: queued, it hasn't taken the slot yet
  // in its calm; what's new then waits after it.
  useEffect(() => {
    if (!news) return
    const t = setInterval(() => {
      const b = readBusy()
      const welcomeWaits = queue.current()?.lesson.id === 'welcome' || queue.queued().includes('welcome')
      if (!welcomeWaits && !inFocus() && !guideOpenRef.current && !Object.values(b).some(Boolean)) {
        setDue((d) => (d.some((x) => x.key === WHATS_NEW) ? d : [...d, { key: WHATS_NEW, news }]))
        clearInterval(t)
      }
    }, 500)
    return () => clearInterval(t)
  }, [news, queue])

  // ── `?`, and the side nav's rest ───────────────────────────────────────────────────────────────────────────────────
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== '?' || e.metaKey || e.ctrlKey || e.altKey || e.defaultPrevented) return
      if (editable(document.activeElement) || editable(e.target as Element)) return
      e.preventDefault()
      toggle()
    }
    const toggle = () => {
      if (guideOpenRef.current) {
        setGuideOpen(false)
        restoreFocus()
        return
      }
      returnTo.current = document.activeElement as HTMLElement | null
      showGuide()
      learn('guide-open')
    }
    guideToggle.current = toggle
    let timer: ReturnType<typeof setTimeout> | undefined
    let on = false
    const onMove = (e: PointerEvent) => {
      const over = !!(e.target as Element | null)?.closest?.('[data-learn="sidenav"]')
      if (over === on) return
      on = over
      clearTimeout(timer)
      if (over) timer = setTimeout(() => learn('sidenav-rest'), REST_MS)
    }
    addEventListener('keydown', onKey)
    addEventListener('pointermove', onMove, { passive: true })
    return () => {
      removeEventListener('keydown', onKey)
      removeEventListener('pointermove', onMove)
      clearTimeout(timer)
      if (guideToggle.current === toggle) guideToggle.current = null
    }
  }, [])

  // ── The kind guide's menu and row ──────────────────────────────────────────────────────────────────────────────────
  // Whether it shows is decided once, when the `+` menu opens, and holds until the menu closes (so `[hide guide]`'s
  // `guide hidden · ? brings it back` line stays). `?`'s kind-guide row brings it back on the next `+` (this tab).
  const [menu, setMenu] = useState<{ rect: DOMRect; row: string | null } | null>(null)
  const kindAgain = useRef(false)
  const kindDueNow = () => {
    const p = useProgress.getState()
    return !p.tipsOff && fitsRole(KIND_GUIDE.roles, roleRef.current) && ((p.seen[KIND_GUIDE.id] ?? 0) < KIND_GUIDE.v || kindAgain.current)
  }
  useEffect(() => {
    if (!kindOpen || !kindDueNow()) {
      setMenu(null)
      if (kindOpen) setKindOpen(false)
      return
    }
    let hovered: string | null = null
    const over = (e: PointerEvent) => {
      const row = (e.target as Element | null)?.closest?.('[data-learn="plus-menu"] [data-key]') as HTMLElement | null
      if (row) hovered = row.dataset.key ?? null
    }
    addEventListener('pointerover', over, { passive: true })
    let misses = 0
    let seenMenu = false
    // Polled: the menu's rect follows it as its panel grows or scrolls, its row as the pointer or the keys move.
    const t = setInterval(() => {
      const el = document.querySelector<HTMLElement>('[data-learn="plus-menu"]')
      if (!el) {
        // The menu is gone (or never came): the guide goes with it.
        if (seenMenu || ++misses > 10) {
          setKindOpen(false)
          setMenu(null)
        }
        return
      }
      seenMenu = true
      const active = document.activeElement as HTMLElement | null
      const keyed = active && el.contains(active) ? active.dataset.key : undefined
      const first = el.querySelector<HTMLElement>('[data-first][data-key]')?.dataset.key
      const rect = el.getBoundingClientRect()
      const row = keyed ?? hovered ?? first ?? null
      setMenu((m) => (m && m.row === row && m.rect.x === rect.x && m.rect.y === rect.y && m.rect.width === rect.width && m.rect.height === rect.height ? m : { rect, row }))
    }, 100)
    return () => {
      clearInterval(t)
      removeEventListener('pointerover', over)
    }
    // Decided once per opening.
  }, [kindOpen])

  // The workspace's maker's name, for the invited welcome (`{owner} started this workspace`): from the people list
  // (members/{uid}), read only for an invited person in someone else's workspace; else from who's here.
  // Listened to only while the welcome waits or shows.
  const invited = useProgress((s) => s.state?.audience) === 'invited'
  const ownerId = workspace?.ownerId
  const welcomeDue = due.some((d) => d.key === 'welcome') || docked?.key === 'welcome' || queued?.lesson.id === 'welcome' || queue.queued().includes('welcome')
  const ownerDoc = useDoc<Member>(invited && welcomeDue && store && ownerId && ownerId !== uid ? `workspaces/${store.get().wid}/members/${ownerId}` : null).data

  // ── Names and handlers ─────────────────────────────────────────────────────────────────────────────────────────────
  const names: Fill = useMemo(() => {
    const owner = ownerDoc?.name || peers.find((p) => p.uid === ownerId)?.name || (ownerId && ownerId === uid ? (user?.name ?? undefined) : undefined)
    const peer = peers.find((p) => p.uid !== uid)?.name
    return { owner: owner && firstName(owner), peer: peer && firstName(peer) }
  }, [ownerId, ownerDoc, peers, uid, user])

  const endNews = ({ go }: PagesEnd) => {
    setNews(null)
    useProgress.getState().setLastRelease(newest())
    // Opened, never closed (the side view may already be open).
    if (go === 'side-view') void (usePlace.getState().open !== 'tasks' && openPlace('tasks'))
    else if (go === 'finder') useFind.setState({ open: true })
    else if (go === 'guide') showGuide()
    else if (go === 'crumb-prompt') document.querySelector<HTMLElement>('[data-learn="crumb"]')?.click()
    if (returnTo.current && go !== 'guide') restoreFocus()
  }
  // A note played at the top right, from a chip, the guide or the finder.
  const audienceNow = () => useProgress.getState().state?.audience ?? audience.current
  const pageIfNow = (c: string) => (c === 'has-tasks-button' ? !!document.querySelector('[data-learn="tasks"]') || hasDecks(store) : true)
  const play = (id: string) => {
    setGuideOpen(false)
    if (id === WHATS_NEW) {
      // Replayed: the newest release's changes, if it has any.
      const latest = releases().slice(0, 1)
      if (newsPages(latest).length) setDocked({ key: WHATS_NEW, news: latest })
      return
    }
    if (id === KIND_GUIDE.id) {
      // Its rows as pages (the kinds the `+` here has), and it shows again beside the next `+`.
      kindAgain.current = true
      const where = inFocus() ? 'plane' : 'canvas'
      const rows = (KIND_GUIDE as GuideLesson).rows.filter((r) => r.where === where || r.where === 'both')
      const pages = rows.map((r) => {
        const t = r.label.replace(/…$/, '')
        return { title: t[0].toUpperCase() + t.slice(1), body: r.lines.join(' '), scene: r.scene }
      })
      const lesson: PagedLesson = { ...(KIND_GUIDE as GuideLesson), format: 'lesson', pages }
      setDocked({ key: KIND_GUIDE.id, shown: { lesson, pages, payload: {}, isNew: false, via: 'play', since: Date.now() } })
      return
    }
    const l = lessonById(id)
    if (!l || (l.format !== 'welcome' && l.format !== 'lesson')) return
    const pages = pagesFor(l, roleRef.current, audienceNow(), {}, pageIfNow)
    if (!pages.length) return
    setDocked({ key: id, shown: { lesson: l, pages, payload: {}, isNew: false, via: 'play', since: Date.now() } })
  }
  const watch = (key: string) => {
    const d = due.find((x) => x.key === key)
    if (d) setDocked(d)
  }
  const endDocked = ({ how, go }: PagesEnd) => {
    const d = docked
    if (!d) return
    setDocked(null)
    setDue((all) => all.filter((x) => x.key !== d.key))
    if (d.news) return endNews({ how, go })
    const l = d.shown?.lesson
    if (!l) return
    useProgress.getState().markSeen(l.id, l.v)
    if (l.format === 'welcome') useProgress.getState().setWelcome(how === 'skipped' ? 'skipped' : 'done')
    // A note played from `?` gives focus back to where it was before the guide.
    if (returnTo.current) restoreFocus()
  }
  useEffect(() => {
    noteToggle.current = play
    return () => {
      if (noteToggle.current === play) noteToggle.current = null
    }
  })
  const notes = useNotes()
  const fillFor = (sh: Shown): Fill => ({ ...names, piece: sh.payload.kind ? (KIND_WORDS[sh.payload.kind as string] ?? (sh.payload.kind as string)) : undefined })
  // What's due, as the chips at the top right.
  const waitingItems: WaitingItem[] = due.map((d) => {
    if (d.news) {
      const n = d.news.reduce((k, r) => k + r.items.length, 0)
      return { key: d.key, chip: { seen: false, area: "what's new", scene: newsPages(d.news)[0]?.scene, title: `What's new: ${n} ${n === 1 ? 'change' : 'changes'}`, pages: newsPages(d.news).length } }
    }
    const sh = d.shown!
    const l = sh.lesson
    const pages = welcomePages(sh.pages, role, fillFor(sh))
    return {
      key: d.key,
      chip: {
        seen: false,
        area: l.format === 'welcome' ? 'welcome' : AREA_NAME[l.area],
        scene: pages[0]?.scene,
        title: l.format === 'welcome' ? 'Welcome to North Star' : (pages[0]?.title ?? '').replace(/`/g, ''),
        pages: pages.length,
      },
    }
  })

  const closeGuide = () => {
    setGuideOpen(false)
    restoreFocus()
  }

  // Dev only: devMount.tsx forces any surface (the shots), O6 mounts this for real.
  useEffect(() => {
    if (!import.meta.env.DEV) return
    coachDev.current = {
      force: (s) => setDocked(s ? { key: s.lesson.id, shown: s } : null),
      news: (r) => setDocked(r ? { key: WHATS_NEW, news: r } : null),
      wait: (s) => setDue(s ? [{ key: s.lesson.id, shown: s }] : []),
      guide: (open) => (open ? showGuide() : setGuideOpen(false)),
      kind: setKindOpen,
      quiet: setQuiet,
    }
    return () => {
      coachDev.current = null
    }
  }, [])

  // A menu or list open (the `+` with its kind guide, a right-click, a Select): the empty states step aside meanwhile.
  const anyHint = Object.keys(hints).length > 0
  const [menuUp, setMenuUp] = useState(false)
  // A hint triggered waits before it first shows (hintWaits: its `after` lesson queued or showing, the focus ink
  // spreading, the curtain down; and the break and gap after a lesson goes); once shown it stays (latched here) until
  // done. So the workspaces page's choices come after its `workspaces` lesson, never beside it.
  const [hintsReady, setHintsReady] = useState<ReadonlySet<string>>(() => new Set())
  const hintsRef = useRef(hints)
  hintsRef.current = hints
  const readyRef = useRef(hintsReady)
  readyRef.current = hintsReady
  // Quiet (dev only: the gallery forces one surface), the real queue's lessons aren't drawn, so they hold no hint back.
  const quietRef = useRef(quiet)
  quietRef.current = quiet
  useEffect(() => {
    if (!anyHint) {
      setMenuUp(false)
      setHintsReady((r) => (r.size ? new Set() : r))
      return
    }
    const check = () => {
      setMenuUp(!!document.querySelector(MENUS))
      const ids = Object.keys(hintsRef.current)
      const r = readyRef.current
      const kept = [...r].filter((id) => ids.includes(id))
      const waiting = ids.filter((id) => !r.has(id))
      let now: string[] = []
      if (waiting.length && Date.now() >= holdUntil.current) {
        const shown = quietRef.current ? null : (queue.current()?.lesson.id ?? null)
        const queued = quietRef.current ? [] : queue.queued()
        const busy = readBusy()
        now = waiting.filter((id) => {
          const l = HINTS.find((h) => h.id === id)
          return !!l && !hintWaits(l, { shown, queued, busy })
        })
      }
      if (now.length || kept.length !== r.size) setHintsReady(new Set([...kept, ...now]))
    }
    check()
    const t = setInterval(check, 150)
    return () => clearInterval(t)
  }, [anyHint, queue])
  const hintIds = menuUp || menu ? [] : Object.keys(hints).filter((id) => hintsReady.has(id))

  const Book = guideBook.now()?.Guide
  return (
    <>
      <AnimatePresence>
        {hintIds.map((id) => {
          const l = HINTS.find((h) => h.id === id)
          // Framed choices go into their anchor on the page (the workspaces page's empty box), in place of its line.
          if (!l?.anchor) return null
          const into = document.querySelector(`[data-learn="${l.anchor}"]`)
          return into ? <Choices key={id} into={into} choices={l.choices} /> : null
        })}
      </AnimatePresence>
      {guideOpen && Book && <Book role={role} onClose={closeGuide} onPlay={play} />}
      {docked && (
        <PartView of={lessonPlayer}>
          {({ Pages }) => (
        <Pages
          key={`docked-${docked.key}`}
          kind={docked.news ? 'news' : docked.shown?.lesson.format === 'welcome' ? 'welcome' : 'lesson'}
          name={docked.shown ? AREA_NAME[docked.shown.lesson.area] : undefined}
          pages={docked.news ? newsPages(docked.news, (a) => a !== 'side-view' || hasDecks(store)) : welcomePages(docked.shown!.pages, role, fillFor(docked.shown!))}
          onEnd={endDocked}
          bundles={installed}
        />
          )}
        </PartView>
      )}
      {!docked && !quiet && !tipsOff && waitingItems.length > 0 && <Waiting items={waitingItems} onWatch={watch} />}
      {!docked && !quiet && <Resting notes={notes} onWatch={play} />}
      {menu && (
        <KindGuide
          menu={menu.rect}
          row={menu.row}
          where={inFocus() ? 'plane' : 'canvas'}
          onHide={() => {
            kindAgain.current = false
            useProgress.getState().markSeen(KIND_GUIDE.id, KIND_GUIDE.v)
          }}
        />
      )}
    </>
  )
}

function piecesNow(store: React.ContextType<typeof WorkspaceContext>): number {
  const w = store?.get()
  return w ? w.pieces.filter((p) => (p.canvasId ?? 'main') === w.canvas || p.canvases?.includes(w.canvas)).length : 0
}

function hasDecks(store: React.ContextType<typeof WorkspaceContext>): boolean {
  const w = store?.get()
  return !!w?.pieces.some((p) => (p.kind === 'kanban' || p.kind === 'timeline') && ((p.canvasId ?? 'main') === w.canvas || p.canvases?.includes(w.canvas)))
}

// A part that couldn't come, said at the foot (D-453).
function didntOpen(what: string, says: string) {
  const work = useWork.getState()
  work.end(work.start(what), 'ill', says, NOT_FETCHED)
}
