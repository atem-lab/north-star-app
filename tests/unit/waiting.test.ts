// @vitest-environment happy-dom
// Waiting (D-453, docs/specs/waiting.md): the background work said at the foot (state/work.ts), how a control's work
// ended (ui/foundation/ended.ts), what was waited for (ui/foundation/arrived.ts), and the button that works
// (ui/primitives/Button.tsx): its light, that it says it is busy, and that it can't be started twice.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'
import { act, createElement, type ReactNode } from 'react'
import { createRoot, type Root } from 'react-dom/client'
import { useWork } from '../../src/state/work'
import { useEnded, type Ended } from '../../src/ui/foundation/ended'
import { useArrived } from '../../src/ui/foundation/arrived'
import { Button } from '../../src/ui/primitives/Button'
import { Light } from '../../src/ui/primitives/Light'
import { Toast } from '../../src/ui/patterns/Toast'

const g = globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }
g.IS_REACT_ACT_ENVIRONMENT = true

let host: HTMLElement
let root: Root
const draw = (node: ReactNode) => act(() => root.render(node))

beforeEach(() => {
  vi.useFakeTimers()
  useWork.setState({ jobs: [] })
  host = document.createElement('div')
  document.body.append(host)
  root = createRoot(host)
})

afterEach(() => {
  act(() => root.unmount())
  host.remove()
  vi.useRealTimers()
})

describe('work in the background', () => {
  const jobs = () => useWork.getState().jobs

  it('says what is being done and how far it is', () => {
    const { start, step } = useWork.getState()
    const id = start('Sending 3 files', 3)
    expect(jobs()).toEqual([{ id, says: 'Sending 3 files', of: 3, done: 0 }])
    step(id, 2)
    expect(jobs()[0].done).toBe(2)
  })

  it('has no count when how much is not known', () => {
    const id = useWork.getState().start('Packing Lunchpost')
    expect(jobs()[0]).toEqual({ id, says: 'Packing Lunchpost', of: undefined, done: undefined })
  })

  it('one that went well says so, then leaves by itself', () => {
    const { start, end } = useWork.getState()
    const id = start('Sending 3 files', 3)
    end(id, 'well', '3 files are in')
    expect(jobs()[0]).toMatchObject({ ended: 'well', says: '3 files are in', of: undefined, done: undefined })
    vi.advanceTimersByTime(2599)
    expect(jobs()).toHaveLength(1)
    vi.advanceTimersByTime(1)
    expect(jobs()).toHaveLength(0)
  })

  it('one that did not stays with its reason until it is sent away', () => {
    const { start, end, drop } = useWork.getState()
    const id = start('Importing a.zip')
    end(id, 'ill', "a.zip wasn't imported", 'That file is not a North Star export.')
    vi.advanceTimersByTime(60_000)
    expect(jobs()[0]).toMatchObject({ ended: 'ill', why: 'That file is not a North Star export.' })
    drop(id)
    expect(jobs()).toHaveLength(0)
  })

  it('keeps two at once apart', () => {
    const { start, end } = useWork.getState()
    const a = start('Sending 3 files', 3)
    const b = start('Packing Lunchpost')
    expect(a).not.toBe(b)
    end(a, 'well', '3 files are in')
    vi.advanceTimersByTime(2600)
    expect(jobs().map((j) => j.id)).toEqual([b])
  })
})

describe('how a control’s work ended', () => {
  let ended: Ended
  let end: (how?: Ended) => void
  function Probe() {
    ;[ended, end] = useEnded()
    return null
  }

  it('holds a green ending for a moment and forgets it', () => {
    draw(createElement(Probe))
    expect(ended).toBeUndefined()
    act(() => end('well'))
    expect(ended).toBe('well')
    act(() => void vi.advanceTimersByTime(1600))
    expect(ended).toBeUndefined()
  })

  it('keeps a red one until the next try', () => {
    draw(createElement(Probe))
    act(() => end('ill'))
    act(() => void vi.advanceTimersByTime(60_000))
    expect(ended).toBe('ill')
    act(() => end())
    expect(ended).toBeUndefined()
  })

  it('a new ending is not cut short by the one before it', () => {
    draw(createElement(Probe))
    act(() => end('well'))
    act(() => void vi.advanceTimersByTime(1000))
    act(() => end('ill'))
    act(() => void vi.advanceTimersByTime(5000))
    expect(ended).toBe('ill')
  })
})

