// The map of types places itself (D-517): a type right of those it links to, none on another, none under a line when
// there is room, whatever the links are.
import { describe, expect, it } from 'vitest'
import { typeMapLayout } from '../../src/views/workspace/cardTypes/typeMapLayout'
import { typesInOrder } from '../../src/model/cardTypes'
import { OWN_LINKS_MAX, OWN_TYPES_MAX } from '../../src/model/limits'

const pack = typesInOrder().map((t) => t.id as string)
const packLinks = typesInOrder().flatMap((t) => t.relations.map((r) => ({ from: r.from as string, to: r.to as string })))
const spots = (l: ReturnType<typeof typeMapLayout>) => [...l.at.values()].map((p) => `${p.x.toFixed(4)},${p.y.toFixed(4)}`)

describe('typeMapLayout', () => {
  it('puts a type right of those it links to, each in a place of its own', () => {
    const l = typeMapLayout(pack, packLinks)
    for (const { from, to } of packLinks) expect(l.at.get(from)!.x).toBeGreaterThan(l.at.get(to)!.x)
    expect(new Set(spots(l)).size).toBe(pack.length)
    expect(new Set(l.words.map((w) => `${w.x},${w.y}`)).size).toBe(packLinks.length)
  })
  it('keeps a type with no link at the foot, and draws links in a circle', () => {
    const l = typeMapLayout([...pack, 'ct-a', 'ct-b', 'ct-c'], [...packLinks, { from: 'ct-a', to: 'ct-b' }, { from: 'ct-b', to: 'ct-a' }, { from: 'ct-a', to: 'ct-gone' }])
    expect(Math.max(...[...l.at.values()].map((p) => p.y))).toBe(l.at.get('ct-c')!.y)
    expect(l.at.size).toBe(pack.length + 3)
    expect(new Set(spots(l)).size).toBe(pack.length + 3)
  })
  it('places as many types and links as a workspace may hold, inside the map and soon', () => {
    const own = Array.from({ length: OWN_TYPES_MAX }, (_, i) => `ct-${i}`)
    const ids = [...pack, ...own]
    const links = [...packLinks, ...own.flatMap((from, i) => Array.from({ length: OWN_LINKS_MAX }, (_, k) => ({ from, to: ids[(i * 5 + k * 7) % (pack.length + i || 1)] })))].filter((l) => l.from !== l.to)
    const t = performance.now()
    const l = typeMapLayout(ids, links)
    console.log('ms', Math.round(performance.now() - t), l.cols, l.rows)
    expect(new Set(spots(l)).size).toBe(ids.length)
    for (const p of [...l.at.values(), ...l.words]) expect(Math.min(p.x, p.y, 1 - p.x, 1 - p.y)).toBeGreaterThan(0)
  })
})