describe('what was waited for', () => {
  let arrived: boolean
  function Probe({ loading }: { loading: boolean }) {
    arrived = useArrived(loading)
    return null
  }

  it('is what came while the component was on screen', () => {
    draw(createElement(Probe, { loading: true }))
    expect(arrived).toBe(false)
    draw(createElement(Probe, { loading: false }))
    expect(arrived).toBe(true)
  })

  it('is not what was already there', () => {
    draw(createElement(Probe, { loading: false }))
    expect(arrived).toBe(false)
  })
})

// A button's work is its rule (D-477): `data-working` while it runs, `data-ended` for how it went, no Light inside.
describe('a button that works', () => {
  const button = () => host.querySelector('button')!
  const state = () => (button().hasAttribute('data-working') ? 'work' : (button().getAttribute('data-ended') ?? undefined))

  it('at rest it says nothing of work, the main one too', () => {
    draw(createElement(Button, { tone: 'primary', onClick: () => {} }, 'save'))
    expect(state()).toBeUndefined()
    expect(host.querySelector('[data-light]')).toBeNull()
  })

  it('working: the rule runs, it says it is busy, and a second press does nothing', () => {
    const press = vi.fn()
    draw(createElement(Button, { tone: 'primary', working: true, onClick: press }, 'save'))
    expect(state()).toBe('work')
    expect(button().getAttribute('aria-busy')).toBe('true')
    act(() => button().click())
    expect(press).not.toHaveBeenCalled()
  })

  it('working: a submit button does not send its form again', () => {
    draw(createElement(Button, { type: 'submit', working: true }, 'send'))
    expect(button().type).toBe('button')
    draw(createElement(Button, { type: 'submit' }, 'send'))
    expect(button().type).toBe('submit')
  })

  it('ended: the colour of its rule is how it went, and it can be pressed again', () => {
    const press = vi.fn()
    draw(createElement(Button, { ended: 'ill', onClick: press }, 'save'))
    expect(state()).toBe('ill')
    expect(button().getAttribute('aria-busy')).toBeNull()
    act(() => button().click())
    expect(press).toHaveBeenCalledOnce()
    draw(createElement(Button, { ended: 'well', onClick: press }, 'save'))
    expect(state()).toBe('well')
  })
})

describe('the light', () => {
  it('draws nothing when off, and is never read aloud', () => {
    draw(createElement(Light, { state: 'off' }))
    expect(host.querySelector('[data-light]')).toBeNull()
    draw(createElement(Light, { state: 'work', wide: true }))
    const el = host.querySelector('[data-light]')!
    expect(el.getAttribute('aria-hidden')).toBe('true')
    expect(el.hasAttribute('data-wide')).toBe(true)
  })
})

describe('the foot, with work going on', () => {
  const light = () => host.querySelector('[role=status] > [data-light]')?.getAttribute('data-light')

  it('runs while anything still works, even beside one that failed', () => {
    const { start, end } = useWork.getState()
    const a = start('Sending 3 files', 3)
    draw(createElement(Toast))
    expect(light()).toBe('work')
    act(() => end(a, 'ill', '2 of 3 files are in', 'too-big.pdf: over 10 MB'))
    expect(light()).toBe('ill')
    act(() => void start('Packing Lunchpost'))
    expect(light()).toBe('work')
    expect(host.textContent).toContain('too-big.pdf: over 10 MB')
  })

  it('ends green when all went well, and a failed one is sent away from it', () => {
    const { start, end } = useWork.getState()
    const a = start('Packing Lunchpost')
    draw(createElement(Toast))
    act(() => end(a, 'well', 'Lunchpost is packed'))
    expect(light()).toBe('well')
    const b = start('Importing a.zip')
    act(() => end(b, 'ill', "a.zip wasn't imported", 'That file is not a North Star export.'))
    expect(light()).toBe('ill')
    act(() => host.querySelector<HTMLButtonElement>('button[aria-label=dismiss]')!.click())
    expect(useWork.getState().jobs.map((j) => j.id)).toEqual([a])
  })
})
